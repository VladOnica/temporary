package com.dome.todo.controller;

import com.dome.todo.dto.AttachmentResponse;
import com.dome.todo.entity.Attachment;
import com.dome.todo.service.AttachmentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Path;
import java.util.List;

@RestController
@RequestMapping("/api/tasks/{taskId}/attachments")
@RequiredArgsConstructor
@Tag(name = "Attachments", description = "File attachment management endpoints")
public class AttachmentController {

    private final AttachmentService attachmentService;

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Upload a file attachment to a task")
    public ResponseEntity<AttachmentResponse> upload(@PathVariable Long taskId,
                                                      @RequestParam("file") MultipartFile file) {
        return ResponseEntity.status(HttpStatus.CREATED).body(attachmentService.upload(taskId, file));
    }

    @GetMapping
    @Operation(summary = "List attachments for a task")
    public ResponseEntity<List<AttachmentResponse>> getByTask(@PathVariable Long taskId) {
        return ResponseEntity.ok(attachmentService.getByTask(taskId));
    }

    @GetMapping("/{id}/download")
    @Operation(summary = "Download an attachment file")
    public ResponseEntity<Resource> download(@PathVariable Long taskId, @PathVariable Long id) {
        try {
            Path filePath = attachmentService.download(id);
            Attachment attachment = attachmentService.getAttachment(id);
            Resource resource = new UrlResource(filePath.toUri());

            String contentType = attachment.getFileType() != null ? attachment.getFileType() : "application/octet-stream";

            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(contentType))
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + attachment.getFileName() + "\"")
                    .body(resource);
        } catch (MalformedURLException e) {
            throw new RuntimeException("Could not read file", e);
        }
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete an attachment")
    public ResponseEntity<Void> delete(@PathVariable Long taskId, @PathVariable Long id) {
        attachmentService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
