package com.dome.todo.service;

import com.dome.todo.dto.ReorderRequest;
import com.dome.todo.dto.TaskRequest;
import com.dome.todo.dto.TaskResponse;
import com.dome.todo.entity.Label;
import com.dome.todo.entity.Module;
import com.dome.todo.entity.RecurrenceType;
import com.dome.todo.entity.Section;
import com.dome.todo.entity.Task;
import com.dome.todo.exception.ResourceNotFoundException;
import com.dome.todo.repository.LabelRepository;
import com.dome.todo.repository.ModuleRepository;
import com.dome.todo.repository.SectionRepository;
import com.dome.todo.repository.TaskRepository;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
@Transactional
public class TaskService {

    private final TaskRepository taskRepository;
    private final ModuleRepository moduleRepository;
    private final SectionRepository sectionRepository;
    private final LabelRepository labelRepository;
    private final ActivityLogService activityLogService;
    private final TaskHistoryService taskHistoryService;

    @Transactional(readOnly = true)
    public List<TaskResponse> getAllTasks() {
        return taskRepository.findAllByOrderByPositionAsc()
                .stream()
                .map(TaskResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> getFilteredTasks(Boolean completed, Integer priority, String sortBy, String sortDir) {
        Set<String> allowedSortFields = Set.of("dueDate", "priority", "title", "createdAt");

        Specification<Task> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (completed != null) {
                predicates.add(cb.equal(root.get("completed"), completed));
            }
            if (priority != null) {
                predicates.add(cb.equal(root.get("priority"), priority));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        String field = (sortBy != null && allowedSortFields.contains(sortBy)) ? sortBy : "position";
        Sort.Direction direction = "desc".equalsIgnoreCase(sortDir) ? Sort.Direction.DESC : Sort.Direction.ASC;
        Sort sort = Sort.by(direction, field);

        return taskRepository.findAll(spec, sort)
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
        RecurrenceType recurrenceType = parseRecurrenceType(request.getRecurrenceType());
        int recurrenceInterval = request.getRecurrenceInterval() != null ? request.getRecurrenceInterval() : 1;

        Task task = Task.builder()
                .title(request.getTitle())
                .description(request.getDescription())
                .completed(request.getCompleted() != null ? request.getCompleted() : false)
                .priority(request.getPriority() != null ? request.getPriority() : 4)
                .dueDate(request.getDueDate())
                .recurrenceType(recurrenceType)
                .recurrenceInterval(recurrenceInterval)
                .build();

        if (request.getModuleId() != null) {
            Module module = moduleRepository.findById(request.getModuleId())
                    .orElseThrow(() -> new ResourceNotFoundException("Module", request.getModuleId()));
            task.setModule(module);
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
        } else if (request.getModuleId() != null) {
            int maxPos = taskRepository.findMaxPositionByModuleId(request.getModuleId());
            task.setPosition(maxPos + 1);
        } else {
            int maxPos = taskRepository.findMaxPositionByModuleIsNull();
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
        activityLogService.log("CREATED", "TASK", saved.getId(), saved.getTitle(), null);
        taskHistoryService.recordCreation(saved, "system");
        return TaskResponse.fromEntity(saved);
    }

    public TaskResponse updateTask(Long id, TaskRequest request) {
        Task task = findTaskOrThrow(id);

        // Snapshot old values for history tracking
        String oldTitle = task.getTitle();
        String oldDescription = task.getDescription();
        Boolean oldCompleted = task.getCompleted();
        Integer oldPriority = task.getPriority();
        var oldDueDate = task.getDueDate();
        var oldRecurrenceType = task.getRecurrenceType();
        var oldModule = task.getModule();
        var oldSection = task.getSection();

        task.setTitle(request.getTitle());
        task.setDescription(request.getDescription());

        if (request.getCompleted() != null) {
            task.setCompleted(request.getCompleted());
        }
        if (request.getPriority() != null) {
            task.setPriority(request.getPriority());
        }
        task.setDueDate(request.getDueDate());

        // Update recurrence
        task.setRecurrenceType(parseRecurrenceType(request.getRecurrenceType()));
        task.setRecurrenceInterval(request.getRecurrenceInterval() != null ? request.getRecurrenceInterval() : 1);

        if (request.getPosition() != null) {
            task.setPosition(request.getPosition());
        }

        // Update module
        if (request.getModuleId() != null) {
            Module module = moduleRepository.findById(request.getModuleId())
                    .orElseThrow(() -> new ResourceNotFoundException("Module", request.getModuleId()));
            task.setModule(module);
        } else {
            task.setModule(null);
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
        activityLogService.log("UPDATED", "TASK", saved.getId(), saved.getTitle(), null);

        // Record field-level changes for audit history
        Task oldSnapshot = Task.builder()
                .title(oldTitle).description(oldDescription).completed(oldCompleted)
                .priority(oldPriority).dueDate(oldDueDate).recurrenceType(oldRecurrenceType)
                .build();
        oldSnapshot.setModule(oldModule);
        oldSnapshot.setSection(oldSection);
        taskHistoryService.recordChanges(oldSnapshot, saved, "system");

        return TaskResponse.fromEntity(saved);
    }

    public void deleteTask(Long id) {
        Task task = findTaskOrThrow(id);
        activityLogService.log("DELETED", "TASK", task.getId(), task.getTitle(), null);
        taskHistoryService.recordDeletion(task, "system");
        taskRepository.delete(task);
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> getTasksByModule(Long moduleId) {
        moduleRepository.findById(moduleId)
                .orElseThrow(() -> new ResourceNotFoundException("Module", moduleId));
        return taskRepository.findByModuleIdOrderByPositionAsc(moduleId)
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
        return taskRepository.findByModuleIsNullOrderByPositionAsc()
                .stream()
                .map(TaskResponse::fromEntity)
                .toList();
    }

    public TaskResponse reorderTask(ReorderRequest request) {
        Task task = findTaskOrThrow(request.getId());

        // Handle module change
        if (request.getNewModuleId() != null) {
            Module module = moduleRepository.findById(request.getNewModuleId())
                    .orElseThrow(() -> new ResourceNotFoundException("Module", request.getNewModuleId()));
            task.setModule(module);
        } else {
            task.setModule(null);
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
        } else if (request.getNewModuleId() != null) {
            siblings = taskRepository.findByModuleIdOrderByPositionAsc(request.getNewModuleId());
        } else {
            siblings = taskRepository.findByModuleIsNullOrderByPositionAsc();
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
        boolean wasCompleted = task.getCompleted();
        task.setCompleted(!wasCompleted);
        Task saved = taskRepository.save(task);

        activityLogService.log(wasCompleted ? "UNCOMPLETED" : "COMPLETED", "TASK", saved.getId(), saved.getTitle(), null);

        // When completing a recurring task, create the next occurrence
        if (!wasCompleted && task.getRecurrenceType() != null && task.getRecurrenceType() != RecurrenceType.NONE) {
            createNextRecurrence(task);
        }

        return TaskResponse.fromEntity(saved);
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> getTasksByDateRange(LocalDate start, LocalDate end) {
        LocalDateTime startDateTime = start.atStartOfDay();
        LocalDateTime endDateTime = end.atTime(LocalTime.MAX);
        return taskRepository.findByDueDateBetween(startDateTime, endDateTime)
                .stream()
                .map(TaskResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> getTodayTasks() {
        LocalDateTime startOfToday = LocalDate.now().atStartOfDay();
        LocalDateTime endOfToday = LocalDate.now().atTime(LocalTime.MAX);
        return taskRepository.findTodayAndOverdueTasks(startOfToday, endOfToday)
                .stream()
                .map(TaskResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> searchTasks(String query) {
        if (query == null || query.trim().isEmpty()) {
            return List.of();
        }
        return taskRepository.searchTasks(query.trim())
                .stream()
                .map(TaskResponse::fromEntity)
                .toList();
    }

    public List<TaskResponse> bulkComplete(List<Long> ids) {
        List<Task> tasks = taskRepository.findAllById(ids);
        List<TaskResponse> results = new ArrayList<>();
        for (Task task : tasks) {
            boolean wasCompleted = task.getCompleted();
            task.setCompleted(!wasCompleted);
            Task saved = taskRepository.save(task);
            activityLogService.log(wasCompleted ? "UNCOMPLETED" : "COMPLETED", "TASK", saved.getId(), saved.getTitle(), "Bulk action");

            if (!wasCompleted && task.getRecurrenceType() != null && task.getRecurrenceType() != RecurrenceType.NONE) {
                createNextRecurrence(task);
            }

            results.add(TaskResponse.fromEntity(saved));
        }
        return results;
    }

    public void bulkDelete(List<Long> ids) {
        List<Task> tasks = taskRepository.findAllById(ids);
        for (Task task : tasks) {
            activityLogService.log("DELETED", "TASK", task.getId(), task.getTitle(), "Bulk action");
        }
        taskRepository.deleteAll(tasks);
    }

    public List<TaskResponse> bulkMove(List<Long> ids, Long moduleId, Long sectionId) {
        List<Task> tasks = taskRepository.findAllById(ids);

        Module module = null;
        if (moduleId != null) {
            module = moduleRepository.findById(moduleId)
                    .orElseThrow(() -> new ResourceNotFoundException("Module", moduleId));
        }

        Section section = null;
        if (sectionId != null) {
            section = sectionRepository.findById(sectionId)
                    .orElseThrow(() -> new ResourceNotFoundException("Section", sectionId));
        }

        List<TaskResponse> results = new ArrayList<>();
        for (Task task : tasks) {
            task.setModule(module);
            task.setSection(section);
            Task saved = taskRepository.save(task);
            activityLogService.log("MOVED", "TASK", saved.getId(), saved.getTitle(), "Bulk action");
            results.add(TaskResponse.fromEntity(saved));
        }
        return results;
    }

    private void createNextRecurrence(Task completedTask) {
        LocalDateTime baseDate = completedTask.getDueDate() != null
                ? completedTask.getDueDate()
                : LocalDateTime.now();

        LocalDateTime nextDueDate = calculateNextDueDate(baseDate, completedTask.getRecurrenceType(), completedTask.getRecurrenceInterval());

        // Calculate position for the new task
        int position;
        if (completedTask.getSection() != null) {
            position = taskRepository.findMaxPositionBySectionId(completedTask.getSection().getId()) + 1;
        } else if (completedTask.getModule() != null) {
            position = taskRepository.findMaxPositionByModuleId(completedTask.getModule().getId()) + 1;
        } else {
            position = taskRepository.findMaxPositionByModuleIsNull() + 1;
        }

        Task nextTask = Task.builder()
                .title(completedTask.getTitle())
                .description(completedTask.getDescription())
                .completed(false)
                .priority(completedTask.getPriority())
                .dueDate(nextDueDate)
                .position(position)
                .recurrenceType(completedTask.getRecurrenceType())
                .recurrenceInterval(completedTask.getRecurrenceInterval())
                .build();

        nextTask.setModule(completedTask.getModule());
        nextTask.setSection(completedTask.getSection());

        if (completedTask.getLabels() != null && !completedTask.getLabels().isEmpty()) {
            nextTask.setLabels(new ArrayList<>(completedTask.getLabels()));
        }

        taskRepository.save(nextTask);
    }

    private LocalDateTime calculateNextDueDate(LocalDateTime baseDate, RecurrenceType type, int interval) {
        return switch (type) {
            case DAILY -> baseDate.plusDays(interval);
            case WEEKLY -> baseDate.plusWeeks(interval);
            case MONTHLY -> baseDate.plusMonths(interval);
            case YEARLY -> baseDate.plusYears(interval);
            default -> baseDate;
        };
    }

    private RecurrenceType parseRecurrenceType(String type) {
        if (type == null || type.isBlank()) {
            return RecurrenceType.NONE;
        }
        try {
            return RecurrenceType.valueOf(type.toUpperCase());
        } catch (IllegalArgumentException e) {
            return RecurrenceType.NONE;
        }
    }

    private Task findTaskOrThrow(Long id) {
        return taskRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Task", id));
    }
}
