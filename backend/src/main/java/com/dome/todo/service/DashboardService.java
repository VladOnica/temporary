package com.dome.todo.service;

import com.dome.todo.dto.DashboardResponse;
import com.dome.todo.entity.Module;
import com.dome.todo.entity.Task;
import com.dome.todo.repository.ModuleRepository;
import com.dome.todo.repository.TaskRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DashboardService {

    private final TaskRepository taskRepository;
    private final ModuleRepository moduleRepository;

    public DashboardResponse getDashboard() {
        List<Task> allTasks = taskRepository.findAll();
        LocalDateTime now = LocalDateTime.now();
        LocalDate today = LocalDate.now();

        // Basic counts
        int totalTasks = allTasks.size();
        int completedTasks = (int) allTasks.stream().filter(Task::getCompleted).count();
        int activeTasks = totalTasks - completedTasks;

        // Overdue: not completed and due date is before now
        int overdueTasks = (int) allTasks.stream()
                .filter(t -> !t.getCompleted() && t.getDueDate() != null && t.getDueDate().isBefore(now))
                .count();

        // Completion rate
        double completionRate = totalTasks > 0 ? (double) completedTasks / totalTasks * 100 : 0;

        // Today tasks: due today (not overdue, just today)
        int todayTasks = (int) allTasks.stream()
                .filter(t -> t.getDueDate() != null && t.getDueDate().toLocalDate().equals(today))
                .count();

        // Upcoming: due in the next 7 days (excluding today)
        LocalDate weekFromNow = today.plusDays(7);
        int upcomingTasks = (int) allTasks.stream()
                .filter(t -> t.getDueDate() != null)
                .filter(t -> {
                    LocalDate d = t.getDueDate().toLocalDate();
                    return d.isAfter(today) && !d.isAfter(weekFromNow);
                })
                .count();

        // Tasks by priority
        Map<String, Integer> tasksByPriority = new LinkedHashMap<>();
        Map<Integer, String> priorityNames = Map.of(1, "urgent", 2, "high", 3, "medium", 4, "none");
        for (var entry : priorityNames.entrySet()) {
            int count = (int) allTasks.stream()
                    .filter(t -> !t.getCompleted())
                    .filter(t -> Objects.equals(t.getPriority(), entry.getKey()))
                    .count();
            tasksByPriority.put(entry.getValue(), count);
        }

        // Tasks by module
        List<Module> modules = moduleRepository.findAll();
        List<DashboardResponse.ModuleStats> tasksByModule = new ArrayList<>();

        // Add "Inbox" (tasks without a module)
        long inboxTotal = allTasks.stream().filter(t -> t.getModule() == null).count();
        long inboxCompleted = allTasks.stream().filter(t -> t.getModule() == null && t.getCompleted()).count();
        if (inboxTotal > 0) {
            tasksByModule.add(DashboardResponse.ModuleStats.builder()
                    .name("Inbox")
                    .color("#6b7280")
                    .total((int) inboxTotal)
                    .completed((int) inboxCompleted)
                    .build());
        }

        for (Module module : modules) {
            long total = allTasks.stream().filter(t -> t.getModule() != null && t.getModule().getId().equals(module.getId())).count();
            long completed = allTasks.stream().filter(t -> t.getModule() != null && t.getModule().getId().equals(module.getId()) && t.getCompleted()).count();
            if (total > 0) {
                tasksByModule.add(DashboardResponse.ModuleStats.builder()
                        .name(module.getName())
                        .color(module.getColor() != null ? module.getColor() : "#6b7280")
                        .total((int) total)
                        .completed((int) completed)
                        .build());
            }
        }

        // Completion history (last 30 days)
        LocalDateTime since = today.minusDays(30).atStartOfDay();
        List<Object[]> createdByDay = taskRepository.countCreatedByDay(since);
        List<Object[]> completedByDay = taskRepository.countCompletedByDay(since);

        Map<LocalDate, Integer> createdMap = new HashMap<>();
        for (Object[] row : createdByDay) {
            LocalDate date = ((java.sql.Date) row[0]).toLocalDate();
            int count = ((Number) row[1]).intValue();
            createdMap.put(date, count);
        }

        Map<LocalDate, Integer> completedMap = new HashMap<>();
        for (Object[] row : completedByDay) {
            LocalDate date = ((java.sql.Date) row[0]).toLocalDate();
            int count = ((Number) row[1]).intValue();
            completedMap.put(date, count);
        }

        List<DashboardResponse.DayStats> completionHistory = new ArrayList<>();
        for (int i = 29; i >= 0; i--) {
            LocalDate date = today.minusDays(i);
            completionHistory.add(DashboardResponse.DayStats.builder()
                    .date(date)
                    .created(createdMap.getOrDefault(date, 0))
                    .completed(completedMap.getOrDefault(date, 0))
                    .build());
        }

        // Streak calculation
        int currentStreak = 0;
        int bestStreak = 0;
        int tempStreak = 0;

        // Check from today going backwards
        for (int i = 0; i < 365; i++) {
            LocalDate date = today.minusDays(i);
            int dayCompleted = completedMap.getOrDefault(date, 0);
            if (dayCompleted > 0) {
                tempStreak++;
                if (i < 30 || tempStreak == i + 1) {
                    // still counting current streak
                }
            } else {
                if (tempStreak > bestStreak) {
                    bestStreak = tempStreak;
                }
                if (currentStreak == 0 && i > 0) {
                    // current streak is tempStreak if we haven't broken it yet
                }
                tempStreak = 0;
            }
        }
        if (tempStreak > bestStreak) {
            bestStreak = tempStreak;
        }

        // More precise current streak calculation
        currentStreak = 0;
        for (int i = 0; i < 365; i++) {
            LocalDate date = today.minusDays(i);
            int dayCompleted = completedMap.getOrDefault(date, 0);
            if (dayCompleted > 0) {
                currentStreak++;
            } else {
                // If today has 0, still allow (streak might just be starting)
                if (i == 0) continue;
                break;
            }
        }

        // Best streak from the 30-day window (use full completedMap)
        // Recalculate best from scratch with a proper algorithm
        bestStreak = 0;
        tempStreak = 0;
        for (int i = 364; i >= 0; i--) {
            LocalDate date = today.minusDays(i);
            if (completedMap.getOrDefault(date, 0) > 0) {
                tempStreak++;
                if (tempStreak > bestStreak) {
                    bestStreak = tempStreak;
                }
            } else {
                tempStreak = 0;
            }
        }

        return DashboardResponse.builder()
                .totalTasks(totalTasks)
                .completedTasks(completedTasks)
                .activeTasks(activeTasks)
                .overdueTasks(overdueTasks)
                .completionRate(Math.round(completionRate * 10.0) / 10.0)
                .todayTasks(todayTasks)
                .upcomingTasks(upcomingTasks)
                .tasksByPriority(tasksByPriority)
                .tasksByModule(tasksByModule)
                .completionHistory(completionHistory)
                .currentStreak(currentStreak)
                .bestStreak(bestStreak)
                .build();
    }
}
