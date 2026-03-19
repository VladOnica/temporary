package com.dome.todo.controller;

import com.dome.todo.dto.TaskResponse;
import com.dome.todo.dto.TaskTemplateRequest;
import com.dome.todo.dto.TaskTemplateResponse;
import com.dome.todo.service.TaskTemplateService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/templates")
@RequiredArgsConstructor
@Tag(name = "Task Templates", description = "Task template management endpoints")
public class TaskTemplateController {

    private final TaskTemplateService templateService;

    @GetMapping
    @Operation(summary = "Get all task templates")
    public ResponseEntity<List<TaskTemplateResponse>> getAllTemplates() {
        return ResponseEntity.ok(templateService.getAllTemplates());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get a task template by ID")
    public ResponseEntity<TaskTemplateResponse> getTemplateById(@PathVariable Long id) {
        return ResponseEntity.ok(templateService.getTemplateById(id));
    }

    @PostMapping
    @Operation(summary = "Create a new task template")
    public ResponseEntity<TaskTemplateResponse> createTemplate(@Valid @RequestBody TaskTemplateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(templateService.createTemplate(request));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update a task template")
    public ResponseEntity<TaskTemplateResponse> updateTemplate(@PathVariable Long id,
                                                                @Valid @RequestBody TaskTemplateRequest request) {
        return ResponseEntity.ok(templateService.updateTemplate(id, request));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a task template")
    public ResponseEntity<Void> deleteTemplate(@PathVariable Long id) {
        templateService.deleteTemplate(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/apply")
    @Operation(summary = "Create a task from a template")
    public ResponseEntity<TaskResponse> applyTemplate(@PathVariable Long id,
                                                       @RequestParam(required = false) Long moduleId,
                                                       @RequestParam(required = false) Long sectionId) {
        return ResponseEntity.status(HttpStatus.CREATED).body(templateService.applyTemplate(id, moduleId, sectionId));
    }
}
