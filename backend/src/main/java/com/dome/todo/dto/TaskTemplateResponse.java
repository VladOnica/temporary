package com.dome.todo.dto;

import com.dome.todo.entity.TaskTemplate;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TaskTemplateResponse {

    private Long id;
    private String name;
    private String title;
    private String description;
    private Integer priority;
    private String recurrenceType;
    private Integer recurrenceInterval;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public static TaskTemplateResponse fromEntity(TaskTemplate template) {
        return TaskTemplateResponse.builder()
                .id(template.getId())
                .name(template.getName())
                .title(template.getTitle())
                .description(template.getDescription())
                .priority(template.getPriority())
                .recurrenceType(template.getRecurrenceType() != null ? template.getRecurrenceType().name() : "NONE")
                .recurrenceInterval(template.getRecurrenceInterval() != null ? template.getRecurrenceInterval() : 1)
                .createdAt(template.getCreatedAt())
                .updatedAt(template.getUpdatedAt())
                .build();
    }
}
