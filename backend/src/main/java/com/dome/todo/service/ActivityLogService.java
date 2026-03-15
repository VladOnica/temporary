package com.dome.todo.service;

import com.dome.todo.dto.ActivityLogResponse;
import com.dome.todo.entity.ActivityLog;
import com.dome.todo.repository.ActivityLogRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class ActivityLogService {

    private final ActivityLogRepository activityLogRepository;

    public void log(String action, String entityType, Long entityId, String entityTitle, String details) {
        ActivityLog log = ActivityLog.builder()
                .action(action)
                .entityType(entityType)
                .entityId(entityId)
                .entityTitle(entityTitle)
                .details(details)
                .build();
        activityLogRepository.save(log);
    }

    @Transactional(readOnly = true)
    public List<ActivityLogResponse> getRecentActivity() {
        return activityLogRepository.findTop50ByOrderByCreatedAtDesc()
                .stream()
                .map(ActivityLogResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ActivityLogResponse> getActivityByType(String entityType) {
        return activityLogRepository.findByEntityTypeOrderByCreatedAtDesc(entityType)
                .stream()
                .map(ActivityLogResponse::fromEntity)
                .toList();
    }
}
