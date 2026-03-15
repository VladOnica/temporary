import { Component, inject, input, output, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Task, CreateTaskRequest } from '../../../models/task.model';
import { Module } from '../../../models/module.model';
import { Section } from '../../../models/section.model';
import { TaskService } from '../../../services/task.service';
import { ModuleService } from '../../../services/module.service';
import { SectionService } from '../../../services/section.service';

@Component({
  selector: 'app-task-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './task-form.component.html',
  styleUrl: './task-form.component.scss',
})
export class TaskFormComponent implements OnInit {
  private readonly taskService = inject(TaskService);
  private readonly moduleService = inject(ModuleService);
  private readonly sectionService = inject(SectionService);

  task = input<Task | null>(null);
  defaultModuleId = input<number | null>(null);
  defaultSectionId = input<number | null>(null);
  defaultDueDate = input<string | null>(null);
  saved = output<Task>();
  cancelled = output<void>();

  title = '';
  description = '';
  priority = 4;
  dueDate = '';
  dueTime = '';
  moduleId: number | null = null;
  sectionId: number | null = null;
  recurrenceType = 'NONE';
  recurrenceInterval = 1;

  modules = signal<Module[]>([]);
  sections = signal<Section[]>([]);
  isSubmitting = signal(false);

  get isEditing(): boolean {
    return this.task() !== null;
  }

  ngOnInit(): void {
    this.loadModules();

    const t = this.task();
    if (t) {
      this.title = t.title;
      this.description = t.description || '';
      this.priority = t.priority;
      if (t.dueDate) {
        const parsed = this.parseDueDateTime(t.dueDate);
        this.dueDate = parsed.date;
        this.dueTime = parsed.time;
      }
      this.moduleId = t.moduleId ?? null;
      this.sectionId = t.sectionId ?? null;
      this.recurrenceType = t.recurrenceType || 'NONE';
      this.recurrenceInterval = t.recurrenceInterval || 1;
    } else {
      this.moduleId = this.defaultModuleId();
      this.sectionId = this.defaultSectionId();
      if (this.defaultDueDate()) {
        this.dueDate = this.defaultDueDate()!;
      }
    }

    if (this.moduleId) {
      this.loadSections(this.moduleId);
    } else {
      this.loadInboxSections();
    }
  }

  loadModules(): void {
    this.moduleService.getAll().subscribe({
      next: (modules) => this.modules.set(modules),
    });
  }

  loadSections(moduleId: number): void {
    this.sectionService.getByModule(moduleId).subscribe({
      next: (sections) => this.sections.set(sections),
    });
  }

  loadInboxSections(): void {
    this.sectionService.getInbox().subscribe({
      next: (sections) => this.sections.set(sections),
    });
  }

  onRecurrenceChange(): void {
    this.recurrenceInterval = 1;
  }

  onModuleChange(): void {
    this.sectionId = null;
    if (this.moduleId) {
      this.loadSections(this.moduleId);
    } else {
      this.loadInboxSections();
    }
  }

  onSubmit(): void {
    if (!this.title.trim() || this.isSubmitting()) return;

    this.isSubmitting.set(true);
    const request: CreateTaskRequest = {
      title: this.title.trim(),
      description: this.description.trim(),
      priority: this.priority,
      dueDate: this.buildDueDateTime(),
      moduleId: this.moduleId,
      sectionId: this.sectionId,
      labelIds: [],
      recurrenceType: this.recurrenceType,
      recurrenceInterval: this.recurrenceInterval,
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

  clearTime(): void {
    this.dueTime = '';
  }

  private buildDueDateTime(): string | null {
    if (!this.dueDate) return null;
    if (this.dueTime) {
      return `${this.dueDate}T${this.dueTime}:00`;
    }
    return `${this.dueDate}T00:00:00`;
  }

  private parseDueDateTime(dueDate: string): { date: string; time: string } {
    if (dueDate.includes('T')) {
      const [datePart, timePart] = dueDate.split('T');
      const time = timePart ? timePart.substring(0, 5) : '';
      const hasTime = time && time !== '00:00';
      return { date: datePart, time: hasTime ? time : '' };
    }
    return { date: dueDate, time: '' };
  }
}
