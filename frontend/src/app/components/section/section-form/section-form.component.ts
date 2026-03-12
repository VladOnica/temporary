import { Component, inject, input, output, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Section, CreateSectionRequest } from '../../../models/section.model';
import { SectionService } from '../../../services/section.service';

@Component({
  selector: 'app-section-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './section-form.component.html',
  styleUrl: './section-form.component.scss',
})
export class SectionFormComponent implements OnInit {
  private readonly sectionService = inject(SectionService);

  section = input<Section | null>(null);
  projectId = input<number | null>(null);
  saved = output<Section>();
  cancelled = output<void>();

  name = '';
  isSubmitting = signal(false);

  get isEditing(): boolean {
    return this.section() !== null;
  }

  ngOnInit(): void {
    const s = this.section();
    if (s) {
      this.name = s.name;
    }
  }

  onSubmit(): void {
    if (!this.name.trim() || this.isSubmitting()) return;

    this.isSubmitting.set(true);
    const request: CreateSectionRequest = {
      name: this.name.trim(),
      projectId: this.projectId(),
    };

    const obs = this.isEditing
      ? this.sectionService.update({ id: this.section()!.id, ...request })
      : this.sectionService.create(request);

    obs.subscribe({
      next: (section) => {
        this.isSubmitting.set(false);
        this.saved.emit(section);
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
