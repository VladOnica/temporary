package com.dome.todo.dto;

import com.dome.todo.entity.Subtask;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SubtaskResponse {

    private Long id;
    private String title;
    private Boolean completed;
    private Integer position;
    private LocalDateTime createdAt;

    public static SubtaskResponse fromEntity(Subtask subtask) {
        return SubtaskResponse.builder()
                .id(subtask.getId())
                .title(subtask.getTitle())
                .completed(subtask.getCompleted())
                .position(subtask.getPosition())
                .createdAt(subtask.getCreatedAt())
                .build();
    }
}
