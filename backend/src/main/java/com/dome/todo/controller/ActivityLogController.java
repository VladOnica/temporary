package com.dome.todo.controller;

import com.dome.todo.dto.ActivityLogResponse;
import com.dome.todo.service.ActivityLogService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/activity")
@RequiredArgsConstructor
@Tag(name = "Activity Log", description = "Activity log endpoints")
public class ActivityLogController {

    private final ActivityLogService activityLogService;

    @GetMapping
    @Operation(summary = "Get recent activity, optionally filtered by entity type")
    public ResponseEntity<List<ActivityLogResponse>> getActivity(
            @RequestParam(required = false) String type) {
        if (type != null && !type.isBlank()) {
            return ResponseEntity.ok(activityLogService.getActivityByType(type.toUpperCase()));
        }
        return ResponseEntity.ok(activityLogService.getRecentActivity());
    }
}
