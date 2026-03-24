package com.dome.todo.service;

import com.dome.todo.dto.TaskHistoryResponse;
import com.dome.todo.entity.Task;
import com.dome.todo.entity.TaskHistory;
import com.dome.todo.repository.TaskHistoryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

@Service
@RequiredArgsConstructor
@Transactional
public class TaskHistoryService {

    private final TaskHistoryRepository taskHistoryRepository;

    public void recordCreation(Task task, String changedBy) {
        TaskHistory history = TaskHistory.builder()
                .taskId(task.getId())
                .taskTitle(task.getTitle())
                .fieldName("task")
                .oldValue(null)
                .newValue("Created")
                .changedBy(changedBy)
                .action("CREATED")
                .build();
        taskHistoryRepository.save(history);
    }

    public void recordDeletion(Task task, String changedBy) {
        TaskHistory history = TaskHistory.builder()
                .taskId(task.getId())
                .taskTitle(task.getTitle())
                .fieldName("task")
                .oldValue(task.getTitle())
                .newValue("Deleted")
                .changedBy(changedBy)
                .action("DELETED")
                .build();
        taskHistoryRepository.save(history);
    }

    public void recordChanges(Task oldTask, Task newTask, String changedBy) {
        List<TaskHistory> changes = new ArrayList<>();

        if (!Objects.equals(oldTask.getTitle(), newTask.getTitle())) {
            changes.add(buildHistory(newTask, "title", oldTask.getTitle(), newTask.getTitle(), changedBy));
        }
        if (!Objects.equals(oldTask.getDescription(), newTask.getDescription())) {
            changes.add(buildHistory(newTask, "description", oldTask.getDescription(), newTask.getDescription(), changedBy));
        }
        if (!Objects.equals(oldTask.getCompleted(), newTask.getCompleted())) {
            changes.add(buildHistory(newTask, "completed",
                    String.valueOf(oldTask.getCompleted()), String.valueOf(newTask.getCompleted()), changedBy));
        }
        if (!Objects.equals(oldTask.getPriority(), newTask.getPriority())) {
            changes.add(buildHistory(newTask, "priority",
                    String.valueOf(oldTask.getPriority()), String.valueOf(newTask.getPriority()), changedBy));
        }
        if (!Objects.equals(oldTask.getDueDate(), newTask.getDueDate())) {
            changes.add(buildHistory(newTask, "dueDate",
                    oldTask.getDueDate() != null ? oldTask.getDueDate().toString() : null,
                    newTask.getDueDate() != null ? newTask.getDueDate().toString() : null, changedBy));
        }
        if (!Objects.equals(oldTask.getRecurrenceType(), newTask.getRecurrenceType())) {
            changes.add(buildHistory(newTask, "recurrenceType",
                    oldTask.getRecurrenceType() != null ? oldTask.getRecurrenceType().name() : null,
                    newTask.getRecurrenceType() != null ? newTask.getRecurrenceType().name() : null, changedBy));
        }

        Long oldModuleId = oldTask.getModule() != null ? oldTask.getModule().getId() : null;
        Long newModuleId = newTask.getModule() != null ? newTask.getModule().getId() : null;
        if (!Objects.equals(oldModuleId, newModuleId)) {
            changes.add(buildHistory(newTask, "module",
                    String.valueOf(oldModuleId), String.valueOf(newModuleId), changedBy));
        }

        Long oldSectionId = oldTask.getSection() != null ? oldTask.getSection().getId() : null;
        Long newSectionId = newTask.getSection() != null ? newTask.getSection().getId() : null;
        if (!Objects.equals(oldSectionId, newSectionId)) {
            changes.add(buildHistory(newTask, "section",
                    String.valueOf(oldSectionId), String.valueOf(newSectionId), changedBy));
        }

        if (!changes.isEmpty()) {
            taskHistoryRepository.saveAll(changes);
        }
    }

    @Transactional(readOnly = true)
    public List<TaskHistoryResponse> getHistoryByTask(Long taskId) {
        return taskHistoryRepository.findByTaskIdOrderByCreatedAtDesc(taskId)
                .stream()
                .map(TaskHistoryResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<TaskHistoryResponse> getRecentHistory() {
        return taskHistoryRepository.findTop100ByOrderByCreatedAtDesc()
                .stream()
                .map(TaskHistoryResponse::fromEntity)
                .toList();
    }

    private TaskHistory buildHistory(Task task, String field, String oldVal, String newVal, String changedBy) {
        return TaskHistory.builder()
                .taskId(task.getId())
                .taskTitle(task.getTitle())
                .fieldName(field)
                .oldValue(oldVal)
                .newValue(newVal)
                .changedBy(changedBy)
                .action("UPDATED")
                .build();
    }
}
