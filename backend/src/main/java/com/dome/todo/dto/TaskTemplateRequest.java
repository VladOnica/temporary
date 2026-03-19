package com.dome.todo.dto;

import jakarta.validation.constraints.*;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TaskTemplateRequest {

    @NotBlank(message = "Template name is required")
    @Size(max = 255, message = "Template name must be at most 255 characters")
    private String name;

    @NotBlank(message = "Task title is required")
    @Size(max = 500, message = "Task title must be at most 500 characters")
    private String title;

    private String description;

    @Min(value = 1, message = "Priority must be between 1 and 4")
    @Max(value = 4, message = "Priority must be between 1 and 4")
    private Integer priority;

    private String recurrenceType;

    private Integer recurrenceInterval;
}
