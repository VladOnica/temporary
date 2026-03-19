package com.dome.todo.service;

import com.dome.todo.dto.SubtaskRequest;
import com.dome.todo.dto.SubtaskResponse;
import com.dome.todo.entity.Subtask;
import com.dome.todo.entity.Task;
import com.dome.todo.exception.ResourceNotFoundException;
import com.dome.todo.repository.SubtaskRepository;
import com.dome.todo.repository.TaskRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class SubtaskService {

    private final SubtaskRepository subtaskRepository;
    private final TaskRepository taskRepository;

    @Transactional(readOnly = true)
    public List<SubtaskResponse> getByTaskId(Long taskId) {
        findTaskOrThrow(taskId);
        return subtaskRepository.findByTaskIdOrderByPositionAsc(taskId)
                .stream()
                .map(SubtaskResponse::fromEntity)
                .toList();
    }

    public SubtaskResponse create(Long taskId, SubtaskRequest request) {
        Task task = findTaskOrThrow(taskId);

        int maxPosition = subtaskRepository.findMaxPositionByTaskId(taskId);

        Subtask subtask = Subtask.builder()
                .title(request.getTitle())
                .completed(request.getCompleted() != null ? request.getCompleted() : false)
                .position(maxPosition + 1)
                .task(task)
                .build();

        Subtask saved = subtaskRepository.save(subtask);
        return SubtaskResponse.fromEntity(saved);
    }

    public SubtaskResponse update(Long taskId, Long id, SubtaskRequest request) {
        findTaskOrThrow(taskId);
        Subtask subtask = findSubtaskOrThrow(id);

        if (!subtask.getTask().getId().equals(taskId)) {
            throw new ResourceNotFoundException("Subtask", id);
        }

        subtask.setTitle(request.getTitle());
        if (request.getCompleted() != null) {
            subtask.setCompleted(request.getCompleted());
        }

        Subtask saved = subtaskRepository.save(subtask);
        return SubtaskResponse.fromEntity(saved);
    }

    public void delete(Long taskId, Long id) {
        findTaskOrThrow(taskId);
        Subtask subtask = findSubtaskOrThrow(id);

        if (!subtask.getTask().getId().equals(taskId)) {
            throw new ResourceNotFoundException("Subtask", id);
        }

        subtaskRepository.delete(subtask);
    }

    public SubtaskResponse toggle(Long taskId, Long id) {
        findTaskOrThrow(taskId);
        Subtask subtask = findSubtaskOrThrow(id);

        if (!subtask.getTask().getId().equals(taskId)) {
            throw new ResourceNotFoundException("Subtask", id);
        }

        subtask.setCompleted(!subtask.getCompleted());
        Subtask saved = subtaskRepository.save(subtask);
        return SubtaskResponse.fromEntity(saved);
    }

    private Task findTaskOrThrow(Long taskId) {
        return taskRepository.findById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("Task", taskId));
    }

    private Subtask findSubtaskOrThrow(Long id) {
        return subtaskRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Subtask", id));
    }
}
