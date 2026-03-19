package com.dome.todo.service;

import com.dome.todo.dto.*;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
@Slf4j
public class ChatService {

    private final TaskService taskService;
    private final ModuleService moduleService;
    private final SectionService sectionService;
    private final LabelService labelService;
    private final ObjectMapper objectMapper;
    private final RestTemplate restTemplate;

    @Value("${anthropic.api-key}")
    private String apiKey;

    @Value("${anthropic.model}")
    private String model;

    public ChatService(TaskService taskService, ModuleService moduleService,
                       SectionService sectionService, LabelService labelService,
                       ObjectMapper objectMapper) {
        this.taskService = taskService;
        this.moduleService = moduleService;
        this.sectionService = sectionService;
        this.labelService = labelService;
        this.objectMapper = objectMapper;
        this.restTemplate = new RestTemplate();
    }

    public ChatResponse processMessage(String userMessage) {
        try {
            List<Map<String, Object>> messages = new ArrayList<>();
            messages.add(Map.of("role", "user", "content", userMessage));
            return executeWithTools(messages);
        } catch (Exception e) {
            log.error("Error processing chat message", e);
            return ChatResponse.builder()
                    .message("Sorry, I couldn't process that. Please try again.")
                    .build();
        }
    }

    public ChatResponse processMessageWithImage(String userMessage, byte[] imageData, String mimeType) {
        try {
            String base64Image = Base64.getEncoder().encodeToString(imageData);

            Map<String, Object> imageSource = Map.of(
                    "type", "base64",
                    "media_type", mimeType,
                    "data", base64Image
            );
            Map<String, Object> imageContent = Map.of("type", "image", "source", imageSource);
            Map<String, Object> textContent = Map.of("type", "text", "text", userMessage);

            List<Map<String, Object>> messages = new ArrayList<>();
            messages.add(Map.of("role", "user", "content", List.of(imageContent, textContent)));
            return executeWithTools(messages);
        } catch (Exception e) {
            log.error("Error processing chat message with image", e);
            return ChatResponse.builder()
                    .message("Sorry, I couldn't process that image. Please try again.")
                    .build();
        }
    }

    // ======================== Tool-use execution loop ========================

    private ChatResponse executeWithTools(List<Map<String, Object>> messages) throws JsonProcessingException {
        JsonNode response = callClaudeWithTools(messages);

        List<TaskResponse> createdTasks = new ArrayList<>();
        List<TaskResponse> updatedTasks = new ArrayList<>();
        List<Long> deletedTaskIds = new ArrayList<>();

        int iterations = 0;
        while (response.has("stop_reason")
                && "tool_use".equals(response.get("stop_reason").asText())
                && iterations < 10) {

            JsonNode content = response.get("content");

            // Add assistant's response (with tool_use blocks) to messages
            messages.add(Map.of("role", "assistant", "content",
                    objectMapper.convertValue(content, List.class)));

            // Process each tool_use block and gather results
            List<Map<String, Object>> toolResults = new ArrayList<>();
            for (JsonNode block : content) {
                if ("tool_use".equals(block.get("type").asText())) {
                    String toolName = block.get("name").asText();
                    JsonNode input = block.get("input");
                    String toolUseId = block.get("id").asText();

                    Object result;
                    try {
                        result = executeTool(toolName, input, createdTasks, updatedTasks, deletedTaskIds);
                    } catch (Exception ex) {
                        log.warn("Tool execution failed: {} - {}", toolName, ex.getMessage());
                        result = Map.of("error", ex.getMessage());
                    }

                    toolResults.add(Map.of(
                            "type", "tool_result",
                            "tool_use_id", toolUseId,
                            "content", objectMapper.writeValueAsString(result)
                    ));
                }
            }

            // Send tool results back as the user role
            messages.add(Map.of("role", "user", "content", toolResults));
            response = callClaudeWithTools(messages);
            iterations++;
        }

        // Extract the final text response
        String finalText = extractTextFromResponse(response);

        ChatResponse.ChatResponseBuilder builder = ChatResponse.builder().message(finalText);
        if (!createdTasks.isEmpty()) {
            builder.createdTask(createdTasks.get(0)); // backward compat
            builder.createdTasks(createdTasks);
        }
        if (!updatedTasks.isEmpty()) {
            builder.updatedTasks(updatedTasks);
        }
        if (!deletedTaskIds.isEmpty()) {
            builder.deletedTaskIds(deletedTaskIds);
        }
        return builder.build();
    }

    // ======================== Tool execution dispatch ========================

    @SuppressWarnings("unchecked")
    private Object executeTool(String toolName, JsonNode input,
                               List<TaskResponse> created,
                               List<TaskResponse> updated,
                               List<Long> deleted) {
        return switch (toolName) {
            case "create_task" -> {
                TaskRequest req = new TaskRequest();
                req.setTitle(input.get("title").asText());
                if (has(input, "description")) req.setDescription(input.get("description").asText());
                if (has(input, "priority")) req.setPriority(input.get("priority").asInt());
                if (has(input, "dueDate")) req.setDueDate(parseDueDate(input.get("dueDate").asText()));
                if (has(input, "moduleId")) req.setModuleId(input.get("moduleId").asLong());
                if (has(input, "sectionId")) req.setSectionId(input.get("sectionId").asLong());
                if (has(input, "recurrenceType")) req.setRecurrenceType(input.get("recurrenceType").asText());
                if (has(input, "recurrenceInterval")) req.setRecurrenceInterval(input.get("recurrenceInterval").asInt());
                TaskResponse task = taskService.createTask(req);
                created.add(task);
                yield Map.of("success", true, "task", taskToMap(task));
            }
            case "update_task" -> {
                Long taskId = input.get("taskId").asLong();
                TaskResponse existing = taskService.getTaskById(taskId);
                TaskRequest req = new TaskRequest();
                req.setTitle(has(input, "title") ? input.get("title").asText() : existing.getTitle());
                req.setDescription(has(input, "description") ? input.get("description").asText() : existing.getDescription());
                req.setPriority(has(input, "priority") ? input.get("priority").asInt() : existing.getPriority());
                if (has(input, "dueDate")) {
                    req.setDueDate(parseDueDate(input.get("dueDate").asText()));
                } else if (existing.getDueDate() != null) {
                    req.setDueDate(existing.getDueDate());
                }
                req.setModuleId(has(input, "moduleId") ? input.get("moduleId").asLong() : existing.getModuleId());
                req.setSectionId(has(input, "sectionId") ? input.get("sectionId").asLong() : existing.getSectionId());
                TaskResponse task = taskService.updateTask(taskId, req);
                updated.add(task);
                yield Map.of("success", true, "task", taskToMap(task));
            }
            case "delete_task" -> {
                Long taskId = input.get("taskId").asLong();
                taskService.deleteTask(taskId);
                deleted.add(taskId);
                yield Map.of("success", true, "deletedId", taskId);
            }
            case "complete_task" -> {
                Long taskId = input.get("taskId").asLong();
                TaskResponse task = taskService.toggleTaskCompletion(taskId);
                updated.add(task);
                yield Map.of("success", true, "task", taskToMap(task));
            }
            case "search_tasks" -> {
                String query = input.get("query").asText();
                List<TaskResponse> results = taskService.searchTasks(query);
                yield Map.of("results", results.stream().map(this::taskToMap).toList(), "count", results.size());
            }
            case "get_tasks_today" -> {
                List<TaskResponse> results = taskService.getTodayTasks();
                yield Map.of("tasks", results.stream().map(this::taskToMap).toList(), "count", results.size());
            }
            case "get_all_tasks" -> {
                List<TaskResponse> results = taskService.getAllTasks();
                yield Map.of("tasks", results.stream().map(this::taskToMap).toList(), "count", results.size());
            }
            case "get_tasks_by_module" -> {
                Long moduleId = input.get("moduleId").asLong();
                List<TaskResponse> results = taskService.getTasksByModule(moduleId);
                yield Map.of("tasks", results.stream().map(this::taskToMap).toList(), "count", results.size());
            }
            case "create_module" -> {
                ModuleRequest req = new ModuleRequest();
                req.setName(input.get("name").asText());
                req.setColor(has(input, "color") ? input.get("color").asText() : "#6C5CE7");
                ModuleResponse mod = moduleService.createModule(req);
                yield Map.of("success", true, "module", Map.of(
                        "id", mod.getId(), "name", mod.getName(), "color", mod.getColor()));
            }
            case "create_section" -> {
                SectionRequest req = new SectionRequest();
                req.setName(input.get("name").asText());
                if (has(input, "moduleId") && !input.get("moduleId").isNull()) {
                    req.setModuleId(input.get("moduleId").asLong());
                }
                SectionResponse sec = sectionService.createSection(req);
                yield Map.of("success", true, "section", Map.of(
                        "id", sec.getId(), "name", sec.getName(),
                        "moduleId", sec.getModuleId() != null ? sec.getModuleId() : "inbox"));
            }
            case "create_label" -> {
                LabelRequest req = new LabelRequest();
                req.setName(input.get("name").asText());
                req.setColor(has(input, "color") ? input.get("color").asText() : "#6C5CE7");
                LabelResponse lbl = labelService.createLabel(req);
                yield Map.of("success", true, "label", Map.of(
                        "id", lbl.getId(), "name", lbl.getName(), "color", lbl.getColor()));
            }
            case "get_daily_summary" -> buildDailySummary();
            case "bulk_complete" -> {
                JsonNode ids = input.get("taskIds");
                List<TaskResponse> results = new ArrayList<>();
                for (JsonNode idNode : ids) {
                    TaskResponse t = taskService.toggleTaskCompletion(idNode.asLong());
                    results.add(t);
                }
                updated.addAll(results);
                yield Map.of("success", true, "completed", results.size(),
                        "tasks", results.stream().map(this::taskToMap).toList());
            }
            case "bulk_delete" -> {
                JsonNode ids = input.get("taskIds");
                int count = 0;
                for (JsonNode idNode : ids) {
                    taskService.deleteTask(idNode.asLong());
                    deleted.add(idNode.asLong());
                    count++;
                }
                yield Map.of("success", true, "deleted", count);
            }
            case "reschedule_task" -> {
                Long taskId = input.get("taskId").asLong();
                TaskResponse existing = taskService.getTaskById(taskId);
                TaskRequest req = new TaskRequest();
                req.setTitle(existing.getTitle());
                req.setDescription(existing.getDescription());
                req.setPriority(existing.getPriority());
                req.setDueDate(parseDueDate(input.get("dueDate").asText()));
                req.setModuleId(existing.getModuleId());
                req.setSectionId(existing.getSectionId());
                TaskResponse task = taskService.updateTask(taskId, req);
                updated.add(task);
                yield Map.of("success", true, "task", taskToMap(task));
            }
            case "suggest_priority" -> buildPrioritySuggestions();
            case "smart_schedule" -> buildSmartSchedule();
            default -> Map.of("error", "Unknown tool: " + toolName);
        };
    }

    // ======================== Claude API call with tools ========================

    private JsonNode callClaudeWithTools(List<Map<String, Object>> messages) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("x-api-key", apiKey);
        headers.set("anthropic-version", "2023-06-01");

        Map<String, Object> requestBody = new LinkedHashMap<>();
        requestBody.put("model", model);
        requestBody.put("max_tokens", 4096);
        requestBody.put("system", buildSystemPrompt());
        requestBody.put("tools", getToolDefinitions());
        requestBody.put("messages", messages);

        HttpEntity<Map<String, Object>> request = new HttpEntity<>(requestBody, headers);

        ResponseEntity<JsonNode> response = restTemplate.exchange(
                "https://api.anthropic.com/v1/messages",
                HttpMethod.POST,
                request,
                JsonNode.class
        );

        return response.getBody();
    }

    // ======================== System prompt ========================

    private String buildSystemPrompt() {
        LocalDate today = LocalDate.now();
        String todayStr = today.format(DateTimeFormatter.ISO_DATE);
        String dayOfWeek = today.getDayOfWeek().toString();
        String tomorrowStr = today.plusDays(1).format(DateTimeFormatter.ISO_DATE);

        // Build task context
        List<TaskResponse> tasks = taskService.getAllTasks();
        StringBuilder taskContext = new StringBuilder();
        for (TaskResponse t : tasks) {
            taskContext.append("- [ID:").append(t.getId()).append("] ")
                    .append(t.getCompleted() ? "[DONE]" : "[TODO]")
                    .append(" \"").append(t.getTitle()).append("\"")
                    .append(" (priority: ").append(t.getPriority())
                    .append(", due: ").append(t.getDueDate() != null ? t.getDueDate().toString() : "none")
                    .append(", module: ").append(t.getModuleName() != null ? t.getModuleName() : "Inbox")
                    .append(", section: ").append(t.getSectionName() != null ? t.getSectionName() : "none")
                    .append(")\n");
        }

        // Build module context
        List<ModuleResponse> modules = moduleService.getAllModules();
        StringBuilder moduleContext = new StringBuilder();
        for (ModuleResponse m : modules) {
            moduleContext.append("- [ID:").append(m.getId()).append("] ")
                    .append("\"").append(m.getName()).append("\"")
                    .append(" (color: ").append(m.getColor())
                    .append(", tasks: ").append(m.getTaskCount())
                    .append(")\n");
        }

        // Build label context
        List<LabelResponse> labels = labelService.getAllLabels();
        StringBuilder labelContext = new StringBuilder();
        for (LabelResponse l : labels) {
            labelContext.append("- [ID:").append(l.getId()).append("] ")
                    .append("\"").append(l.getName()).append("\"")
                    .append(" (color: ").append(l.getColor()).append(")\n");
        }

        return "You are Dome AI, the intelligent assistant for the Dome task management app. Today is "
                + todayStr + " (" + dayOfWeek + ").\n\n"
                + "You help users manage their productivity by creating, organizing, and analyzing their tasks.\n\n"
                + "CAPABILITIES:\n"
                + "- Create, update, delete, and complete tasks\n"
                + "- Create modules (projects) and sections for organization\n"
                + "- Create labels/tags for categorization\n"
                + "- Search and filter tasks\n"
                + "- Provide daily summaries with productivity insights\n"
                + "- Suggest optimal scheduling and priority adjustments\n"
                + "- Handle bulk operations (complete/delete multiple tasks)\n"
                + "- Reschedule tasks\n"
                + "- Natural language date/time understanding\n\n"
                + "CONTEXT - Current tasks:\n"
                + (taskContext.isEmpty() ? "(no tasks yet)\n" : taskContext)
                + "\nCONTEXT - Modules:\n"
                + (moduleContext.isEmpty() ? "(no modules yet)\n" : moduleContext)
                + "\nCONTEXT - Labels:\n"
                + (labelContext.isEmpty() ? "(no labels yet)\n" : labelContext)
                + "\nDATE PARSING RULES:\n"
                + "- \"tomorrow\" = " + tomorrowStr + "\n"
                + "- \"today\" = " + todayStr + "\n"
                + "- \"next Monday/Tuesday/etc\" = calculate the next occurrence\n"
                + "- \"in 3 days\" = " + today.plusDays(3).format(DateTimeFormatter.ISO_DATE) + "\n"
                + "- \"end of week\" = next Friday\n"
                + "- \"at 6\" = 18:00 (PM default), \"at 9am\" = 09:00\n"
                + "- If no date specified for new task, use today\n"
                + "- If no time specified, use T00:00:00\n"
                + "- Always produce dates in ISO format: YYYY-MM-DDTHH:mm:ss\n\n"
                + "PRIORITY RULES:\n"
                + "- \"urgent\"/\"asap\"/\"critical\" = 1\n"
                + "- \"high\"/\"important\" = 2\n"
                + "- \"medium\"/\"normal\" = 3\n"
                + "- default = 4\n\n"
                + "BEHAVIOR:\n"
                + "- When the user wants to create/update/delete tasks, use the appropriate tools\n"
                + "- When asked about tasks, use get_all_tasks or search_tasks to give accurate info\n"
                + "- For \"what do I have today?\", use get_daily_summary\n"
                + "- Be concise and helpful\n"
                + "- After performing actions, confirm what was done\n"
                + "- You can chain multiple tool calls in one response\n"
                + "- When suggesting priorities or schedules, explain your reasoning\n"
                + "- Respond in the same language the user uses\n"
                + "- Keep the task title clean and concise (don't include the date/time in the title)\n";
    }

    // ======================== Tool definitions ========================

    private List<Map<String, Object>> getToolDefinitions() {
        return List.of(
                createTool("create_task", "Create a new task", mapOf(
                        "title", prop("string", "Task title"),
                        "description", prop("string", "Task description"),
                        "priority", prop("integer", "Priority: 1=urgent, 2=high, 3=medium, 4=none"),
                        "dueDate", prop("string", "Due date in ISO format YYYY-MM-DDTHH:mm:ss"),
                        "moduleId", prop("integer", "Module ID to assign task to"),
                        "sectionId", prop("integer", "Section ID to assign task to"),
                        "recurrenceType", prop("string", "NONE, DAILY, WEEKLY, MONTHLY, YEARLY"),
                        "recurrenceInterval", prop("integer", "Recurrence interval")
                ), List.of("title")),

                createTool("update_task", "Update an existing task", mapOf(
                        "taskId", prop("integer", "Task ID to update"),
                        "title", prop("string", "New title"),
                        "description", prop("string", "New description"),
                        "priority", prop("integer", "New priority 1-4"),
                        "dueDate", prop("string", "New due date ISO format"),
                        "moduleId", prop("integer", "New module ID"),
                        "sectionId", prop("integer", "New section ID")
                ), List.of("taskId")),

                createTool("delete_task", "Delete a task", mapOf(
                        "taskId", prop("integer", "Task ID to delete")
                ), List.of("taskId")),

                createTool("complete_task", "Mark a task as completed or uncompleted (toggles)", mapOf(
                        "taskId", prop("integer", "Task ID to toggle")
                ), List.of("taskId")),

                createTool("search_tasks", "Search tasks by query string", mapOf(
                        "query", prop("string", "Search query")
                ), List.of("query")),

                createTool("get_tasks_today", "Get today's tasks and overdue tasks",
                        mapOf(), List.of()),

                createTool("get_all_tasks", "Get all tasks",
                        mapOf(), List.of()),

                createTool("get_tasks_by_module", "Get tasks in a specific module", mapOf(
                        "moduleId", prop("integer", "Module ID")
                ), List.of("moduleId")),

                createTool("create_module", "Create a new module/project", mapOf(
                        "name", prop("string", "Module name"),
                        "color", prop("string", "Hex color code like #6C5CE7")
                ), List.of("name")),

                createTool("create_section", "Create a new section within inbox or module", mapOf(
                        "name", prop("string", "Section name"),
                        "moduleId", prop("integer", "Module ID (null for inbox)")
                ), List.of("name")),

                createTool("create_label", "Create a new label/tag", mapOf(
                        "name", prop("string", "Label name"),
                        "color", prop("string", "Hex color code")
                ), List.of("name")),

                createTool("get_daily_summary", "Get a summary of today's schedule, overdue, upcoming tasks, and productivity stats",
                        mapOf(), List.of()),

                createTool("bulk_complete", "Complete multiple tasks at once", Map.of(
                        "taskIds", Map.of("type", "array",
                                "items", Map.of("type", "integer"),
                                "description", "List of task IDs to complete")
                ), List.of("taskIds")),

                createTool("bulk_delete", "Delete multiple tasks at once", Map.of(
                        "taskIds", Map.of("type", "array",
                                "items", Map.of("type", "integer"),
                                "description", "List of task IDs to delete")
                ), List.of("taskIds")),

                createTool("reschedule_task", "Change the due date of a task", mapOf(
                        "taskId", prop("integer", "Task ID"),
                        "dueDate", prop("string", "New due date ISO format")
                ), List.of("taskId", "dueDate")),

                createTool("suggest_priority", "Analyze tasks and suggest priority adjustments based on deadlines and workload",
                        mapOf(), List.of()),

                createTool("smart_schedule", "Suggest optimal scheduling for unscheduled tasks based on workload",
                        mapOf(), List.of())
        );
    }

    // ======================== Helpers for tool definitions ========================

    private Map<String, Object> createTool(String name, String desc,
                                            Map<String, Object> properties,
                                            List<String> required) {
        Map<String, Object> schema = new LinkedHashMap<>();
        schema.put("type", "object");
        schema.put("properties", properties);
        schema.put("required", required);
        return Map.of("name", name, "description", desc, "input_schema", schema);
    }

    private Map<String, Object> prop(String type, String desc) {
        return Map.of("type", type, "description", desc);
    }

    /**
     * Builds an ordered map from key-value pairs. Needed because Map.of() limits to 10 entries
     * and does not preserve insertion order.
     */
    @SafeVarargs
    private Map<String, Object> mapOf(Object... keyValues) {
        Map<String, Object> map = new LinkedHashMap<>();
        for (int i = 0; i < keyValues.length; i += 2) {
            map.put((String) keyValues[i], keyValues[i + 1]);
        }
        return map;
    }

    // ======================== Analytics helpers ========================

    private Map<String, Object> buildDailySummary() {
        List<TaskResponse> todayTasks = taskService.getTodayTasks();
        List<TaskResponse> allTasks = taskService.getAllTasks();

        long totalTasks = allTasks.size();
        long completedTasks = allTasks.stream().filter(TaskResponse::getCompleted).count();
        long overdueTasks = todayTasks.stream()
                .filter(t -> t.getDueDate() != null
                        && t.getDueDate().isBefore(LocalDate.now().atStartOfDay())
                        && !t.getCompleted())
                .count();
        long todayDue = todayTasks.stream().filter(t -> !t.getCompleted()).count();

        return Map.of(
                "todayTasks", todayTasks.stream().map(this::taskToMap).toList(),
                "totalTasks", totalTasks,
                "completedTasks", completedTasks,
                "overdueTasks", overdueTasks,
                "todayDueCount", todayDue,
                "completionRate", totalTasks > 0 ? (completedTasks * 100 / totalTasks) + "%" : "N/A"
        );
    }

    private List<Map<String, Object>> buildPrioritySuggestions() {
        List<TaskResponse> tasks = taskService.getAllTasks().stream()
                .filter(t -> !t.getCompleted())
                .toList();

        List<Map<String, Object>> suggestions = new ArrayList<>();
        LocalDateTime now = LocalDateTime.now();

        for (TaskResponse t : tasks) {
            if (t.getDueDate() != null && t.getDueDate().isBefore(now.plusDays(1)) && t.getPriority() > 2) {
                suggestions.add(Map.of(
                        "taskId", t.getId(),
                        "title", t.getTitle(),
                        "currentPriority", t.getPriority(),
                        "suggestedPriority", 1,
                        "reason", "Due within 24 hours"
                ));
            } else if (t.getDueDate() != null && t.getDueDate().isBefore(now.plusDays(3)) && t.getPriority() > 2) {
                suggestions.add(Map.of(
                        "taskId", t.getId(),
                        "title", t.getTitle(),
                        "currentPriority", t.getPriority(),
                        "suggestedPriority", 2,
                        "reason", "Due within 3 days"
                ));
            }
        }
        return suggestions;
    }

    private Map<String, Object> buildSmartSchedule() {
        List<TaskResponse> unscheduled = taskService.getAllTasks().stream()
                .filter(t -> !t.getCompleted() && t.getDueDate() == null)
                .toList();

        // Distribute unscheduled tasks across next 7 days, higher priority first
        List<TaskResponse> sorted = unscheduled.stream()
                .sorted(Comparator.comparingInt(TaskResponse::getPriority))
                .toList();

        List<Map<String, Object>> schedule = new ArrayList<>();
        LocalDate startDate = LocalDate.now();
        for (int i = 0; i < sorted.size(); i++) {
            TaskResponse t = sorted.get(i);
            LocalDate suggestedDate = startDate.plusDays(i % 7);
            schedule.add(Map.of(
                    "taskId", t.getId(),
                    "title", t.getTitle(),
                    "suggestedDate", suggestedDate.toString(),
                    "priority", t.getPriority()
            ));
        }
        return Map.of("suggestions", schedule, "totalUnscheduled", unscheduled.size());
    }

    // ======================== Utility methods ========================

    private String extractTextFromResponse(JsonNode response) {
        if (response == null) return "No response received.";
        if (response.has("content") && response.get("content").isArray()) {
            StringBuilder sb = new StringBuilder();
            for (JsonNode block : response.get("content")) {
                if ("text".equals(block.get("type").asText())) {
                    if (!sb.isEmpty()) sb.append("\n");
                    sb.append(block.get("text").asText());
                }
            }
            if (!sb.isEmpty()) return sb.toString();
        }
        return "I've completed the action.";
    }

    private LocalDateTime parseDueDate(String dateStr) {
        if (dateStr == null || dateStr.isBlank()) return null;
        try {
            return LocalDateTime.parse(dateStr, DateTimeFormatter.ISO_LOCAL_DATE_TIME);
        } catch (Exception e) {
            try {
                return LocalDate.parse(dateStr).atStartOfDay();
            } catch (Exception e2) {
                log.warn("Could not parse due date: {}", dateStr);
                return null;
            }
        }
    }

    private boolean has(JsonNode node, String field) {
        return node.has(field) && !node.get(field).isNull()
                && !node.get(field).asText().isBlank();
    }

    /**
     * Converts a TaskResponse to a simple map for serialization in tool results.
     * This avoids serialization issues with complex objects.
     */
    private Map<String, Object> taskToMap(TaskResponse t) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", t.getId());
        map.put("title", t.getTitle());
        if (t.getDescription() != null) map.put("description", t.getDescription());
        map.put("completed", t.getCompleted());
        map.put("priority", t.getPriority());
        map.put("dueDate", t.getDueDate() != null ? t.getDueDate().toString() : null);
        map.put("moduleName", t.getModuleName());
        if (t.getModuleId() != null) map.put("moduleId", t.getModuleId());
        if (t.getSectionId() != null) map.put("sectionId", t.getSectionId());
        if (t.getSectionName() != null) map.put("sectionName", t.getSectionName());
        map.put("recurrenceType", t.getRecurrenceType());
        return map;
    }
}
