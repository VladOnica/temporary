package com.dome.todo.controller;

import com.dome.todo.dto.EmailRequest;
import com.dome.todo.dto.TaskResponse;
import com.dome.todo.service.EmailService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/email")
@RequiredArgsConstructor
@Tag(name = "Email", description = "Email integration endpoints")
public class EmailController {

    private final EmailService emailService;

    @GetMapping("/status")
    @Operation(summary = "Check if email is configured")
    public ResponseEntity<Map<String, Boolean>> getStatus() {
        return ResponseEntity.ok(Map.of("configured", emailService.isConfigured()));
    }

    @PostMapping("/send-reminder")
    @Operation(summary = "Send a task reminder email")
    public ResponseEntity<Map<String, String>> sendReminder(@RequestBody EmailRequest request) {
        if (request.getEmail() == null || request.getEmail().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Email address is required"));
        }
        if (request.getTaskId() == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Task ID is required"));
        }

        if (!emailService.isConfigured()) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(Map.of("error", "Email service is not configured. Set MAIL_HOST, MAIL_USERNAME, and MAIL_PASSWORD environment variables."));
        }

        emailService.sendTaskReminder(request.getEmail(), request.getTaskId());
        return ResponseEntity.ok(Map.of("message", "Reminder sent successfully"));
    }

    @PostMapping("/send-summary")
    @Operation(summary = "Send daily summary email")
    public ResponseEntity<Map<String, String>> sendSummary(@RequestBody EmailRequest request) {
        if (request.getEmail() == null || request.getEmail().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Email address is required"));
        }

        if (!emailService.isConfigured()) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(Map.of("error", "Email service is not configured. Set MAIL_HOST, MAIL_USERNAME, and MAIL_PASSWORD environment variables."));
        }

        emailService.sendDailySummary(request.getEmail());
        return ResponseEntity.ok(Map.of("message", "Daily summary sent successfully"));
    }

    @PostMapping("/create-from-email")
    @Operation(summary = "Create a task from email content")
    public ResponseEntity<TaskResponse> createFromEmail(@RequestBody EmailRequest request) {
        TaskResponse task = emailService.createTaskFromEmail(request.getSubject(), request.getBody());
        return ResponseEntity.status(HttpStatus.CREATED).body(task);
    }
}
