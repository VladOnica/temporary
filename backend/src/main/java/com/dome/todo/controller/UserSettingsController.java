package com.dome.todo.controller;

import com.dome.todo.dto.UserSettingsRequest;
import com.dome.todo.dto.UserSettingsResponse;
import com.dome.todo.service.UserSettingsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/settings")
@RequiredArgsConstructor
@Tag(name = "User Settings", description = "User settings management endpoints")
public class UserSettingsController {

    private final UserSettingsService userSettingsService;

    @GetMapping
    @Operation(summary = "Get user settings")
    public ResponseEntity<UserSettingsResponse> getSettings() {
        return ResponseEntity.ok(userSettingsService.getSettings());
    }

    @PutMapping
    @Operation(summary = "Update user settings")
    public ResponseEntity<UserSettingsResponse> updateSettings(@Valid @RequestBody UserSettingsRequest request) {
        return ResponseEntity.ok(userSettingsService.updateSettings(request));
    }
}
