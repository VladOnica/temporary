import { Component, inject, input, output, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Task, CreateTaskRequest } from '../../../models/task.model';
import { Project } from '../../../models/project.model';
import { Section } from '../../../models/section.model';
import { Label } from '../../../models/label.model';
import { TaskService } from '../../../services/task.service';
import { ProjectService } from '../../../services/project.service';
import { SectionService } from '../../../services/section.service';
import { LabelService } from '../../../services/label.service';

@Component({
  selector: 'app-task-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './task-form.component.html',
  styleUrl: './task-form.component.scss',
})
export class TaskFormComponent implements OnInit {
  private readonly taskService = inject(TaskService);
  private readonly projectService = inject(ProjectService);
  private readonly sectionService = inject(SectionService);
  private readonly labelService = inject(LabelService);

  task = input<Task | null>(null);
  defaultProjectId = input<number | null>(null);
  defaultSectionId = input<number | null>(null);
  saved = output<Task>();
  cancelled = output<void>();

  title = '';
  description = '';
  priority = 4;
  dueDate = '';
  projectId: number | null = null;
  sectionId: number | null = null;
  selectedLabels: number[] = [];

  projects = signal<Project[]>([]);
  sections = signal<Section[]>([]);
  allLabels = signal<Label[]>([]);
  showLabelDropdown = signal(false);
  isSubmitting = signal(false);

  get isEditing(): boolean {
    return this.task() !== null;
  }

  ngOnInit(): void {
    this.loadProjects();
    this.loadLabels();

    const t = this.task();
    if (t) {
      this.title = t.title;
      this.description = t.description || '';
      this.priority = t.priority;
      this.dueDate = t.dueDate || '';
      this.projectId = t.projectId ?? null;
      this.sectionId = t.sectionId ?? null;
      this.selectedLabels = (t.labels || []).map((l) => l.id);
    } else {
      this.projectId = this.defaultProjectId();
      this.sectionId = this.defaultSectionId();
    }

    if (this.projectId) {
      this.loadSections(this.projectId);
    } else {
      this.loadInboxSections();
    }
  }

  loadProjects(): void {
    this.projectService.getAll().subscribe({
      next: (projects) => this.projects.set(projects),
    });
  }

  loadSections(projectId: number): void {
    this.sectionService.getByProject(projectId).subscribe({
      next: (sections) => this.sections.set(sections),
    });
  }

  loadInboxSections(): void {
    this.sectionService.getInbox().subscribe({
      next: (sections) => this.sections.set(sections),
    });
  }

  loadLabels(): void {
    this.labelService.getAll().subscribe({
      next: (labels) => this.allLabels.set(labels),
    });
  }

  onProjectChange(): void {
    this.sectionId = null;
    if (this.projectId) {
      this.loadSections(this.projectId);
    } else {
      this.loadInboxSections();
    }
  }

  toggleLabel(labelId: number): void {
    const idx = this.selectedLabels.indexOf(labelId);
    if (idx >= 0) {
      this.selectedLabels.splice(idx, 1);
    } else {
      this.selectedLabels.push(labelId);
    }
  }

  isLabelSelected(labelId: number): boolean {
    return this.selectedLabels.includes(labelId);
  }

  getSelectedLabelNames(): string {
    return this.allLabels()
      .filter((l) => this.selectedLabels.includes(l.id))
      .map((l) => l.name)
      .join(', ');
  }

  onSubmit(): void {
    if (!this.title.trim() || this.isSubmitting()) return;

    this.isSubmitting.set(true);
    const request: CreateTaskRequest = {
      title: this.title.trim(),
      description: this.description.trim(),
      priority: this.priority,
      dueDate: this.dueDate || null,
      projectId: this.projectId,
      sectionId: this.sectionId,
      labelIds: this.selectedLabels,
    };

    const obs = this.isEditing
      ? this.taskService.update({ id: this.task()!.id, ...request })
      : this.taskService.create(request);

    obs.subscribe({
      next: (task) => {
        this.isSubmitting.set(false);
        this.saved.emit(task);
      },
      error: () => {
        this.isSubmitting.set(false);
      },
    });
  }

  onCancel(): void {
    this.cancelled.emit();
  }

  onOverlayClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('modal-overlay')) {
      this.onCancel();
    }
  }
}
