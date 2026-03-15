package com.dome.todo.controller;

import com.dome.todo.dto.ChatRequest;
import com.dome.todo.dto.ChatResponse;
import com.dome.todo.service.ChatService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/chat")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Chat", description = "AI chat assistant endpoints")
public class ChatController {

    private final ChatService chatService;

    @PostMapping
    @Operation(summary = "Send a message to the AI assistant")
    public ResponseEntity<ChatResponse> chat(@Valid @RequestBody ChatRequest request) {
        return ResponseEntity.ok(chatService.processMessage(request.getMessage()));
    }

    @PostMapping(value = "/with-image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Send a message with an optional image to the AI assistant")
    public ResponseEntity<ChatResponse> chatWithImage(
            @RequestPart("message") String message,
            @RequestPart(value = "image", required = false) MultipartFile image) {
        try {
            if (image != null && !image.isEmpty()) {
                String mimeType = image.getContentType() != null ? image.getContentType() : "image/png";
                return ResponseEntity.ok(
                        chatService.processMessageWithImage(message, image.getBytes(), mimeType));
            }
            return ResponseEntity.ok(chatService.processMessage(message));
        } catch (Exception e) {
            log.error("Error processing chat with image", e);
            return ResponseEntity.ok(ChatResponse.builder()
                    .message("Sorry, I couldn't process the image. Please try again.")
                    .build());
        }
    }
}
