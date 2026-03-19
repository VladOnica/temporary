package com.dome.todo.dto;

import lombok.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DashboardResponse {

    private int totalTasks;
    private int completedTasks;
    private int activeTasks;
    private int overdueTasks;
    private double completionRate;
    private int todayTasks;
    private int upcomingTasks;
    private Map<String, Integer> tasksByPriority;
    private List<ModuleStats> tasksByModule;
    private List<DayStats> completionHistory;
    private int currentStreak;
    private int bestStreak;

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ModuleStats {
        private String name;
        private String color;
        private int total;
        private int completed;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class DayStats {
        private LocalDate date;
        private int created;
        private int completed;
    }
}
