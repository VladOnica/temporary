import {
  Component,
  inject,
  OnInit,
  signal,
  computed,
  ViewChild,
  ElementRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { TaskService } from '../../services/task.service';
import { Task } from '../../models/task.model';

interface GanttDay {
  date: Date;
  label: string;
  isToday: boolean;
  isWeekend: boolean;
}

interface GanttMonth {
  label: string;
  width: number;
}

interface TaskRow {
  task: Task;
  startOffset: number | null;
  barWidth: number;
}

@Component({
  selector: 'app-gantt',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './gantt.component.html',
  styleUrl: './gantt.component.scss',
})
export class GanttComponent implements OnInit {
  @ViewChild('ganttContainer') ganttContainer!: ElementRef<HTMLDivElement>;

  private readonly taskService = inject(TaskService);

  tasks = signal<Task[]>([]);
  loading = signal(true);
  scale = signal<'day' | 'week'>('day');

  cellWidth = computed(() => (this.scale() === 'day' ? 36 : 16));

  private startDate = signal<Date>(new Date());
  private endDate = signal<Date>(new Date());

  days = computed(() => {
    const result: GanttDay[] = [];
    const start = this.startDate();
    const end = this.endDate();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const current = new Date(start);
    while (current <= end) {
      const d = new Date(current);
      const dayOfWeek = d.getDay();
      result.push({
        date: d,
        label: d.getDate().toString(),
        isToday:
          d.getFullYear() === today.getFullYear() &&
          d.getMonth() === today.getMonth() &&
          d.getDate() === today.getDate(),
        isWeekend: dayOfWeek === 0 || dayOfWeek === 6,
      });
      current.setDate(current.getDate() + 1);
    }
    return result;
  });

  months = computed(() => {
    const daysList = this.days();
    const cw = this.cellWidth();
    const result: GanttMonth[] = [];
    let currentMonth = -1;
    let currentYear = -1;

    for (const day of daysList) {
      const m = day.date.getMonth();
      const y = day.date.getFullYear();
      if (m !== currentMonth || y !== currentYear) {
        result.push({
          label: day.date.toLocaleString('default', {
            month: 'short',
            year: 'numeric',
          }),
          width: cw,
        });
        currentMonth = m;
        currentYear = y;
      } else {
        result[result.length - 1].width += cw;
      }
    }
    return result;
  });

  todayOffset = computed(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const start = this.startDate();
    const diffDays = Math.floor(
      (today.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)
    );
    return diffDays * this.cellWidth() + this.cellWidth() / 2;
  });

  taskRows = computed(() => {
    const rows: TaskRow[] = [];
    const start = this.startDate();
    const cw = this.cellWidth();
    const totalDays = this.days().length;

    // Sort tasks: by moduleName, then by priority, then by dueDate
    const sorted = [...this.tasks()].sort((a, b) => {
      const ma = a.moduleName || 'Colector';
      const mb = b.moduleName || 'Colector';
      if (ma !== mb) return ma.localeCompare(mb);
      if (a.priority !== b.priority) return a.priority - b.priority;
      if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
      if (a.dueDate) return -1;
      if (b.dueDate) return 1;
      return 0;
    });

    for (const task of sorted) {
      if (!task.dueDate) {
        rows.push({ task, startOffset: null, barWidth: 0 });
        continue;
      }

      const dueDate = new Date(task.dueDate);
      dueDate.setHours(0, 0, 0, 0);

      // Estimate task start as 1 day before due (or created date if available)
      let taskStart: Date;
      if (task.createdAt) {
        const created = new Date(task.createdAt);
        created.setHours(0, 0, 0, 0);
        // Use created date as start if it's before due date
        if (created < dueDate) {
          taskStart = created;
        } else {
          taskStart = new Date(dueDate);
          taskStart.setDate(taskStart.getDate() - 1);
        }
      } else {
        taskStart = new Date(dueDate);
        taskStart.setDate(taskStart.getDate() - 1);
      }

      const startDiff = Math.floor(
        (taskStart.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)
      );
      const endDiff = Math.floor(
        (dueDate.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)
      );

      const barStartDay = Math.max(0, startDiff);
      const barEndDay = Math.min(totalDays - 1, endDiff);
      const barDays = Math.max(1, barEndDay - barStartDay + 1);

      rows.push({
        task,
        startOffset: barStartDay * cw,
        barWidth: barDays * cw,
      });
    }

    return rows;
  });

  ngOnInit(): void {
    this.loadTasks();
  }

  loadTasks(): void {
    this.loading.set(true);
    this.taskService.getAll().subscribe({
      next: (tasks) => {
        this.tasks.set(tasks);
        this.calculateDateRange(tasks);
        this.loading.set(false);
      },
      error: () => {
        this.tasks.set([]);
        this.loading.set(false);
      },
    });
  }

  private calculateDateRange(tasks: Task[]): void {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let earliest = new Date(today);
    earliest.setMonth(earliest.getMonth() - 1);
    let latest = new Date(today);
    latest.setMonth(latest.getMonth() + 2);

    for (const task of tasks) {
      if (task.dueDate) {
        const d = new Date(task.dueDate);
        d.setHours(0, 0, 0, 0);
        if (d < earliest) earliest = new Date(d);
        if (d > latest) latest = new Date(d);
      }
      if (task.createdAt) {
        const c = new Date(task.createdAt);
        c.setHours(0, 0, 0, 0);
        if (c < earliest) earliest = new Date(c);
      }
    }

    // Add some padding
    earliest.setDate(earliest.getDate() - 3);
    latest.setDate(latest.getDate() + 7);

    this.startDate.set(earliest);
    this.endDate.set(latest);
  }

  setScale(s: 'day' | 'week'): void {
    this.scale.set(s);
  }

  scrollToToday(): void {
    if (!this.ganttContainer) return;
    const container = this.ganttContainer.nativeElement;
    const offset = this.todayOffset();
    const sidebarWidth = 220;
    container.scrollLeft = offset - sidebarWidth - container.clientWidth / 2 + sidebarWidth;
  }

  getPriorityClass(priority: number): string {
    switch (priority) {
      case 1: return 'priority-urgent';
      case 2: return 'priority-high';
      case 3: return 'priority-medium';
      default: return 'priority-none';
    }
  }
}
