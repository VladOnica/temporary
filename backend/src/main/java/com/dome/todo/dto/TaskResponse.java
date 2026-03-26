package com.dome.todo.dto;

import com.dome.todo.entity.Task;
import lombok.*;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TaskResponse {

    private Long id;
    private String title;
    private String description;
    private Boolean completed;
    private Integer priority;
    private LocalDateTime dueDate;
    private Integer position;
    private Long moduleId;
    private String moduleName;
    private Long sectionId;
    private String sectionName;
    private List<LabelResponse> labels;
    private List<SubtaskResponse> subtasks;
    private List<AttachmentResponse> attachments;
    private String recurrenceType;
    private Integer recurrenceInterval;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public static TaskResponse fromEntity(Task task) {
        return TaskResponse.builder()
                .id(task.getId())
                .title(task.getTitle())
                .description(task.getDescription())
                .completed(task.getCompleted())
                .priority(task.getPriority())
                .dueDate(task.getDueDate())
                .position(task.getPosition())
                .moduleId(task.getModule() != null ? task.getModule().getId() : null)
                .moduleName(task.getModule() != null ? task.getModule().getName() : "Colector")
                .sectionId(task.getSection() != null ? task.getSection().getId() : null)
                .sectionName(task.getSection() != null ? task.getSection().getName() : null)
                .labels(task.getLabels() != null
                        ? task.getLabels().stream().map(LabelResponse::fromEntity).toList()
                        : List.of())
                .subtasks(task.getSubtasks() != null
                        ? task.getSubtasks().stream().map(SubtaskResponse::fromEntity).toList()
                        : List.of())
                .attachments(task.getAttachments() != null
                        ? task.getAttachments().stream().map(AttachmentResponse::fromEntity).toList()
                        : List.of())
                .recurrenceType(task.getRecurrenceType() != null ? task.getRecurrenceType().name() : "NONE")
                .recurrenceInterval(task.getRecurrenceInterval() != null ? task.getRecurrenceInterval() : 1)
                .createdAt(task.getCreatedAt())
                .updatedAt(task.getUpdatedAt())
                .build();
    }
}
