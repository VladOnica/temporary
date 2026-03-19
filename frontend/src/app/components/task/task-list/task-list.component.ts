import { Component, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Task } from '../../../models/task.model';
import { Section } from '../../../models/section.model';
import { TaskItemComponent } from '../task-item/task-item.component';

@Component({
  selector: 'app-task-list',
  standalone: true,
  imports: [CommonModule, TaskItemComponent],
  templateUrl: './task-list.component.html',
  styleUrl: './task-list.component.scss',
})
export class TaskListComponent {
  tasks = input.required<Task[]>();
  sections = input.required<Section[]>();
  selectionMode = input(false);
  selectedIds = input<Set<number>>(new Set());

  taskUpdated = output<Task>();
  taskDeleted = output<number>();
  taskEditRequested = output<Task>();
  addTaskToSection = output<number | null>();
  addSection = output<void>();
  taskSelected = output<number>();

  collapsedSections = signal<Set<number>>(new Set());

  get unsectionedTasks(): Task[] {
    return this.tasks()
      .filter((t) => !t.sectionId)
      .sort((a, b) => a.position - b.position);
  }

  getTasksForSection(sectionId: number): Task[] {
    return this.tasks()
      .filter((t) => t.sectionId === sectionId)
      .sort((a, b) => a.position - b.position);
  }

  toggleSection(sectionId: number): void {
    this.collapsedSections.update((set) => {
      const newSet = new Set(set);
      if (newSet.has(sectionId)) {
        newSet.delete(sectionId);
      } else {
        newSet.add(sectionId);
      }
      return newSet;
    });
  }

  isSectionCollapsed(sectionId: number): boolean {
    return this.collapsedSections().has(sectionId);
  }

  onTaskUpdated(task: Task): void {
    this.taskUpdated.emit(task);
  }

  onTaskDeleted(id: number): void {
    this.taskDeleted.emit(id);
  }

  onEditTask(task: Task): void {
    this.taskEditRequested.emit(task);
  }

  onAddTaskToSection(sectionId: number | null): void {
    this.addTaskToSection.emit(sectionId);
  }

  onAddSection(): void {
    this.addSection.emit();
  }

  onTaskSelected(taskId: number): void {
    this.taskSelected.emit(taskId);
  }
}
