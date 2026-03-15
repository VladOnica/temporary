package com.dome.todo.controller;

import com.dome.todo.dto.TaskRequest;
import com.dome.todo.dto.TaskResponse;
import com.dome.todo.service.DataService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/data")
@RequiredArgsConstructor
@Tag(name = "Data", description = "Import/Export endpoints")
public class DataController {

    private final DataService dataService;

    @GetMapping("/export/json")
    @Operation(summary = "Export all tasks as JSON")
    public ResponseEntity<List<TaskResponse>> exportJson() {
        List<TaskResponse> tasks = dataService.exportTasksAsJson();
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=tasks.json")
                .body(tasks);
    }

    @GetMapping("/export/csv")
    @Operation(summary = "Export all tasks as CSV")
    public ResponseEntity<byte[]> exportCsv() {
        String csv = dataService.exportTasksAsCsv();
        byte[] csvBytes = csv.getBytes(java.nio.charset.StandardCharsets.UTF_8);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=tasks.csv")
                .contentType(MediaType.parseMediaType("text/csv; charset=UTF-8"))
                .body(csvBytes);
    }

    @PostMapping("/import/json")
    @Operation(summary = "Import tasks from JSON array")
    public ResponseEntity<List<TaskResponse>> importJson(@Valid @RequestBody List<TaskRequest> requests) {
        List<TaskResponse> imported = dataService.importTasksFromJson(requests);
        return ResponseEntity.status(HttpStatus.CREATED).body(imported);
    }
}
