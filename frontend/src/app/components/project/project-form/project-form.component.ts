import { Component, inject, input, output, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Project, CreateProjectRequest } from '../../../models/project.model';
import { ProjectService } from '../../../services/project.service';

@Component({
  selector: 'app-project-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './project-form.component.html',
  styleUrl: './project-form.component.scss',
})
export class ProjectFormComponent implements OnInit {
  private readonly projectService = inject(ProjectService);

  project = input<Project | null>(null);
  saved = output<Project>();
  cancelled = output<void>();

  name = '';
  color = '#3b82f6';
  icon = '#';

  isSubmitting = signal(false);

  readonly colors = [
    '#3b82f6',
    '#ef4444',
    '#f97316',
    '#eab308',
    '#22c55e',
    '#06b6d4',
    '#8b5cf6',
    '#ec4899',
    '#6b7280',
    '#f59e0b',
    '#10b981',
    '#6366f1',
  ];

  get isEditing(): boolean {
    return this.project() !== null;
  }

  ngOnInit(): void {
    const p = this.project();
    if (p) {
      this.name = p.name;
      this.color = p.color;
      this.icon = p.icon || '#';
    }
  }

  selectColor(c: string): void {
    this.color = c;
  }

  onSubmit(): void {
    if (!this.name.trim() || this.isSubmitting()) return;

    this.isSubmitting.set(true);
    const request: CreateProjectRequest = {
      name: this.name.trim(),
      color: this.color,
      icon: this.icon,
    };

    const obs = this.isEditing
      ? this.projectService.update({ id: this.project()!.id, ...request })
      : this.projectService.create(request);

    obs.subscribe({
      next: (project) => {
        this.isSubmitting.set(false);
        this.saved.emit(project);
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
