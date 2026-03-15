package com.dome.todo.dto;

import com.dome.todo.entity.ActivityLog;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ActivityLogResponse {

    private Long id;
    private String action;
    private String entityType;
    private Long entityId;
    private String entityTitle;
    private String details;
    private LocalDateTime createdAt;

    public static ActivityLogResponse fromEntity(ActivityLog log) {
        return ActivityLogResponse.builder()
                .id(log.getId())
                .action(log.getAction())
                .entityType(log.getEntityType())
                .entityId(log.getEntityId())
                .entityTitle(log.getEntityTitle())
                .details(log.getDetails())
                .createdAt(log.getCreatedAt())
                .build();
    }
}
