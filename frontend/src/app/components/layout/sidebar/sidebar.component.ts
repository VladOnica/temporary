import { Component, inject, OnInit, signal, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ProjectService } from '../../../services/project.service';
import { LabelService } from '../../../services/label.service';
import { Project } from '../../../models/project.model';
import { Label } from '../../../models/label.model';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss',
})
export class SidebarComponent implements OnInit {
  private readonly projectService = inject(ProjectService);
  private readonly labelService = inject(LabelService);

  projects = signal<Project[]>([]);
  labels = signal<Label[]>([]);
  projectsExpanded = signal(true);
  labelsExpanded = signal(true);

  addProjectClicked = output<void>();
  addLabelClicked = output<void>();

  ngOnInit(): void {
    this.loadProjects();
    this.loadLabels();
  }

  loadProjects(): void {
    this.projectService.getAll().subscribe({
      next: (projects) => this.projects.set(projects),
      error: () => this.projects.set([]),
    });
  }

  loadLabels(): void {
    this.labelService.getAll().subscribe({
      next: (labels) => this.labels.set(labels),
      error: () => this.labels.set([]),
    });
  }

  toggleProjects(): void {
    this.projectsExpanded.update((v) => !v);
  }

  toggleLabels(): void {
    this.labelsExpanded.update((v) => !v);
  }

  onAddProject(event: Event): void {
    event.stopPropagation();
    this.addProjectClicked.emit();
  }

  onAddLabel(event: Event): void {
    event.stopPropagation();
    this.addLabelClicked.emit();
  }
}
