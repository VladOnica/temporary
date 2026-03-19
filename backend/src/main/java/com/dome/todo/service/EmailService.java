package com.dome.todo.service;

import com.dome.todo.dto.TaskRequest;
import com.dome.todo.dto.TaskResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
@Slf4j
public class EmailService {

    @Autowired(required = false)
    private JavaMailSender mailSender;

    @Value("${spring.mail.username:}")
    private String fromEmail;

    private final TaskService taskService;

    public EmailService(TaskService taskService) {
        this.taskService = taskService;
    }

    public boolean isConfigured() {
        return mailSender != null && fromEmail != null && !fromEmail.isBlank();
    }

    public void sendTaskReminder(String toEmail, Long taskId) {
        TaskResponse task = taskService.getTaskById(taskId);
        if (!isConfigured()) {
            log.warn("Email not configured, skipping reminder for task: {}", task.getTitle());
            return;
        }

        SimpleMailMessage msg = new SimpleMailMessage();
        msg.setFrom(fromEmail);
        msg.setTo(toEmail);
        msg.setSubject("Dome Reminder: " + task.getTitle());
        msg.setText(buildReminderBody(task));

        try {
            mailSender.send(msg);
            log.info("Reminder email sent for task '{}' to {}", task.getTitle(), toEmail);
        } catch (Exception e) {
            log.error("Failed to send reminder email to {}: {}", toEmail, e.getMessage());
            throw new RuntimeException("Failed to send reminder email: " + e.getMessage());
        }
    }

    public void sendDailySummary(String toEmail) {
        List<TaskResponse> todayTasks = taskService.getTodayTasks();
        List<TaskResponse> overdueTasks = todayTasks.stream()
                .filter(t -> t.getDueDate() != null && t.getDueDate().toLocalDate().isBefore(LocalDate.now()))
                .toList();
        List<TaskResponse> dueTodayTasks = todayTasks.stream()
                .filter(t -> t.getDueDate() != null && t.getDueDate().toLocalDate().isEqual(LocalDate.now()))
                .toList();

        if (!isConfigured()) {
            log.warn("Email not configured, skipping daily summary");
            return;
        }

        SimpleMailMessage msg = new SimpleMailMessage();
        msg.setFrom(fromEmail);
        msg.setTo(toEmail);
        msg.setSubject("Dome Daily Summary - " + LocalDate.now().format(DateTimeFormatter.ofPattern("MMM dd, yyyy")));
        msg.setText(buildSummaryBody(dueTodayTasks, overdueTasks));

        try {
            mailSender.send(msg);
            log.info("Daily summary email sent to {}", toEmail);
        } catch (Exception e) {
            log.error("Failed to send daily summary to {}: {}", toEmail, e.getMessage());
            throw new RuntimeException("Failed to send daily summary: " + e.getMessage());
        }
    }

    public TaskResponse createTaskFromEmail(String subject, String body) {
        TaskRequest request = new TaskRequest();
        request.setTitle(subject != null ? subject : "Email task");
        request.setDescription(body);
        request.setPriority(4);
        return taskService.createTask(request);
    }

    private String buildReminderBody(TaskResponse task) {
        StringBuilder sb = new StringBuilder();
        sb.append("Task Reminder from Dome\n");
        sb.append("========================\n\n");
        sb.append("Title: ").append(task.getTitle()).append("\n");

        if (task.getDescription() != null && !task.getDescription().isBlank()) {
            sb.append("Description: ").append(task.getDescription()).append("\n");
        }

        if (task.getDueDate() != null) {
            sb.append("Due: ").append(task.getDueDate().format(DateTimeFormatter.ofPattern("MMM dd, yyyy HH:mm"))).append("\n");
        }

        String priority = switch (task.getPriority()) {
            case 1 -> "Urgent";
            case 2 -> "High";
            case 3 -> "Medium";
            default -> "None";
        };
        sb.append("Priority: ").append(priority).append("\n");

        if (task.getModuleName() != null) {
            sb.append("Module: ").append(task.getModuleName()).append("\n");
        }

        sb.append("\n--\nSent from Dome Task Manager");
        return sb.toString();
    }

    private String buildSummaryBody(List<TaskResponse> todayTasks, List<TaskResponse> overdueTasks) {
        StringBuilder sb = new StringBuilder();
        sb.append("Dome Daily Summary\n");
        sb.append("==================\n");
        sb.append("Date: ").append(LocalDate.now().format(DateTimeFormatter.ofPattern("EEEE, MMM dd, yyyy"))).append("\n\n");

        if (!overdueTasks.isEmpty()) {
            sb.append("OVERDUE TASKS (").append(overdueTasks.size()).append(")\n");
            sb.append("-------------------\n");
            for (TaskResponse task : overdueTasks) {
                sb.append("  - ").append(task.getTitle());
                if (task.getDueDate() != null) {
                    sb.append(" (due: ").append(task.getDueDate().format(DateTimeFormatter.ofPattern("MMM dd"))).append(")");
                }
                sb.append("\n");
            }
            sb.append("\n");
        }

        if (!todayTasks.isEmpty()) {
            sb.append("DUE TODAY (").append(todayTasks.size()).append(")\n");
            sb.append("-------------------\n");
            for (TaskResponse task : todayTasks) {
                sb.append("  - ").append(task.getTitle());
                if (task.getDueDate() != null && task.getDueDate().getHour() > 0) {
                    sb.append(" at ").append(task.getDueDate().format(DateTimeFormatter.ofPattern("HH:mm")));
                }
                sb.append("\n");
            }
            sb.append("\n");
        }

        if (todayTasks.isEmpty() && overdueTasks.isEmpty()) {
            sb.append("No tasks due today and no overdue tasks. You're all caught up!\n\n");
        }

        sb.append("--\nSent from Dome Task Manager");
        return sb.toString();
    }
}
