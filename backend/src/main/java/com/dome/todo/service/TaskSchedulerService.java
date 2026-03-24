package com.dome.todo.service;

import com.dome.todo.entity.RecurrenceType;
import com.dome.todo.entity.Task;
import com.dome.todo.repository.TaskRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class TaskSchedulerService {

    private final TaskRepository taskRepository;
    private final NotificationService notificationService;

    /**
     * Runs every day at 8:00 AM - checks for overdue tasks and tasks due today,
     * creates notifications for them.
     */
    @Scheduled(cron = "0 0 8 * * *")
    @Transactional
    public void checkDueDatesAndNotify() {
        log.info("Running daily due date check...");

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime endOfToday = LocalDate.now().atTime(LocalTime.MAX);

        // Find tasks due today
        List<Task> tasksDueToday = taskRepository.findByDueDateBetween(
                LocalDate.now().atStartOfDay(), endOfToday);

        for (Task task : tasksDueToday) {
            if (!task.getCompleted()) {
                notificationService.createNotification(
                        "Task Due Today",
                        "\"" + task.getTitle() + "\" is due today",
                        "WARNING",
                        "TASK",
                        task.getId()
                );
            }
        }

        // Find overdue tasks
        List<Task> overdueTasks = taskRepository.findAllActiveTasks().stream()
                .filter(t -> t.getDueDate() != null && t.getDueDate().isBefore(now))
                .toList();

        for (Task task : overdueTasks) {
            notificationService.createNotification(
                    "Task Overdue",
                    "\"" + task.getTitle() + "\" is overdue",
                    "DANGER",
                    "TASK",
                    task.getId()
            );
        }

        log.info("Due date check complete: {} due today, {} overdue",
                tasksDueToday.size(), overdueTasks.size());
    }

    /**
     * Runs every hour - checks for recurring tasks that are completed and
     * whose next occurrence should be created automatically.
     */
    @Scheduled(cron = "0 0 * * * *")
    @Transactional
    public void processRecurringTasks() {
        log.info("Processing recurring tasks...");

        List<Task> completedRecurring = taskRepository.findAll().stream()
                .filter(t -> t.getCompleted()
                        && t.getRecurrenceType() != null
                        && t.getRecurrenceType() != RecurrenceType.NONE)
                .toList();

        int created = 0;
        for (Task task : completedRecurring) {
            LocalDateTime nextDueDate = calculateNextDueDate(
                    task.getDueDate() != null ? task.getDueDate() : task.getUpdatedAt(),
                    task.getRecurrenceType(),
                    task.getRecurrenceInterval()
            );

            // Only create if the next due date is in the future and no duplicate exists
            if (nextDueDate.isAfter(LocalDateTime.now())) {
                boolean alreadyExists = taskRepository.searchTasks(task.getTitle()).stream()
                        .anyMatch(t -> !t.getCompleted()
                                && t.getDueDate() != null
                                && t.getDueDate().equals(nextDueDate));

                if (!alreadyExists) {
                    int position;
                    if (task.getSection() != null) {
                        position = taskRepository.findMaxPositionBySectionId(task.getSection().getId()) + 1;
                    } else if (task.getModule() != null) {
                        position = taskRepository.findMaxPositionByModuleId(task.getModule().getId()) + 1;
                    } else {
                        position = taskRepository.findMaxPositionByModuleIsNull() + 1;
                    }

                    Task nextTask = Task.builder()
                            .title(task.getTitle())
                            .description(task.getDescription())
                            .completed(false)
                            .priority(task.getPriority())
                            .dueDate(nextDueDate)
                            .position(position)
                            .recurrenceType(task.getRecurrenceType())
                            .recurrenceInterval(task.getRecurrenceInterval())
                            .build();

                    nextTask.setModule(task.getModule());
                    nextTask.setSection(task.getSection());

                    if (task.getLabels() != null && !task.getLabels().isEmpty()) {
                        nextTask.setLabels(new ArrayList<>(task.getLabels()));
                    }

                    taskRepository.save(nextTask);
                    created++;

                    notificationService.createNotification(
                            "Recurring Task Created",
                            "Next occurrence of \"" + task.getTitle() + "\" created, due " + nextDueDate.toLocalDate(),
                            "INFO",
                            "TASK",
                            nextTask.getId()
                    );
                }
            }
        }

        log.info("Recurring task processing complete: {} new tasks created", created);
    }

    private LocalDateTime calculateNextDueDate(LocalDateTime baseDate, RecurrenceType type, int interval) {
        return switch (type) {
            case DAILY -> baseDate.plusDays(interval);
            case WEEKLY -> baseDate.plusWeeks(interval);
            case MONTHLY -> baseDate.plusMonths(interval);
            case YEARLY -> baseDate.plusYears(interval);
            default -> baseDate;
        };
    }
}
