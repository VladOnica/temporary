package com.dome.todo.service;

import com.dome.todo.dto.ChatResponse;
import com.dome.todo.dto.TaskRequest;
import com.dome.todo.dto.TaskResponse;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Base64;
import java.util.List;
import java.util.Map;

@Service
@Slf4j
public class ChatService {

    private final TaskService taskService;
    private final ObjectMapper objectMapper;
    private final RestTemplate restTemplate;

    @Value("${anthropic.api-key}")
    private String apiKey;

    @Value("${anthropic.model}")
    private String model;

    public ChatService(TaskService taskService, ObjectMapper objectMapper) {
        this.taskService = taskService;
        this.objectMapper = objectMapper;
        this.restTemplate = new RestTemplate();
    }

    public ChatResponse processMessage(String userMessage) {
        try {
            String aiResponse = callClaudeApi(userMessage);
            return parseAiResponse(aiResponse);
        } catch (Exception e) {
            log.error("Error processing chat message", e);
            return ChatResponse.builder()
                    .message("Sorry, I couldn't process that. Please try again.")
                    .build();
        }
    }

    public ChatResponse processMessageWithImage(String userMessage, byte[] imageData, String mimeType) {
        try {
            String aiResponse = callClaudeApiWithImage(userMessage, imageData, mimeType);
            return parseAiResponse(aiResponse);
        } catch (Exception e) {
            log.error("Error processing chat message with image", e);
            return ChatResponse.builder()
                    .message("Sorry, I couldn't process that image. Please try again.")
                    .build();
        }
    }

    private String callClaudeApi(String userMessage) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("x-api-key", apiKey);
        headers.set("anthropic-version", "2023-06-01");

        String systemPrompt = buildSystemPrompt();

        Map<String, Object> requestBody = Map.of(
                "model", model,
                "max_tokens", 1024,
                "system", systemPrompt,
                "messages", List.of(
                        Map.of("role", "user", "content", userMessage)
                )
        );

        HttpEntity<Map<String, Object>> request = new HttpEntity<>(requestBody, headers);

        ResponseEntity<JsonNode> response = restTemplate.exchange(
                "https://api.anthropic.com/v1/messages",
                HttpMethod.POST,
                request,
                JsonNode.class
        );

        JsonNode body = response.getBody();
        if (body != null && body.has("content") && body.get("content").isArray()) {
            return body.get("content").get(0).get("text").asText();
        }

        throw new RuntimeException("Unexpected API response");
    }

    private String callClaudeApiWithImage(String userMessage, byte[] imageData, String mimeType) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("x-api-key", apiKey);
        headers.set("anthropic-version", "2023-06-01");

        String systemPrompt = buildSystemPrompt();
        String base64Image = Base64.getEncoder().encodeToString(imageData);

        Map<String, Object> imageSource = Map.of(
                "type", "base64",
                "media_type", mimeType,
                "data", base64Image
        );

        Map<String, Object> imageContent = Map.of(
                "type", "image",
                "source", imageSource
        );

        Map<String, Object> textContent = Map.of(
                "type", "text",
                "text", userMessage
        );

        Map<String, Object> requestBody = Map.of(
                "model", model,
                "max_tokens", 1024,
                "system", systemPrompt,
                "messages", List.of(
                        Map.of("role", "user", "content", List.of(imageContent, textContent))
                )
        );

        HttpEntity<Map<String, Object>> request = new HttpEntity<>(requestBody, headers);

        ResponseEntity<JsonNode> response = restTemplate.exchange(
                "https://api.anthropic.com/v1/messages",
                HttpMethod.POST,
                request,
                JsonNode.class
        );

        JsonNode body = response.getBody();
        if (body != null && body.has("content") && body.get("content").isArray()) {
            return body.get("content").get(0).get("text").asText();
        }

        throw new RuntimeException("Unexpected API response");
    }

    private String buildSystemPrompt() {
        String today = LocalDate.now().format(DateTimeFormatter.ISO_DATE);
        String dayOfWeek = LocalDate.now().getDayOfWeek().toString();
        String tomorrow = LocalDate.now().plusDays(1).format(DateTimeFormatter.ISO_DATE);

        // Get existing tasks for context
        List<TaskResponse> tasks = taskService.getAllTasks();
        StringBuilder taskContext = new StringBuilder();
        for (TaskResponse t : tasks) {
            taskContext.append("- [")
                    .append(t.getCompleted() ? "done" : "todo")
                    .append("] \"").append(t.getTitle())
                    .append("\" (priority: ").append(t.getPriority())
                    .append(", due: ").append(t.getDueDate() != null ? t.getDueDate().toString() : "none")
                    .append(", module: ").append(t.getModuleName())
                    .append(")\n");
        }

        return "You are a task assistant for a todo app called Dome. Today is " + today + " (" + dayOfWeek + ").\n\n"
                + "Current tasks:\n" + taskContext + "\n"
                + "When the user wants to create a task, respond with ONLY a JSON block in this exact format:\n"
                + "```json\n"
                + "{\n"
                + "  \"action\": \"create_task\",\n"
                + "  \"title\": \"Task title\",\n"
                + "  \"description\": \"\",\n"
                + "  \"priority\": 4,\n"
                + "  \"dueDate\": \"2026-03-18T14:30:00\",\n"
                + "  \"message\": \"Human-friendly confirmation message\"\n"
                + "}\n"
                + "```\n\n"
                + "Rules for parsing:\n"
                + "- \"tomorrow\" means " + tomorrow + "\n"
                + "- \"today\" means " + today + "\n"
                + "- \"next monday/tuesday/etc\" means the next occurrence of that day\n"
                + "- Times like \"at 6\" default to 18:00 (PM) unless \"am\" is specified\n"
                + "- \"at 2:30\" or \"at 2:30pm\" = 14:30, \"at 9am\" = 09:00\n"
                + "- If no time is specified, set dueDate to the date with T00:00:00\n"
                + "- If no date is specified, assume today\n"
                + "- Priority: \"urgent\" = 1, \"high\" or \"important\" = 2, \"medium\" = 3, default = 4\n"
                + "- Keep the title clean and concise (don't include the date/time in the title)\n\n"
                + "When the user asks about their tasks (e.g. \"what do I have tomorrow?\", \"show my tasks\"), respond with a helpful summary. Do NOT use JSON format for queries - just respond in plain text.\n\n"
                + "When the user says something conversational (greeting, thanks, etc.), respond naturally in plain text.\n\n"
                + "Only use the JSON format when the user clearly wants to CREATE a new task.\n"
                + "Keep all responses concise.";
    }

    private ChatResponse parseAiResponse(String aiResponse) {
        // Check if response contains a JSON block
        String jsonBlock = extractJsonBlock(aiResponse);

        if (jsonBlock != null) {
            try {
                JsonNode parsed = objectMapper.readTree(jsonBlock);
                String action = parsed.has("action") ? parsed.get("action").asText() : "";

                if ("create_task".equals(action)) {
                    return createTaskFromAi(parsed);
                }
            } catch (Exception e) {
                log.warn("Failed to parse AI JSON response", e);
            }
        }

        // Plain text response
        return ChatResponse.builder()
                .message(aiResponse.trim())
                .build();
    }

    private String extractJsonBlock(String text) {
        // Try to extract ```json ... ``` block
        int jsonStart = text.indexOf("```json");
        if (jsonStart >= 0) {
            int contentStart = text.indexOf("\n", jsonStart) + 1;
            int jsonEnd = text.indexOf("```", contentStart);
            if (jsonEnd > contentStart) {
                return text.substring(contentStart, jsonEnd).trim();
            }
        }

        // Try to extract raw JSON object
        int braceStart = text.indexOf("{");
        int braceEnd = text.lastIndexOf("}");
        if (braceStart >= 0 && braceEnd > braceStart) {
            return text.substring(braceStart, braceEnd + 1).trim();
        }

        return null;
    }

    private ChatResponse createTaskFromAi(JsonNode parsed) {
        TaskRequest taskRequest = new TaskRequest();
        taskRequest.setTitle(parsed.get("title").asText());
        taskRequest.setDescription(parsed.has("description") ? parsed.get("description").asText("") : "");
        taskRequest.setPriority(parsed.has("priority") ? parsed.get("priority").asInt(4) : 4);

        if (parsed.has("dueDate") && !parsed.get("dueDate").isNull()) {
            String dueDateStr = parsed.get("dueDate").asText();
            try {
                LocalDateTime dueDate = LocalDateTime.parse(dueDateStr, DateTimeFormatter.ISO_LOCAL_DATE_TIME);
                taskRequest.setDueDate(dueDate);
            } catch (Exception e) {
                try {
                    LocalDate date = LocalDate.parse(dueDateStr, DateTimeFormatter.ISO_DATE);
                    taskRequest.setDueDate(date.atStartOfDay());
                } catch (Exception e2) {
                    log.warn("Could not parse due date: {}", dueDateStr);
                }
            }
        }

        TaskResponse created = taskService.createTask(taskRequest);

        String message = parsed.has("message") ? parsed.get("message").asText() : "Task created!";

        return ChatResponse.builder()
                .message(message)
                .createdTask(created)
                .build();
    }
}
