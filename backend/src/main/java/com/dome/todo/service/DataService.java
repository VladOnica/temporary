package com.dome.todo.service;

import com.dome.todo.dto.TaskRequest;
import com.dome.todo.dto.TaskResponse;
import com.dome.todo.entity.Task;
import com.dome.todo.repository.TaskRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class DataService {

    private final TaskRepository taskRepository;
    private final TaskService taskService;

    @Transactional(readOnly = true)
    public List<TaskResponse> exportTasksAsJson() {
        return taskRepository.findAllByOrderByPositionAsc()
                .stream()
                .map(TaskResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public String exportTasksAsCsv() {
        List<Task> tasks = taskRepository.findAllByOrderByPositionAsc();
        StringBuilder sb = new StringBuilder();
        sb.append("id,title,description,completed,priority,dueDate,moduleName,recurrenceType\n");
        for (Task task : tasks) {
            sb.append(task.getId()).append(',');
            sb.append(escapeCsv(task.getTitle())).append(',');
            sb.append(escapeCsv(task.getDescription())).append(',');
            sb.append(task.getCompleted()).append(',');
            sb.append(task.getPriority()).append(',');
            sb.append(task.getDueDate() != null ? task.getDueDate().toString() : "").append(',');
            sb.append(escapeCsv(task.getModule() != null ? task.getModule().getName() : "Inbox")).append(',');
            sb.append(task.getRecurrenceType() != null ? task.getRecurrenceType().name() : "NONE");
            sb.append('\n');
        }
        return sb.toString();
    }

    public List<TaskResponse> importTasksFromJson(List<TaskRequest> requests) {
        return requests.stream()
                .map(taskService::createTask)
                .toList();
    }

    private String escapeCsv(String value) {
        if (value == null) {
            return "";
        }
        if (value.contains(",") || value.contains("\"") || value.contains("\n")) {
            return "\"" + value.replace("\"", "\"\"") + "\"";
        }
        return value;
    }
}
