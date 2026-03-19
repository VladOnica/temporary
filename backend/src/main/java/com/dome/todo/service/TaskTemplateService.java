package com.dome.todo.service;

import com.dome.todo.dto.TaskRequest;
import com.dome.todo.dto.TaskResponse;
import com.dome.todo.dto.TaskTemplateRequest;
import com.dome.todo.dto.TaskTemplateResponse;
import com.dome.todo.entity.RecurrenceType;
import com.dome.todo.entity.TaskTemplate;
import com.dome.todo.exception.ResourceNotFoundException;
import com.dome.todo.repository.TaskTemplateRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class TaskTemplateService {

    private final TaskTemplateRepository templateRepository;
    private final TaskService taskService;

    @Transactional(readOnly = true)
    public List<TaskTemplateResponse> getAllTemplates() {
        return templateRepository.findAllByOrderByNameAsc()
                .stream()
                .map(TaskTemplateResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public TaskTemplateResponse getTemplateById(Long id) {
        TaskTemplate template = findOrThrow(id);
        return TaskTemplateResponse.fromEntity(template);
    }

    public TaskTemplateResponse createTemplate(TaskTemplateRequest request) {
        TaskTemplate template = TaskTemplate.builder()
                .name(request.getName())
                .title(request.getTitle())
                .description(request.getDescription())
                .priority(request.getPriority() != null ? request.getPriority() : 4)
                .recurrenceType(parseRecurrenceType(request.getRecurrenceType()))
                .recurrenceInterval(request.getRecurrenceInterval() != null ? request.getRecurrenceInterval() : 1)
                .build();

        TaskTemplate saved = templateRepository.save(template);
        return TaskTemplateResponse.fromEntity(saved);
    }

    public TaskTemplateResponse updateTemplate(Long id, TaskTemplateRequest request) {
        TaskTemplate template = findOrThrow(id);

        template.setName(request.getName());
        template.setTitle(request.getTitle());
        template.setDescription(request.getDescription());
        if (request.getPriority() != null) {
            template.setPriority(request.getPriority());
        }
        template.setRecurrenceType(parseRecurrenceType(request.getRecurrenceType()));
        template.setRecurrenceInterval(request.getRecurrenceInterval() != null ? request.getRecurrenceInterval() : 1);

        TaskTemplate saved = templateRepository.save(template);
        return TaskTemplateResponse.fromEntity(saved);
    }

    public void deleteTemplate(Long id) {
        TaskTemplate template = findOrThrow(id);
        templateRepository.delete(template);
    }

    public TaskResponse applyTemplate(Long templateId, Long moduleId, Long sectionId) {
        TaskTemplate template = findOrThrow(templateId);

        TaskRequest taskRequest = TaskRequest.builder()
                .title(template.getTitle())
                .description(template.getDescription())
                .priority(template.getPriority())
                .recurrenceType(template.getRecurrenceType() != null ? template.getRecurrenceType().name() : "NONE")
                .recurrenceInterval(template.getRecurrenceInterval())
                .moduleId(moduleId)
                .sectionId(sectionId)
                .build();

        return taskService.createTask(taskRequest);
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

    private TaskTemplate findOrThrow(Long id) {
        return templateRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("TaskTemplate", id));
    }
}
