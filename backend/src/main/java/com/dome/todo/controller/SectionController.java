package com.dome.todo.controller;

import com.dome.todo.dto.ReorderRequest;
import com.dome.todo.dto.SectionRequest;
import com.dome.todo.dto.SectionResponse;
import com.dome.todo.service.SectionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/sections")
@RequiredArgsConstructor
@Tag(name = "Sections", description = "Section management endpoints")
public class SectionController {

    private final SectionService sectionService;

    @GetMapping
    @Operation(summary = "Get all sections")
    public ResponseEntity<List<SectionResponse>> getAllSections() {
        return ResponseEntity.ok(sectionService.getAllSections());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get section by ID")
    public ResponseEntity<SectionResponse> getSectionById(@PathVariable Long id) {
        return ResponseEntity.ok(sectionService.getSectionById(id));
    }

    @PostMapping
    @Operation(summary = "Create a new section")
    public ResponseEntity<SectionResponse> createSection(@Valid @RequestBody SectionRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(sectionService.createSection(request));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update a section")
    public ResponseEntity<SectionResponse> updateSection(@PathVariable Long id,
                                                         @Valid @RequestBody SectionRequest request) {
        return ResponseEntity.ok(sectionService.updateSection(id, request));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a section")
    public ResponseEntity<Void> deleteSection(@PathVariable Long id) {
        sectionService.deleteSection(id);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/reorder")
    @Operation(summary = "Reorder a section")
    public ResponseEntity<SectionResponse> reorderSection(@Valid @RequestBody ReorderRequest request) {
        return ResponseEntity.ok(sectionService.reorderSection(request));
    }
}
