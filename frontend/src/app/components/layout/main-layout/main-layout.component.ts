import { Component, signal, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { ProjectFormComponent } from '../../project/project-form/project-form.component';
import { LabelFormComponent } from '../../label/label-form/label-form.component';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, SidebarComponent, ProjectFormComponent, LabelFormComponent],
  templateUrl: './main-layout.component.html',
  styleUrl: './main-layout.component.scss',
})
export class MainLayoutComponent {
  @ViewChild(SidebarComponent) sidebar!: SidebarComponent;

  showProjectForm = signal(false);
  showLabelForm = signal(false);

  onAddProject(): void {
    this.showProjectForm.set(true);
  }

  onAddLabel(): void {
    this.showLabelForm.set(true);
  }

  onProjectCreated(): void {
    this.showProjectForm.set(false);
    this.sidebar.loadProjects();
  }

  onLabelCreated(): void {
    this.showLabelForm.set(false);
    this.sidebar.loadLabels();
  }
}
