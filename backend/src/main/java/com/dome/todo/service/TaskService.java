package com.dome.todo.service;

import com.dome.todo.dto.ReorderRequest;
import com.dome.todo.dto.TaskRequest;
import com.dome.todo.dto.TaskResponse;
import com.dome.todo.entity.Label;
import com.dome.todo.entity.Project;
import com.dome.todo.entity.Section;
import com.dome.todo.entity.Task;
import com.dome.todo.exception.ResourceNotFoundException;
import com.dome.todo.repository.LabelRepository;
import com.dome.todo.repository.ProjectRepository;
import com.dome.todo.repository.SectionRepository;
import com.dome.todo.repository.TaskRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class TaskService {

    private final TaskRepository taskRepository;
    private final ProjectRepository projectRepository;
    private final SectionRepository sectionRepository;
    private final LabelRepository labelRepository;

    @Transactional(readOnly = true)
    public List<TaskResponse> getAllTasks() {
        return taskRepository.findAllByOrderByPositionAsc()
                .stream()
                .map(TaskResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public TaskResponse getTaskById(Long id) {
        Task task = findTaskOrThrow(id);
        return TaskResponse.fromEntity(task);
    }

    public TaskResponse createTask(TaskRequest request) {
        Task task = Task.builder()
                .title(request.getTitle())
                .description(request.getDescription())
                .completed(request.getCompleted() != null ? request.getCompleted() : false)
                .priority(request.getPriority() != null ? request.getPriority() : 4)
                .dueDate(request.getDueDate())
                .build();

        if (request.getProjectId() != null) {
            Project project = projectRepository.findById(request.getProjectId())
                    .orElseThrow(() -> new ResourceNotFoundException("Project", request.getProjectId()));
            task.setProject(project);
        }

        if (request.getSectionId() != null) {
            Section section = sectionRepository.findById(request.getSectionId())
                    .orElseThrow(() -> new ResourceNotFoundException("Section", request.getSectionId()));
            task.setSection(section);
        }

        // Calculate position
        if (request.getPosition() != null) {
            task.setPosition(request.getPosition());
        } else if (request.getSectionId() != null) {
            int maxPos = taskRepository.findMaxPositionBySectionId(request.getSectionId());
            task.setPosition(maxPos + 1);
        } else if (request.getProjectId() != null) {
            int maxPos = taskRepository.findMaxPositionByProjectId(request.getProjectId());
            task.setPosition(maxPos + 1);
        } else {
            int maxPos = taskRepository.findMaxPositionByProjectIsNull();
            task.setPosition(maxPos + 1);
        }

        // Assign labels
        if (request.getLabelIds() != null && !request.getLabelIds().isEmpty()) {
            List<Label> labels = labelRepository.findAllById(request.getLabelIds());
            if (labels.size() != request.getLabelIds().size()) {
                throw new ResourceNotFoundException("One or more labels not found");
            }
            task.setLabels(new ArrayList<>(labels));
        }

        Task saved = taskRepository.save(task);
        return TaskResponse.fromEntity(saved);
    }

    public TaskResponse updateTask(Long id, TaskRequest request) {
        Task task = findTaskOrThrow(id);

        task.setTitle(request.getTitle());
        task.setDescription(request.getDescription());

        if (request.getCompleted() != null) {
            task.setCompleted(request.getCompleted());
        }
        if (request.getPriority() != null) {
            task.setPriority(request.getPriority());
        }
        task.setDueDate(request.getDueDate());

        if (request.getPosition() != null) {
            task.setPosition(request.getPosition());
        }

        // Update project
        if (request.getProjectId() != null) {
            Project project = projectRepository.findById(request.getProjectId())
                    .orElseThrow(() -> new ResourceNotFoundException("Project", request.getProjectId()));
            task.setProject(project);
        } else {
            task.setProject(null);
        }

        // Update section
        if (request.getSectionId() != null) {
            Section section = sectionRepository.findById(request.getSectionId())
                    .orElseThrow(() -> new ResourceNotFoundException("Section", request.getSectionId()));
            task.setSection(section);
        } else {
            task.setSection(null);
        }

        // Update labels
        if (request.getLabelIds() != null) {
            List<Label> labels = labelRepository.findAllById(request.getLabelIds());
            task.setLabels(new ArrayList<>(labels));
        }

        Task saved = taskRepository.save(task);
        return TaskResponse.fromEntity(saved);
    }

    public void deleteTask(Long id) {
        Task task = findTaskOrThrow(id);
        taskRepository.delete(task);
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> getTasksByProject(Long projectId) {
        projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project", projectId));
        return taskRepository.findByProjectIdOrderByPositionAsc(projectId)
                .stream()
                .map(TaskResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> getTasksBySection(Long sectionId) {
        sectionRepository.findById(sectionId)
                .orElseThrow(() -> new ResourceNotFoundException("Section", sectionId));
        return taskRepository.findBySectionIdOrderByPositionAsc(sectionId)
                .stream()
                .map(TaskResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> getTasksByLabel(Long labelId) {
        labelRepository.findById(labelId)
                .orElseThrow(() -> new ResourceNotFoundException("Label", labelId));
        return taskRepository.findByLabelId(labelId)
                .stream()
                .map(TaskResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> getInboxTasks() {
        return taskRepository.findByProjectIsNullOrderByPositionAsc()
                .stream()
                .map(TaskResponse::fromEntity)
                .toList();
    }

    public TaskResponse reorderTask(ReorderRequest request) {
        Task task = findTaskOrThrow(request.getId());

        // Handle project change
        if (request.getNewProjectId() != null) {
            Project project = projectRepository.findById(request.getNewProjectId())
                    .orElseThrow(() -> new ResourceNotFoundException("Project", request.getNewProjectId()));
            task.setProject(project);
        } else {
            task.setProject(null);
        }

        // Handle section change
        if (request.getNewSectionId() != null) {
            Section section = sectionRepository.findById(request.getNewSectionId())
                    .orElseThrow(() -> new ResourceNotFoundException("Section", request.getNewSectionId()));
            task.setSection(section);
        } else {
            task.setSection(null);
        }

        // Reorder within the target context
        List<Task> siblings;
        if (request.getNewSectionId() != null) {
            siblings = taskRepository.findBySectionIdOrderByPositionAsc(request.getNewSectionId());
        } else if (request.getNewProjectId() != null) {
            siblings = taskRepository.findByProjectIdOrderByPositionAsc(request.getNewProjectId());
        } else {
            siblings = taskRepository.findByProjectIsNullOrderByPositionAsc();
        }

        siblings.remove(task);

        int newPos = Math.max(0, Math.min(request.getNewPosition(), siblings.size()));
        siblings.add(newPos, task);

        for (int i = 0; i < siblings.size(); i++) {
            siblings.get(i).setPosition(i);
        }

        taskRepository.saveAll(siblings);
        return TaskResponse.fromEntity(task);
    }

    public TaskResponse toggleTaskCompletion(Long id) {
        Task task = findTaskOrThrow(id);
        task.setCompleted(!task.getCompleted());
        Task saved = taskRepository.save(task);
        return TaskResponse.fromEntity(saved);
    }

    private Task findTaskOrThrow(Long id) {
        return taskRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Task", id));
    }
}
