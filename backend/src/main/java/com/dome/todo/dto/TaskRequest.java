package com.dome.todo.dto;

import jakarta.validation.constraints.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TaskRequest {

    @NotBlank(message = "Task title is required")
    @Size(max = 500, message = "Task title must be at most 500 characters")
    private String title;

    private String description;

    private Boolean completed;

    @Min(value = 1, message = "Priority must be between 1 and 4")
    @Max(value = 4, message = "Priority must be between 1 and 4")
    private Integer priority;

    private LocalDateTime dueDate;

    private Integer position;

    private Long moduleId;

    private Long sectionId;

    private List<Long> labelIds;

    private String recurrenceType;

    private Integer recurrenceInterval;
}
