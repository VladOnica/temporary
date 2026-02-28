package com.dome.todo.dto;

import com.dome.todo.entity.Task;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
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
    private LocalDate dueDate;
    private Integer position;
    private Long projectId;
    private String projectName;
    private Long sectionId;
    private String sectionName;
    private List<LabelResponse> labels;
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
                .projectId(task.getProject() != null ? task.getProject().getId() : null)
                .projectName(task.getProject() != null ? task.getProject().getName() : "Inbox")
                .sectionId(task.getSection() != null ? task.getSection().getId() : null)
                .sectionName(task.getSection() != null ? task.getSection().getName() : null)
                .labels(task.getLabels() != null
                        ? task.getLabels().stream().map(LabelResponse::fromEntity).toList()
                        : List.of())
                .createdAt(task.getCreatedAt())
                .updatedAt(task.getUpdatedAt())
                .build();
    }
}
