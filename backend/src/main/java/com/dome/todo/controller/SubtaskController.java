package com.dome.todo.controller;

import com.dome.todo.dto.SubtaskRequest;
import com.dome.todo.dto.SubtaskResponse;
import com.dome.todo.service.SubtaskService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/tasks/{taskId}/subtasks")
@RequiredArgsConstructor
@Tag(name = "Subtasks", description = "Subtask management endpoints")
public class SubtaskController {

    private final SubtaskService subtaskService;

    @GetMapping
    @Operation(summary = "Get all subtasks for a task")
    public ResponseEntity<List<SubtaskResponse>> getSubtasks(@PathVariable Long taskId) {
        return ResponseEntity.ok(subtaskService.getByTaskId(taskId));
    }

    @PostMapping
    @Operation(summary = "Create a new subtask")
    public ResponseEntity<SubtaskResponse> createSubtask(
            @PathVariable Long taskId,
            @Valid @RequestBody SubtaskRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(subtaskService.create(taskId, request));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update a subtask")
    public ResponseEntity<SubtaskResponse> updateSubtask(
            @PathVariable Long taskId,
            @PathVariable Long id,
            @Valid @RequestBody SubtaskRequest request) {
        return ResponseEntity.ok(subtaskService.update(taskId, id, request));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a subtask")
    public ResponseEntity<Void> deleteSubtask(
            @PathVariable Long taskId,
            @PathVariable Long id) {
        subtaskService.delete(taskId, id);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id}/toggle")
    @Operation(summary = "Toggle subtask completion")
    public ResponseEntity<SubtaskResponse> toggleSubtask(
            @PathVariable Long taskId,
            @PathVariable Long id) {
        return ResponseEntity.ok(subtaskService.toggle(taskId, id));
    }
}
