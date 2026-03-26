import { Component, inject, OnInit, signal, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { TaskService } from '../../services/task.service';
import { SectionService } from '../../services/section.service';
import { ModuleService } from '../../services/module.service';
import { UserSettingsService } from '../../services/user-settings.service';
import { Task } from '../../models/task.model';
import { Section } from '../../models/section.model';
import { Module } from '../../models/module.model';
import { DefaultView } from '../../models/user-settings.model';
import { TaskListComponent } from '../task/task-list/task-list.component';
import { TaskBoardComponent } from '../task/task-board/task-board.component';
import { TaskFormComponent } from '../task/task-form/task-form.component';
import { SectionFormComponent } from '../section/section-form/section-form.component';
import { ModuleFormComponent } from '../module/module-form/module-form.component';
import { TranslatePipe } from '../../pipes/translate.pipe';


@Component({
  selector: 'app-module-view',
  standalone: true,
  imports: [
    CommonModule,
    TaskListComponent,
    TaskBoardComponent,
    TaskFormComponent,
    SectionFormComponent,
    ModuleFormComponent,
    TranslatePipe,
  ],
  templateUrl: './module-view.component.html',
  styleUrl: './module-view.component.scss',
})
export class ModuleViewComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly taskService = inject(TaskService);
  private readonly sectionService = inject(SectionService);
  private readonly moduleService = inject(ModuleService);
  private readonly settingsService = inject(UserSettingsService);

  private routeSub!: Subscription;

  module = signal<Module | null>(null);
  moduleId = signal<number>(0);
  tasks = signal<Task[]>([]);
  sections = signal<Section[]>([]);
  currentView = signal<DefaultView>('list');

  showTaskForm = signal(false);
  showSectionForm = signal(false);
  showModuleEditForm = signal(false);
  showDeleteConfirm = signal(false);
  editingTask = signal<Task | null>(null);
  defaultSectionId = signal<number | null>(null);

  ngOnInit(): void {
    this.currentView.set(this.settingsService.defaultView());

    this.routeSub = this.route.params.subscribe((params) => {
      const id = +params['id'];
      this.moduleId.set(id);
      this.loadModule(id);
      this.loadData(id);
    });

  }

  ngOnDestroy(): void {
    this.routeSub?.unsubscribe();
  }

  loadModule(id: number): void {
    this.moduleService.getById(id).subscribe({
      next: (module) => this.module.set(module),
    });
  }

  loadData(id?: number): void {
    const mid = id ?? this.moduleId();

    this.taskService.getByModule(mid).subscribe({
      next: (tasks) => this.tasks.set(tasks),
      error: () => this.tasks.set([]),
    });

    this.sectionService.getByModule(mid).subscribe({
      next: (sections) =>
        this.sections.set(sections.sort((a, b) => a.position - b.position)),
      error: () => this.sections.set([]),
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

  onEditModule(): void {
    this.showModuleEditForm.set(true);
  }

  onModuleSaved(updated: Module): void {
    this.showModuleEditForm.set(false);
    this.module.set(updated);
    this.refreshSidebar();
  }

  onDeleteModule(): void {
    this.showDeleteConfirm.set(true);
  }

  confirmDelete(): void {
    this.moduleService.delete(this.moduleId()).subscribe({
      next: () => {
        this.showDeleteConfirm.set(false);
        this.refreshSidebar();
        this.router.navigate(['/inbox']);
      },
    });
  }

  cancelDelete(): void {
    this.showDeleteConfirm.set(false);
  }

  private refreshSidebar(): void {
    this.moduleService.notifyChange();
  }
}
