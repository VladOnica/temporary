import { Component, inject, input, output, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Task, CreateTaskRequest, Subtask, Attachment } from '../../../models/task.model';
import { Module } from '../../../models/module.model';
import { Section } from '../../../models/section.model';
import { Label } from '../../../models/label.model';
import { TaskTemplate } from '../../../models/template.model';
import { TaskService } from '../../../services/task.service';
import { ModuleService } from '../../../services/module.service';
import { SectionService } from '../../../services/section.service';
import { SubtaskService } from '../../../services/subtask.service';
import { LabelService } from '../../../services/label.service';
import { TemplateService } from '../../../services/template.service';
import { AttachmentService } from '../../../services/attachment.service';
import { ToastService } from '../../../services/toast.service';
import { TranslatePipe } from '../../../pipes/translate.pipe';
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-task-form',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe],
  templateUrl: './task-form.component.html',
  styleUrl: './task-form.component.scss',
})
export class TaskFormComponent implements OnInit {
  private readonly taskService = inject(TaskService);
  private readonly moduleService = inject(ModuleService);
  private readonly sectionService = inject(SectionService);
  private readonly subtaskService = inject(SubtaskService);
  private readonly labelService = inject(LabelService);
  private readonly templateService = inject(TemplateService);
  private readonly attachmentService = inject(AttachmentService);
  private readonly toastService = inject(ToastService);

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

  subtasks: { id?: number; title: string; completed: boolean }[] = [];
  private originalSubtaskIds: number[] = [];

  labels = signal<Label[]>([]);
  selectedLabelIds: number[] = [];

  modules = signal<Module[]>([]);
  sections = signal<Section[]>([]);
  isSubmitting = signal(false);

  // Templates
  templates = signal<TaskTemplate[]>([]);
  showTemplateDropdown = signal(false);

  // Attachments
  attachments = signal<Attachment[]>([]);
  pendingFiles: File[] = [];
  isDragOver = signal(false);

  get isEditing(): boolean {
    return this.task() !== null;
  }

  ngOnInit(): void {
    this.loadModules();
    this.loadLabels();
    this.loadTemplates();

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

      // Load subtasks from task
      if (t.subtasks && t.subtasks.length > 0) {
        this.subtasks = t.subtasks.map(s => ({
          id: s.id,
          title: s.title,
          completed: s.completed,
        }));
        this.originalSubtaskIds = t.subtasks.map(s => s.id);
      }

      // Load selected labels
      if (t.labels && t.labels.length > 0) {
        this.selectedLabelIds = t.labels.map(l => l.id);
      }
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

    // Load existing attachments when editing
    const editTask = this.task();
    if (editTask && editTask.attachments) {
      this.attachments.set(editTask.attachments);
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

  loadLabels(): void {
    this.labelService.getAll().subscribe({
      next: (labels) => this.labels.set(labels),
    });
  }

  loadTemplates(): void {
    this.templateService.getAll().subscribe({
      next: (templates) => this.templates.set(templates),
    });
  }

  toggleTemplateDropdown(): void {
    this.showTemplateDropdown.update(v => !v);
  }

  applyTemplate(template: TaskTemplate): void {
    this.title = template.title;
    this.description = template.description || '';
    this.priority = template.priority;
    this.recurrenceType = template.recurrenceType || 'NONE';
    this.recurrenceInterval = template.recurrenceInterval || 1;
    this.showTemplateDropdown.set(false);
    this.toastService.show(`Template "${template.name}" applied`);
  }

  saveAsTemplate(): void {
    if (!this.title.trim()) return;
    const request = {
      name: this.title.trim(),
      title: this.title.trim(),
      description: this.description.trim(),
      priority: this.priority,
      recurrenceType: this.recurrenceType,
      recurrenceInterval: this.recurrenceInterval,
    };
    this.templateService.create(request).subscribe({
      next: () => {
        this.toastService.show('Template saved');
        this.loadTemplates();
      },
    });
  }

  // Attachment methods
  onFileSelect(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files) {
      for (let i = 0; i < input.files.length; i++) {
        this.pendingFiles.push(input.files[i]);
      }
    }
    input.value = '';
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver.set(true);
  }

  onDragLeave(): void {
    this.isDragOver.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver.set(false);
    if (event.dataTransfer?.files) {
      for (let i = 0; i < event.dataTransfer.files.length; i++) {
        this.pendingFiles.push(event.dataTransfer.files[i]);
      }
    }
  }

  removePendingFile(index: number): void {
    this.pendingFiles.splice(index, 1);
  }

  removeAttachment(attachment: Attachment): void {
    const t = this.task();
    if (t) {
      this.attachmentService.delete(t.id, attachment.id).subscribe({
        next: () => {
          this.attachments.update(list => list.filter(a => a.id !== attachment.id));
          this.toastService.show('Attachment removed');
        },
      });
    }
  }

  formatFileSize(bytes: number): string {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  toggleLabel(labelId: number): void {
    const index = this.selectedLabelIds.indexOf(labelId);
    if (index > -1) {
      this.selectedLabelIds.splice(index, 1);
    } else {
      this.selectedLabelIds.push(labelId);
    }
  }

  isLabelSelected(labelId: number): boolean {
    return this.selectedLabelIds.includes(labelId);
  }

  addSubtask(): void {
    this.subtasks.push({ title: '', completed: false });
  }

  removeSubtask(index: number): void {
    this.subtasks.splice(index, 1);
  }

  toggleSubtask(index: number): void {
    this.subtasks[index].completed = !this.subtasks[index].completed;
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
      labelIds: [...this.selectedLabelIds],
      recurrenceType: this.recurrenceType,
      recurrenceInterval: this.recurrenceInterval,
    };

    const obs = this.isEditing
      ? this.taskService.update({ id: this.task()!.id, ...request })
      : this.taskService.create(request);

    obs.subscribe({
      next: (task) => {
        this.syncSubtasks(task.id, task);
      },
      error: () => {
        this.isSubmitting.set(false);
      },
    });
  }

  private syncSubtasks(taskId: number, savedTask: Task): void {
    const validSubtasks = this.subtasks.filter(s => s.title.trim());

    if (validSubtasks.length === 0 && this.originalSubtaskIds.length === 0) {
      this.uploadPendingFiles(taskId, savedTask);
      return;
    }

    const operations: import('rxjs').Observable<any>[] = [];

    // Delete removed subtasks
    const currentIds = validSubtasks.filter(s => s.id).map(s => s.id!);
    for (const origId of this.originalSubtaskIds) {
      if (!currentIds.includes(origId)) {
        operations.push(this.subtaskService.delete(taskId, origId));
      }
    }

    // Create new subtasks
    for (const sub of validSubtasks) {
      if (!sub.id) {
        operations.push(
          this.subtaskService.create(taskId, {
            title: sub.title.trim(),
            completed: sub.completed,
          })
        );
      } else {
        // Update existing subtasks
        operations.push(
          this.subtaskService.update(taskId, sub.id, {
            title: sub.title.trim(),
            completed: sub.completed,
          })
        );
      }
    }

    if (operations.length === 0) {
      this.uploadPendingFiles(taskId, savedTask);
      return;
    }

    forkJoin(operations).subscribe({
      next: () => {
        this.uploadPendingFiles(taskId, savedTask);
      },
      error: () => {
        this.uploadPendingFiles(taskId, savedTask);
      },
    });
  }

  private uploadPendingFiles(taskId: number, savedTask: Task): void {
    if (this.pendingFiles.length === 0) {
      this.finishSave(taskId, savedTask);
      return;
    }

    const uploadOps = this.pendingFiles.map(file =>
      this.attachmentService.upload(taskId, file)
    );

    forkJoin(uploadOps).subscribe({
      next: () => this.finishSave(taskId, savedTask),
      error: () => this.finishSave(taskId, savedTask),
    });
  }

  private finishSave(taskId: number, savedTask: Task): void {
    // Re-fetch the task to get updated subtasks and attachments
    this.taskService.getById(taskId).subscribe({
      next: (updatedTask) => {
        this.isSubmitting.set(false);
        this.saved.emit(updatedTask);
      },
      error: () => {
        this.isSubmitting.set(false);
        this.saved.emit(savedTask);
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
