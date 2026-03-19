import { Component, input, output, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Task } from '../../../models/task.model';
import { TaskService } from '../../../services/task.service';
import { ToastService } from '../../../services/toast.service';
import { EmailService } from '../../../services/email.service';

@Component({
  selector: 'app-task-item',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './task-item.component.html',
  styleUrl: './task-item.component.scss',
})
export class TaskItemComponent {
  private readonly taskService = inject(TaskService);
  private readonly toastService = inject(ToastService);
  private readonly emailService = inject(EmailService);

  showReminderInput = signal(false);
  reminderEmail = '';

  task = input.required<Task>();
  selectable = input(false);
  selected = input(false);
  updated = output<Task>();
  deleted = output<number>();
  editRequested = output<Task>();
  selectedChange = output<boolean>();

  onSelectToggle(): void {
    this.selectedChange.emit(!this.selected());
  }

  get completedSubtasksCount(): number {
    return this.task().subtasks?.filter(s => s.completed).length ?? 0;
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
    const wasCompleted = this.task().completed;
    this.taskService.toggle(this.task().id).subscribe({
      next: (updated) => {
        this.updated.emit(updated);
        this.toastService.show(
          wasCompleted ? 'Task reopened' : 'Task completed',
          () => {
            this.taskService.toggle(this.task().id).subscribe({
              next: (reverted) => this.updated.emit(reverted),
            });
          }
        );
      },
    });
  }

  onEdit(): void {
    this.editRequested.emit(this.task());
  }

  toggleReminderInput(): void {
    this.showReminderInput.update(v => !v);
  }

  sendReminder(): void {
    if (!this.reminderEmail.trim()) return;
    this.emailService.sendReminder(this.task().id, this.reminderEmail.trim()).subscribe({
      next: () => {
        this.toastService.show('Reminder email sent');
        this.showReminderInput.set(false);
        this.reminderEmail = '';
      },
      error: () => {
        this.toastService.show('Failed to send reminder');
      },
    });
  }

  onDelete(): void {
    const taskSnapshot = this.task();
    this.taskService.delete(taskSnapshot.id).subscribe({
      next: () => {
        this.deleted.emit(taskSnapshot.id);
        this.toastService.show('Task deleted', () => {
          this.taskService.create({
            title: taskSnapshot.title,
            description: taskSnapshot.description,
            priority: taskSnapshot.priority,
            dueDate: taskSnapshot.dueDate,
            moduleId: taskSnapshot.moduleId,
            sectionId: taskSnapshot.sectionId,
            labelIds: taskSnapshot.labels?.map(l => l.id) ?? [],
            recurrenceType: taskSnapshot.recurrenceType,
            recurrenceInterval: taskSnapshot.recurrenceInterval,
          }).subscribe({
            next: (restored) => this.updated.emit(restored),
          });
        });
      },
    });
  }
}
