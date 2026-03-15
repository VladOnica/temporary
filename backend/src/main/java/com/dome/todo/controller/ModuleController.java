package com.dome.todo.controller;

import com.dome.todo.dto.*;
import com.dome.todo.service.ModuleService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/modules")
@RequiredArgsConstructor
@Tag(name = "Modules", description = "Module management endpoints")
public class ModuleController {

    private final ModuleService moduleService;

    @GetMapping
    @Operation(summary = "Get all modules")
    public ResponseEntity<List<ModuleResponse>> getAllModules() {
        return ResponseEntity.ok(moduleService.getAllModules());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get module by ID")
    public ResponseEntity<ModuleResponse> getModuleById(@PathVariable Long id) {
        return ResponseEntity.ok(moduleService.getModuleById(id));
    }

    @PostMapping
    @Operation(summary = "Create a new module")
    public ResponseEntity<ModuleResponse> createModule(@Valid @RequestBody ModuleRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(moduleService.createModule(request));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update a module")
    public ResponseEntity<ModuleResponse> updateModule(@PathVariable Long id,
                                                         @Valid @RequestBody ModuleRequest request) {
        return ResponseEntity.ok(moduleService.updateModule(id, request));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a module")
    public ResponseEntity<Void> deleteModule(@PathVariable Long id) {
        moduleService.deleteModule(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/tasks")
    @Operation(summary = "Get all tasks for a module")
    public ResponseEntity<List<TaskResponse>> getModuleTasks(@PathVariable Long id) {
        return ResponseEntity.ok(moduleService.getTasksForModule(id));
    }

    @GetMapping("/{id}/sections")
    @Operation(summary = "Get all sections for a module")
    public ResponseEntity<List<SectionResponse>> getModuleSections(@PathVariable Long id) {
        return ResponseEntity.ok(moduleService.getSectionsForModule(id));
    }
}
