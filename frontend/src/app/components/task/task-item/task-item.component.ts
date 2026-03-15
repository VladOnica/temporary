import { Component, input, output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Task } from '../../../models/task.model';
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
  updated = output<Task>();
  deleted = output<number>();
  editRequested = output<Task>();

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

    let label: string;
    if (dateOnly.getTime() === today.getTime()) label = 'Today';
    else if (dateOnly.getTime() === tomorrow.getTime()) label = 'Tomorrow';
    else if (dateOnly < today) label = 'Overdue';
    else label = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

    const timeStr = this.formattedDueTime;
    return timeStr ? `${label} ${timeStr}` : label;
  }

  get formattedDueTime(): string {
    const d = this.task().dueDate;
    if (!d || !d.includes('T')) return '';
    const timePart = d.split('T')[1];
    if (!timePart || timePart.startsWith('00:00:00')) return '';
    const date = new Date(d);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  get recurrenceLabel(): string {
    const t = this.task();
    if (!t.recurrenceType || t.recurrenceType === 'NONE') return '';
    const interval = t.recurrenceInterval || 1;
    if (interval === 1) {
      switch (t.recurrenceType) {
        case 'DAILY': return 'Daily';
        case 'WEEKLY': return 'Weekly';
        case 'MONTHLY': return 'Monthly';
        case 'YEARLY': return 'Yearly';
        default: return '';
      }
    }
    const unit = t.recurrenceType === 'DAILY' ? 'days'
      : t.recurrenceType === 'WEEKLY' ? 'weeks'
      : t.recurrenceType === 'MONTHLY' ? 'months'
      : 'years';
    return `Every ${interval} ${unit}`;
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
