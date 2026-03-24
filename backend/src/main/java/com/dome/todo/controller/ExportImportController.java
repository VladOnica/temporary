package com.dome.todo.controller;

import com.dome.todo.service.ExportImportService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

@RestController
@RequestMapping("/api/tasks")
@RequiredArgsConstructor
@Tag(name = "Export/Import", description = "Task export and import endpoints")
public class ExportImportController {

    private final ExportImportService exportImportService;

    @GetMapping("/export/csv")
    @Operation(summary = "Export all tasks to CSV")
    public ResponseEntity<byte[]> exportToCsv() {
        String csv = exportImportService.exportTasksToCsv();
        byte[] csvBytes = csv.getBytes(java.nio.charset.StandardCharsets.UTF_8);

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=tasks.csv")
                .contentType(MediaType.parseMediaType("text/csv"))
                .contentLength(csvBytes.length)
                .body(csvBytes);
    }

    @PostMapping("/import/csv")
    @Operation(summary = "Import tasks from CSV file")
    public ResponseEntity<Map<String, Object>> importFromCsv(@RequestParam("file") MultipartFile file) {
        int imported = exportImportService.importTasksFromCsv(file);
        return ResponseEntity.ok(Map.of(
                "message", "Successfully imported " + imported + " tasks",
                "count", imported
        ));
    }
}
