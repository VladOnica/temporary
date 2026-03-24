package com.dome.todo.dto;

import com.dome.todo.entity.TaskHistory;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TaskHistoryResponse {

    private Long id;
    private Long taskId;
    private String taskTitle;
    private String fieldName;
    private String oldValue;
    private String newValue;
    private String changedBy;
    private String action;
    private LocalDateTime createdAt;

    public static TaskHistoryResponse fromEntity(TaskHistory history) {
        return TaskHistoryResponse.builder()
                .id(history.getId())
                .taskId(history.getTaskId())
                .taskTitle(history.getTaskTitle())
                .fieldName(history.getFieldName())
                .oldValue(history.getOldValue())
                .newValue(history.getNewValue())
                .changedBy(history.getChangedBy())
                .action(history.getAction())
                .createdAt(history.getCreatedAt())
                .build();
    }
}
