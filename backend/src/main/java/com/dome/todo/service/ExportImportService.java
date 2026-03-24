package com.dome.todo.service;

import com.dome.todo.entity.Task;
import com.dome.todo.exception.BadRequestException;
import com.dome.todo.repository.TaskRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.StringWriter;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class ExportImportService {

    private final TaskRepository taskRepository;
    private final ActivityLogService activityLogService;

    private static final DateTimeFormatter DATE_FORMAT = DateTimeFormatter.ISO_LOCAL_DATE_TIME;
    private static final String CSV_HEADER = "id,title,description,completed,priority,dueDate,recurrenceType,recurrenceInterval,createdAt";

    @Transactional(readOnly = true)
    public String exportTasksToCsv() {
        List<Task> tasks = taskRepository.findAllByOrderByPositionAsc();
        StringWriter writer = new StringWriter();

        writer.append(CSV_HEADER).append("\n");

        for (Task task : tasks) {
            writer.append(String.valueOf(task.getId())).append(",");
            writer.append(escapeCsv(task.getTitle())).append(",");
            writer.append(escapeCsv(task.getDescription() != null ? task.getDescription() : "")).append(",");
            writer.append(String.valueOf(task.getCompleted())).append(",");
            writer.append(String.valueOf(task.getPriority())).append(",");
            writer.append(task.getDueDate() != null ? task.getDueDate().format(DATE_FORMAT) : "").append(",");
            writer.append(task.getRecurrenceType() != null ? task.getRecurrenceType().name() : "NONE").append(",");
            writer.append(String.valueOf(task.getRecurrenceInterval() != null ? task.getRecurrenceInterval() : 1)).append(",");
            writer.append(task.getCreatedAt() != null ? task.getCreatedAt().format(DATE_FORMAT) : "");
            writer.append("\n");
        }

        activityLogService.log("EXPORTED", "TASK", 0L, "All Tasks", "Exported " + tasks.size() + " tasks to CSV");
        return writer.toString();
    }

    public int importTasksFromCsv(MultipartFile file) {
        if (file.isEmpty()) {
            throw new BadRequestException("CSV file is empty");
        }

        List<Task> tasks = new ArrayList<>();

        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(file.getInputStream(), StandardCharsets.UTF_8))) {

            String headerLine = reader.readLine();
            if (headerLine == null) {
                throw new BadRequestException("CSV file has no header row");
            }

            int maxPosition = taskRepository.findMaxPositionByModuleIsNull();
            int positionCounter = maxPosition + 1;

            String line;
            int lineNumber = 1;
            while ((line = reader.readLine()) != null) {
                lineNumber++;
                if (line.trim().isEmpty()) continue;

                String[] fields = parseCsvLine(line);
                if (fields.length < 2) {
                    throw new BadRequestException("Invalid CSV at line " + lineNumber + ": not enough fields");
                }

                Task task = Task.builder()
                        .title(fields[1].trim())
                        .description(fields.length > 2 ? fields[2].trim() : null)
                        .completed(fields.length > 3 && Boolean.parseBoolean(fields[3].trim()))
                        .priority(fields.length > 4 && !fields[4].trim().isEmpty()
                                ? Integer.parseInt(fields[4].trim()) : 4)
                        .dueDate(fields.length > 5 && !fields[5].trim().isEmpty()
                                ? LocalDateTime.parse(fields[5].trim(), DATE_FORMAT) : null)
                        .position(positionCounter++)
                        .build();

                tasks.add(task);
            }

        } catch (BadRequestException e) {
            throw e;
        } catch (Exception e) {
            throw new BadRequestException("Failed to parse CSV file: " + e.getMessage());
        }

        taskRepository.saveAll(tasks);
        activityLogService.log("IMPORTED", "TASK", 0L, "CSV Import", "Imported " + tasks.size() + " tasks from CSV");
        return tasks.size();
    }

    private String escapeCsv(String value) {
        if (value == null) return "";
        if (value.contains(",") || value.contains("\"") || value.contains("\n")) {
            return "\"" + value.replace("\"", "\"\"") + "\"";
        }
        return value;
    }

    private String[] parseCsvLine(String line) {
        List<String> fields = new ArrayList<>();
        StringBuilder current = new StringBuilder();
        boolean inQuotes = false;

        for (int i = 0; i < line.length(); i++) {
            char c = line.charAt(i);
            if (inQuotes) {
                if (c == '"') {
                    if (i + 1 < line.length() && line.charAt(i + 1) == '"') {
                        current.append('"');
                        i++;
                    } else {
                        inQuotes = false;
                    }
                } else {
                    current.append(c);
                }
            } else {
                if (c == '"') {
                    inQuotes = true;
                } else if (c == ',') {
                    fields.add(current.toString());
                    current = new StringBuilder();
                } else {
                    current.append(c);
                }
            }
        }
        fields.add(current.toString());

        return fields.toArray(new String[0]);
    }
}
