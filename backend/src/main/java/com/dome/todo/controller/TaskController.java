package com.dome.todo.controller;

import com.dome.todo.dto.BulkRequest;
import com.dome.todo.dto.ReorderRequest;
import com.dome.todo.dto.TaskRequest;
import com.dome.todo.dto.TaskResponse;
import com.dome.todo.service.TaskService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/tasks")
@RequiredArgsConstructor
@Tag(name = "Tasks", description = "Task management endpoints")
public class TaskController {

    private final TaskService taskService;

    @GetMapping
    @Operation(summary = "Get all tasks")
    public ResponseEntity<List<TaskResponse>> getAllTasks() {
        return ResponseEntity.ok(taskService.getAllTasks());
    }

    @GetMapping("/filtered")
    @Operation(summary = "Get tasks with optional filters and sorting")
    public ResponseEntity<List<TaskResponse>> getFilteredTasks(
            @RequestParam(required = false) Boolean completed,
            @RequestParam(required = false) Integer priority,
            @RequestParam(required = false) String sortBy,
            @RequestParam(required = false) String sortDir) {
        return ResponseEntity.ok(taskService.getFilteredTasks(completed, priority, sortBy, sortDir));
    }

    @GetMapping("/{id:\\d+}")
    @Operation(summary = "Get task by ID")
    public ResponseEntity<TaskResponse> getTaskById(@PathVariable Long id) {
        return ResponseEntity.ok(taskService.getTaskById(id));
    }

    @PostMapping
    @Operation(summary = "Create a new task")
    public ResponseEntity<TaskResponse> createTask(@Valid @RequestBody TaskRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(taskService.createTask(request));
    }

    @PutMapping("/{id:\\d+}")
    @Operation(summary = "Update a task")
    public ResponseEntity<TaskResponse> updateTask(@PathVariable Long id,
                                                   @Valid @RequestBody TaskRequest request) {
        return ResponseEntity.ok(taskService.updateTask(id, request));
    }

    @DeleteMapping("/{id:\\d+}")
    @Operation(summary = "Delete a task")
    public ResponseEntity<Void> deleteTask(@PathVariable Long id) {
        taskService.deleteTask(id);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id:\\d+}/toggle")
    @Operation(summary = "Toggle task completion status")
    public ResponseEntity<TaskResponse> toggleTask(@PathVariable Long id) {
        return ResponseEntity.ok(taskService.toggleTaskCompletion(id));
    }

    @PutMapping("/reorder")
    @Operation(summary = "Reorder a task (change position, module, or section)")
    public ResponseEntity<TaskResponse> reorderTask(@Valid @RequestBody ReorderRequest request) {
        return ResponseEntity.ok(taskService.reorderTask(request));
    }

    @GetMapping("/filter/module/{moduleId}")
    @Operation(summary = "Get tasks filtered by module")
    public ResponseEntity<List<TaskResponse>> getTasksByModule(@PathVariable Long moduleId) {
        return ResponseEntity.ok(taskService.getTasksByModule(moduleId));
    }

    @GetMapping("/filter/section/{sectionId}")
    @Operation(summary = "Get tasks filtered by section")
    public ResponseEntity<List<TaskResponse>> getTasksBySection(@PathVariable Long sectionId) {
        return ResponseEntity.ok(taskService.getTasksBySection(sectionId));
    }

    @GetMapping("/filter/label/{labelId}")
    @Operation(summary = "Get tasks filtered by label")
    public ResponseEntity<List<TaskResponse>> getTasksByLabel(@PathVariable Long labelId) {
        return ResponseEntity.ok(taskService.getTasksByLabel(labelId));
    }

    @GetMapping("/calendar")
    @Operation(summary = "Get tasks by date range for calendar view")
    public ResponseEntity<List<TaskResponse>> getTasksByDateRange(
            @RequestParam LocalDate start,
            @RequestParam LocalDate end) {
        return ResponseEntity.ok(taskService.getTasksByDateRange(start, end));
    }

    @GetMapping("/today")
    @Operation(summary = "Get tasks due today and overdue tasks")
    public ResponseEntity<List<TaskResponse>> getTodayTasks() {
        return ResponseEntity.ok(taskService.getTodayTasks());
    }

    @GetMapping("/search")
    @Operation(summary = "Search tasks by title or description")
    public ResponseEntity<List<TaskResponse>> searchTasks(@RequestParam String q) {
        return ResponseEntity.ok(taskService.searchTasks(q));
    }

    @PostMapping("/bulk/complete")
    @Operation(summary = "Toggle completion for multiple tasks")
    public ResponseEntity<List<TaskResponse>> bulkComplete(@Valid @RequestBody BulkRequest request) {
        return ResponseEntity.ok(taskService.bulkComplete(request.getTaskIds()));
    }

    @PostMapping("/bulk/delete")
    @Operation(summary = "Delete multiple tasks")
    public ResponseEntity<Void> bulkDelete(@Valid @RequestBody BulkRequest request) {
        taskService.bulkDelete(request.getTaskIds());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/bulk/move")
    @Operation(summary = "Move multiple tasks to a module/section")
    public ResponseEntity<List<TaskResponse>> bulkMove(@Valid @RequestBody BulkRequest request) {
        return ResponseEntity.ok(taskService.bulkMove(request.getTaskIds(), request.getModuleId(), request.getSectionId()));
    }
}
