export interface Dashboard {
  totalTasks: number;
  completedTasks: number;
  activeTasks: number;
  overdueTasks: number;
  completionRate: number;
  todayTasks: number;
  upcomingTasks: number;
  tasksByPriority: { urgent: number; high: number; medium: number; none: number };
  tasksByModule: ModuleStats[];
  completionHistory: DayStats[];
  currentStreak: number;
  bestStreak: number;
}

export interface ModuleStats {
  name: string;
  color: string;
  total: number;
  completed: number;
}

export interface DayStats {
  date: string;
  created: number;
  completed: number;
}
