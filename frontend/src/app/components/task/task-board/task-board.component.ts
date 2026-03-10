import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Task } from '../../../models/task.model';
import { Section } from '../../../models/section.model';
import { Label } from '../../../models/label.model';
import { TaskItemComponent } from '../task-item/task-item.component';

@Component({
  selector: 'app-task-board',
  standalone: true,
  imports: [CommonModule, TaskItemComponent],
  templateUrl: './task-board.component.html',
  styleUrl: './task-board.component.scss',
})
export class TaskBoardComponent {
  tasks = input.required<Task[]>();
  sections = input.required<Section[]>();
  labels = input<Label[]>([]);

  taskUpdated = output<Task>();
  taskDeleted = output<number>();
  taskEditRequested = output<Task>();
  addTaskToSection = output<number | null>();
  addSection = output<void>();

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
}
