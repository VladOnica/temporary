import { Component, input, output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Task } from '../../../models/task.model';
import { Label } from '../../../models/label.model';
import { TaskService } from '../../../services/task.service';

@Component({
  selector: 'app-task-item',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './task-item.component.html',
  styleUrl: './task-item.component.scss',
})
export class TaskItemComponent {
  private readonly taskService = inject(TaskService);

  task = input.required<Task>();
  allLabels = input<Label[]>([]);
  updated = output<Task>();
  deleted = output<number>();
  editRequested = output<Task>();

  get taskLabels(): Label[] {
    return this.task().labels || [];
  }

  get priorityClass(): string {
    const p = this.task().priority;
    if (p === 1) return 'priority-1';
    if (p === 2) return 'priority-2';
    if (p === 3) return 'priority-3';
    return 'priority-4';
  }

  get formattedDueDate(): string {
    const d = this.task().dueDate;
    if (!d) return '';
    const date = new Date(d);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dateOnly = new Date(date);
    dateOnly.setHours(0, 0, 0, 0);

    if (dateOnly.getTime() === today.getTime()) return 'Today';
    if (dateOnly.getTime() === tomorrow.getTime()) return 'Tomorrow';
    if (dateOnly < today) return 'Overdue';

    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  get dueDateClass(): string {
    const d = this.task().dueDate;
    if (!d) return '';
    const date = new Date(d);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dateOnly = new Date(date);
    dateOnly.setHours(0, 0, 0, 0);

    if (dateOnly < today) return 'overdue';
    if (dateOnly.getTime() === today.getTime()) return 'today';
    return '';
  }

  toggleCompleted(): void {
    this.taskService.toggle(this.task().id).subscribe({
      next: (updated) => this.updated.emit(updated),
    });
  }

  onEdit(): void {
    this.editRequested.emit(this.task());
  }

  onDelete(): void {
    this.taskService.delete(this.task().id).subscribe({
      next: () => this.deleted.emit(this.task().id),
    });
  }
}
