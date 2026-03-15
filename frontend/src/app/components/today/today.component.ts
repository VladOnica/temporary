import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TaskService } from '../../services/task.service';
import { Task } from '../../models/task.model';
import { TaskItemComponent } from '../task/task-item/task-item.component';
import { TaskFormComponent } from '../task/task-form/task-form.component';
import { TranslatePipe } from '../../pipes/translate.pipe';

@Component({
  selector: 'app-today',
  standalone: true,
  imports: [CommonModule, TaskItemComponent, TaskFormComponent, TranslatePipe],
  templateUrl: './today.component.html',
  styleUrl: './today.component.scss',
})
export class TodayComponent implements OnInit {
  private readonly taskService = inject(TaskService);

  tasks = signal<Task[]>([]);
  showTaskForm = signal(false);
  editingTask = signal<Task | null>(null);

  todayDateStr = computed(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  });

  overdueTasks = computed(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return this.tasks().filter((t) => {
      if (!t.dueDate || t.completed) return false;
      const taskDate = new Date(t.dueDate);
      taskDate.setHours(0, 0, 0, 0);
      return taskDate < today;
    });
  });

  todayTasks = computed(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    return this.tasks().filter((t) => {
      if (!t.dueDate) return false;
      const taskDate = new Date(t.dueDate);
      taskDate.setHours(0, 0, 0, 0);
      return taskDate.getTime() >= today.getTime() && taskDate.getTime() < tomorrow.getTime();
    });
  });

  hasNoTasks = computed(() => this.tasks().length === 0);

  allDone = computed(() => {
    const all = this.tasks();
    return all.length > 0 && all.every((t) => t.completed);
  });

  ngOnInit(): void {
    this.loadTasks();
  }

  loadTasks(): void {
    this.taskService.getToday().subscribe({
      next: (tasks) => this.tasks.set(tasks),
      error: () => this.tasks.set([]),
    });
  }

  onAddTask(): void {
    this.editingTask.set(null);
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

  onTaskUpdated(): void {
    this.loadTasks();
  }

  onTaskDeleted(): void {
    this.loadTasks();
  }
}
