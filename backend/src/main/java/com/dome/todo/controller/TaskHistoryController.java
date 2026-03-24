package com.dome.todo.controller;

import com.dome.todo.dto.TaskHistoryResponse;
import com.dome.todo.service.TaskHistoryService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/tasks")
@RequiredArgsConstructor
@Tag(name = "Task History", description = "Task audit/versioning endpoints")
public class TaskHistoryController {

    private final TaskHistoryService taskHistoryService;

    @GetMapping("/{taskId}/history")
    @Operation(summary = "Get change history for a specific task")
    public ResponseEntity<List<TaskHistoryResponse>> getTaskHistory(@PathVariable Long taskId) {
        return ResponseEntity.ok(taskHistoryService.getHistoryByTask(taskId));
    }

    @GetMapping("/history/recent")
    @Operation(summary = "Get recent change history across all tasks")
    public ResponseEntity<List<TaskHistoryResponse>> getRecentHistory() {
        return ResponseEntity.ok(taskHistoryService.getRecentHistory());
    }
}
