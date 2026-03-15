import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TaskService } from '../../services/task.service';
import { Task } from '../../models/task.model';
import { TaskFormComponent } from '../task/task-form/task-form.component';

type CalendarView = 'month' | 'week' | 'day';

interface CalendarDay {
  date: Date;
  isCurrentMonth: boolean;
  isToday: boolean;
  isSelected: boolean;
  tasks: Task[];
}

@Component({
  selector: 'app-calendar',
  standalone: true,
  imports: [CommonModule, TaskFormComponent],
  templateUrl: './calendar.component.html',
  styleUrl: './calendar.component.scss',
})
export class CalendarComponent implements OnInit {
  private readonly taskService = inject(TaskService);

  currentDate = signal(new Date());
  selectedDate = signal<Date | null>(null);
  currentView = signal<CalendarView>('month');
  tasks = signal<Task[]>([]);

  showTaskForm = signal(false);
  editingTask = signal<Task | null>(null);
  showDayDetail = signal(false);

  readonly weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  readonly weekDaysFull = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  calendarDays = computed<CalendarDay[]>(() => {
    const date = this.currentDate();
    const tasks = this.tasks();
    const selected = this.selectedDate();

    if (this.currentView() === 'month') {
      return this.getMonthDays(date, tasks, selected);
    } else if (this.currentView() === 'week') {
      return this.getWeekDays(date, tasks, selected);
    } else {
      return this.getDayView(date, tasks, selected);
    }
  });

  headerTitle = computed(() => {
    const date = this.currentDate();
    const view = this.currentView();
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December',
    ];

    if (view === 'month') {
      return `${months[date.getMonth()]} ${date.getFullYear()}`;
    } else if (view === 'week') {
      const weekStart = this.getWeekStart(date);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 6);
      if (weekStart.getMonth() === weekEnd.getMonth()) {
        return `${months[weekStart.getMonth()]} ${weekStart.getDate()} - ${weekEnd.getDate()}, ${weekStart.getFullYear()}`;
      }
      return `${months[weekStart.getMonth()].slice(0, 3)} ${weekStart.getDate()} - ${months[weekEnd.getMonth()].slice(0, 3)} ${weekEnd.getDate()}, ${weekEnd.getFullYear()}`;
    } else {
      return `${months[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
    }
  });

  selectedDayTasks = computed(() => {
    const selected = this.selectedDate();
    if (!selected) return [];
    return this.tasks()
      .filter((t) => {
        if (!t.dueDate) return false;
        return this.isSameDay(new Date(t.dueDate), selected);
      })
      .sort((a, b) => {
        const aHasTime = this.hasTime(a);
        const bHasTime = this.hasTime(b);
        if (aHasTime && !bHasTime) return -1;
        if (!aHasTime && bHasTime) return 1;
        if (aHasTime && bHasTime) {
          return new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime();
        }
        return a.priority - b.priority;
      });
  });

  ngOnInit(): void {
    this.loadTasks();
  }

  loadTasks(): void {
    const { start, end } = this.getDateRange();
    this.taskService.getByDateRange(start, end).subscribe({
      next: (tasks) => this.tasks.set(tasks),
      error: () => this.tasks.set([]),
    });
  }

  private getDateRange(): { start: string; end: string } {
    const date = this.currentDate();
    const view = this.currentView();

    if (view === 'month') {
      const firstDay = new Date(date.getFullYear(), date.getMonth(), 1);
      const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0);
      // Include days from prev/next month visible in the grid
      const start = new Date(firstDay);
      start.setDate(start.getDate() - firstDay.getDay());
      const end = new Date(lastDay);
      end.setDate(end.getDate() + (6 - lastDay.getDay()));
      return { start: this.formatDate(start), end: this.formatDate(end) };
    } else if (view === 'week') {
      const weekStart = this.getWeekStart(date);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 6);
      return { start: this.formatDate(weekStart), end: this.formatDate(weekEnd) };
    } else {
      return { start: this.formatDate(date), end: this.formatDate(date) };
    }
  }

  navigate(direction: number): void {
    const date = new Date(this.currentDate());
    const view = this.currentView();

    if (view === 'month') {
      date.setMonth(date.getMonth() + direction);
    } else if (view === 'week') {
      date.setDate(date.getDate() + direction * 7);
    } else {
      date.setDate(date.getDate() + direction);
    }

    this.currentDate.set(date);
    this.loadTasks();
  }

  goToToday(): void {
    this.currentDate.set(new Date());
    this.selectedDate.set(new Date());
    this.loadTasks();
  }

  setView(view: CalendarView): void {
    this.currentView.set(view);
    this.showDayDetail.set(false);
    this.loadTasks();
  }

  selectDay(day: CalendarDay): void {
    this.selectedDate.set(day.date);

    if (this.currentView() === 'month') {
      if (!day.isCurrentMonth) {
        this.currentDate.set(new Date(day.date));
        this.loadTasks();
      }
      this.showDayDetail.set(true);
    }
  }

  onDayDoubleClick(day: CalendarDay): void {
    this.selectedDate.set(day.date);
    this.openAddTask(day.date);
  }

  openAddTask(date?: Date): void {
    this.editingTask.set(null);
    if (date) {
      this.selectedDate.set(date);
    }
    this.showTaskForm.set(true);
  }

  onEditTask(task: Task): void {
    this.editingTask.set(task);
    this.showTaskForm.set(true);
  }

  onTaskSaved(): void {
    this.showTaskForm.set(false);
    this.editingTask.set(null);
    this.loadTasks();
  }

  onToggleTask(task: Task): void {
    this.taskService.toggle(task.id).subscribe({
      next: () => this.loadTasks(),
    });
  }

  onDeleteTask(task: Task): void {
    this.taskService.delete(task.id).subscribe({
      next: () => this.loadTasks(),
    });
  }

  closeDayDetail(): void {
    this.showDayDetail.set(false);
  }

  get defaultDueDate(): string | null {
    const sel = this.selectedDate();
    return sel ? this.formatDate(sel) : null;
  }

  getTaskPriorityClass(task: Task): string {
    return `priority-${task.priority}`;
  }

  getTaskTime(task: Task): string {
    if (!task.dueDate) return '';
    const date = new Date(task.dueDate);
    if (this.hasTime(task)) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return '';
  }

  getTaskStatus(task: Task): string {
    if (!task.dueDate) return '';
    const date = new Date(task.dueDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    if (d < today) return 'Overdue';
    if (d.getTime() === today.getTime()) return 'Today';
    return '';
  }

  hasTime(task: Task): boolean {
    if (!task.dueDate) return false;
    if (task.dueDate.includes('T')) {
      const timePart = task.dueDate.split('T')[1];
      return !!timePart && !timePart.startsWith('00:00:00');
    }
    return false;
  }

  formatDayHeader(date: Date): string {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${this.weekDaysFull[date.getDay()]}, ${months[date.getMonth()]} ${date.getDate()}`;
  }

  // ---- Private helpers ----

  private getMonthDays(date: Date, tasks: Task[], selected: Date | null): CalendarDay[] {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const days: CalendarDay[] = [];

    // Days from previous month
    for (let i = 0; i < firstDay.getDay(); i++) {
      const d = new Date(year, month, -firstDay.getDay() + i + 1);
      days.push(this.createDay(d, false, today, tasks, selected));
    }

    // Days of current month
    for (let i = 1; i <= lastDay.getDate(); i++) {
      const d = new Date(year, month, i);
      days.push(this.createDay(d, true, today, tasks, selected));
    }

    // Days from next month to fill the grid
    const remaining = 42 - days.length; // Always 6 rows
    for (let i = 1; i <= remaining; i++) {
      const d = new Date(year, month + 1, i);
      days.push(this.createDay(d, false, today, tasks, selected));
    }

    return days;
  }

  private getWeekDays(date: Date, tasks: Task[], selected: Date | null): CalendarDay[] {
    const weekStart = this.getWeekStart(date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const days: CalendarDay[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(weekStart);
      d.setDate(d.getDate() + i);
      days.push(this.createDay(d, true, today, tasks, selected));
    }
    return days;
  }

  private getDayView(date: Date, tasks: Task[], selected: Date | null): CalendarDay[] {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return [this.createDay(new Date(date), true, today, tasks, selected)];
  }

  private createDay(date: Date, isCurrentMonth: boolean, today: Date, tasks: Task[], selected: Date | null): CalendarDay {
    const dayTasks = tasks
      .filter((t) => {
        if (!t.dueDate) return false;
        return this.isSameDay(new Date(t.dueDate), date);
      })
      .sort((a, b) => {
        const aHasTime = this.hasTime(a);
        const bHasTime = this.hasTime(b);
        if (aHasTime && !bHasTime) return -1;
        if (!aHasTime && bHasTime) return 1;
        if (aHasTime && bHasTime) {
          return new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime();
        }
        return a.priority - b.priority;
      });

    return {
      date,
      isCurrentMonth,
      isToday: this.isSameDay(date, today),
      isSelected: selected ? this.isSameDay(date, selected) : false,
      tasks: dayTasks,
    };
  }

  private getWeekStart(date: Date): Date {
    const d = new Date(date);
    d.setDate(d.getDate() - d.getDay());
    d.setHours(0, 0, 0, 0);
    return d;
  }

  private isSameDay(a: Date, b: Date): boolean {
    return (
      a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate()
    );
  }

  private formatDate(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}
