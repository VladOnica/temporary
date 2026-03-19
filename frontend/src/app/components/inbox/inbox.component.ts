import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TaskService, FilterParams } from '../../services/task.service';
import { SectionService } from '../../services/section.service';
import { UserSettingsService } from '../../services/user-settings.service';
import { ToastService } from '../../services/toast.service';
import { Task } from '../../models/task.model';
import { Section } from '../../models/section.model';
import { DefaultView } from '../../models/user-settings.model';
import { TaskListComponent } from '../task/task-list/task-list.component';
import { TaskBoardComponent } from '../task/task-board/task-board.component';
import { TaskFormComponent } from '../task/task-form/task-form.component';
import { SectionFormComponent } from '../section/section-form/section-form.component';
import { TranslatePipe } from '../../pipes/translate.pipe';

@Component({
  selector: 'app-inbox',
  standalone: true,
  imports: [
    CommonModule,
    TaskListComponent,
    TaskBoardComponent,
    TaskFormComponent,
    SectionFormComponent,
    TranslatePipe,
  ],
  templateUrl: './inbox.component.html',
  styleUrl: './inbox.component.scss',
})
export class InboxComponent implements OnInit {
  private readonly taskService = inject(TaskService);
  private readonly sectionService = inject(SectionService);
  private readonly settingsService = inject(UserSettingsService);
  private readonly toastService = inject(ToastService);

  tasks = signal<Task[]>([]);
  sections = signal<Section[]>([]);
  currentView = signal<DefaultView>('list');

  showTaskForm = signal(false);
  showSectionForm = signal(false);
  editingTask = signal<Task | null>(null);
  defaultSectionId = signal<number | null>(null);

  // Bulk selection
  selectionMode = signal(false);
  selectedTaskIds = signal<Set<number>>(new Set());

  // Filter & sort signals
  showFilters = signal(false);
  filterCompleted = signal<boolean | undefined>(undefined);
  filterPriority = signal<number | undefined>(undefined);
  sortBy = signal<string | undefined>(undefined);
  sortDir = signal<string>('asc');

  private get hasActiveFilters(): boolean {
    return (
      this.filterCompleted() !== undefined ||
      this.filterPriority() !== undefined ||
      this.sortBy() !== undefined
    );
  }

  get filtersActive(): boolean {
    return this.hasActiveFilters;
  }

  ngOnInit(): void {
    this.currentView.set(this.settingsService.defaultView());
    this.loadData();
  }

  loadData(): void {
    if (this.hasActiveFilters) {
      this.loadFilteredTasks();
    } else {
      this.taskService.getInbox().subscribe({
        next: (tasks) => this.tasks.set(tasks),
        error: () => this.tasks.set([]),
      });
    }

    this.sectionService.getInbox().subscribe({
      next: (sections) =>
        this.sections.set(sections.sort((a, b) => a.position - b.position)),
      error: () => this.sections.set([]),
    });
  }

  private loadFilteredTasks(): void {
    const params: FilterParams = {};
    if (this.filterCompleted() !== undefined) {
      params.completed = this.filterCompleted();
    }
    if (this.filterPriority() !== undefined) {
      params.priority = this.filterPriority();
    }
    if (this.sortBy()) {
      params.sortBy = this.sortBy();
    }
    params.sortDir = this.sortDir();

    this.taskService.getFiltered(params).subscribe({
      next: (tasks) => this.tasks.set(tasks),
      error: () => this.tasks.set([]),
    });
  }

  toggleFilters(): void {
    this.showFilters.update((v) => !v);
  }

  setFilterCompleted(value: boolean | undefined): void {
    this.filterCompleted.set(value);
    this.loadData();
  }

  setFilterPriority(value: number | undefined): void {
    this.filterPriority.set(value);
    this.loadData();
  }

  setSortBy(value: string | undefined): void {
    this.sortBy.set(value);
    this.loadData();
  }

  setSortDir(value: string): void {
    this.sortDir.set(value);
    this.loadData();
  }

  clearFilters(): void {
    this.filterCompleted.set(undefined);
    this.filterPriority.set(undefined);
    this.sortBy.set(undefined);
    this.sortDir.set('asc');
    this.loadData();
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

  toggleSelectionMode(): void {
    this.selectionMode.update(v => !v);
    if (!this.selectionMode()) {
      this.selectedTaskIds.set(new Set());
    }
  }

  toggleTaskSelection(id: number): void {
    this.selectedTaskIds.update(set => {
      const newSet = new Set(set);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  }

  selectAll(): void {
    const allIds = new Set(this.tasks().map(t => t.id));
    this.selectedTaskIds.set(allIds);
  }

  deselectAll(): void {
    this.selectedTaskIds.set(new Set());
  }

  bulkComplete(): void {
    const ids = Array.from(this.selectedTaskIds());
    if (ids.length === 0) return;
    this.taskService.bulkComplete(ids).subscribe({
      next: () => {
        this.toastService.show(`${ids.length} task(s) toggled`);
        this.selectedTaskIds.set(new Set());
        this.loadData();
      },
    });
  }

  bulkDelete(): void {
    const ids = Array.from(this.selectedTaskIds());
    if (ids.length === 0) return;
    const deletedTasks = this.tasks().filter(t => ids.includes(t.id));
    this.taskService.bulkDelete(ids).subscribe({
      next: () => {
        this.selectedTaskIds.set(new Set());
        this.loadData();
        this.toastService.show(`${ids.length} task(s) deleted`, () => {
          // Undo: recreate deleted tasks
          for (const task of deletedTasks) {
            this.taskService.create({
              title: task.title,
              description: task.description,
              priority: task.priority,
              dueDate: task.dueDate,
              moduleId: task.moduleId,
              sectionId: task.sectionId,
              labelIds: task.labels?.map(l => l.id) ?? [],
              recurrenceType: task.recurrenceType,
              recurrenceInterval: task.recurrenceInterval,
            }).subscribe({ next: () => this.loadData() });
          }
        });
      },
    });
  }
}
