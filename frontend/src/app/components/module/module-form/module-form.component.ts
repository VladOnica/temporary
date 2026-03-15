import { Component, inject, input, output, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Module, CreateModuleRequest } from '../../../models/module.model';
import { ModuleService } from '../../../services/module.service';

@Component({
  selector: 'app-module-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './module-form.component.html',
  styleUrl: './module-form.component.scss',
})
export class ModuleFormComponent implements OnInit {
  private readonly moduleService = inject(ModuleService);

  module = input<Module | null>(null);
  saved = output<Module>();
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
    return this.module() !== null;
  }

  ngOnInit(): void {
    const m = this.module();
    if (m) {
      this.name = m.name;
      this.color = m.color;
      this.icon = m.icon || '#';
    }
  }

  selectColor(c: string): void {
    this.color = c;
  }

  onSubmit(): void {
    if (!this.name.trim() || this.isSubmitting()) return;

    this.isSubmitting.set(true);
    const request: CreateModuleRequest = {
      name: this.name.trim(),
      color: this.color,
      icon: this.icon,
    };

    const obs = this.isEditing
      ? this.moduleService.update({ id: this.module()!.id, ...request })
      : this.moduleService.create(request);

    obs.subscribe({
      next: (module) => {
        this.isSubmitting.set(false);
        this.saved.emit(module);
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
