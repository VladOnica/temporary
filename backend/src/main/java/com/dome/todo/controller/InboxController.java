package com.dome.todo.controller;

import com.dome.todo.dto.SectionResponse;
import com.dome.todo.dto.TaskResponse;
import com.dome.todo.service.SectionService;
import com.dome.todo.service.TaskService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/inbox")
@RequiredArgsConstructor
@Tag(name = "Inbox", description = "Inbox endpoints - tasks and sections without a project")
public class InboxController {

    private final TaskService taskService;
    private final SectionService sectionService;

    @GetMapping("/tasks")
    @Operation(summary = "Get all inbox tasks (tasks with no project)")
    public ResponseEntity<List<TaskResponse>> getInboxTasks() {
        return ResponseEntity.ok(taskService.getInboxTasks());
    }

    @GetMapping("/sections")
    @Operation(summary = "Get all inbox sections (sections with no project)")
    public ResponseEntity<List<SectionResponse>> getInboxSections() {
        return ResponseEntity.ok(sectionService.getInboxSections());
    }
}
