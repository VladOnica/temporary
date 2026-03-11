import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TaskService } from '../../services/task.service';
import { SectionService } from '../../services/section.service';
import { LabelService } from '../../services/label.service';
import { UserSettingsService } from '../../services/user-settings.service';
import { Task } from '../../models/task.model';
import { Section } from '../../models/section.model';
import { Label } from '../../models/label.model';
import { DefaultView } from '../../models/user-settings.model';
import { TaskListComponent } from '../task/task-list/task-list.component';
import { TaskBoardComponent } from '../task/task-board/task-board.component';
import { TaskFormComponent } from '../task/task-form/task-form.component';
import { SectionFormComponent } from '../section/section-form/section-form.component';

@Component({
  selector: 'app-inbox',
  standalone: true,
  imports: [
    CommonModule,
    TaskListComponent,
    TaskBoardComponent,
    TaskFormComponent,
    SectionFormComponent,
  ],
  templateUrl: './inbox.component.html',
  styleUrl: './inbox.component.scss',
})
export class InboxComponent implements OnInit {
  private readonly taskService = inject(TaskService);
  private readonly sectionService = inject(SectionService);
  private readonly labelService = inject(LabelService);
  private readonly settingsService = inject(UserSettingsService);

  tasks = signal<Task[]>([]);
  sections = signal<Section[]>([]);
  labels = signal<Label[]>([]);
  currentView = signal<DefaultView>('list');

  showTaskForm = signal(false);
  showSectionForm = signal(false);
  editingTask = signal<Task | null>(null);
  defaultSectionId = signal<number | null>(null);

  ngOnInit(): void {
    this.currentView.set(this.settingsService.defaultView());
    this.loadData();
  }

  loadData(): void {
    this.taskService.getInbox().subscribe({
      next: (tasks) => this.tasks.set(tasks),
      error: () => this.tasks.set([]),
    });

    this.sectionService.getInbox().subscribe({
      next: (sections) =>
        this.sections.set(sections.sort((a, b) => a.position - b.position)),
      error: () => this.sections.set([]),
    });

    this.labelService.getAll().subscribe({
      next: (labels) => this.labels.set(labels),
      error: () => this.labels.set([]),
    });
  }

  setView(view: DefaultView): void {
    this.currentView.set(view);
  }

  onAddTask(sectionId: number | null): void {
    this.editingTask.set(null);
    this.defaultSectionId.set(sectionId);
    this.showTaskForm.set(true);
  }

  onEditTask(task: Task): void {
    this.editingTask.set(task);
    this.showTaskForm.set(true);
  }

  onTaskSaved(): void {
    this.showTaskForm.set(false);
    this.editingTask.set(null);
    this.loadData();
  }

  onTaskUpdated(): void {
    this.loadData();
  }

  onTaskDeleted(): void {
    this.loadData();
  }

  onAddSection(): void {
    this.showSectionForm.set(true);
  }

  onSectionSaved(): void {
    this.showSectionForm.set(false);
    this.loadData();
  }
}
