import { Component, inject, input, output, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Label, CreateLabelRequest } from '../../../models/label.model';
import { LabelService } from '../../../services/label.service';

@Component({
  selector: 'app-label-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './label-form.component.html',
  styleUrl: './label-form.component.scss',
})
export class LabelFormComponent implements OnInit {
  private readonly labelService = inject(LabelService);

  label = input<Label | null>(null);
  saved = output<Label>();
  cancelled = output<void>();

  name = '';
  color = '#3b82f6';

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
    return this.label() !== null;
  }

  ngOnInit(): void {
    const l = this.label();
    if (l) {
      this.name = l.name;
      this.color = l.color;
    }
  }

  selectColor(c: string): void {
    this.color = c;
  }

  onSubmit(): void {
    if (!this.name.trim() || this.isSubmitting()) return;

    this.isSubmitting.set(true);
    const request: CreateLabelRequest = {
      name: this.name.trim(),
      color: this.color,
    };

    const obs = this.isEditing
      ? this.labelService.update({ id: this.label()!.id, ...request })
      : this.labelService.create(request);

    obs.subscribe({
      next: (label) => {
        this.isSubmitting.set(false);
        this.saved.emit(label);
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
