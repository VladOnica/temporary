import {
  Component,
  inject,
  signal,
  output,
  ElementRef,
  viewChild,
  AfterViewInit,
  OnDestroy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged, switchMap, of } from 'rxjs';
import { TaskService } from '../../services/task.service';
import { Task } from '../../models/task.model';
import { TaskItemComponent } from '../task/task-item/task-item.component';
import { TaskFormComponent } from '../task/task-form/task-form.component';
import { TranslatePipe } from '../../pipes/translate.pipe';

@Component({
  selector: 'app-search',
  standalone: true,
  imports: [CommonModule, FormsModule, TaskItemComponent, TaskFormComponent, TranslatePipe],
  templateUrl: './search.component.html',
  styleUrl: './search.component.scss',
})
export class SearchComponent implements AfterViewInit, OnDestroy {
  private readonly taskService = inject(TaskService);
  private readonly router = inject(Router);
  private readonly searchSubject = new Subject<string>();

  searchInput = viewChild<ElementRef>('searchInput');

  closed = output<void>();

  query = signal('');
  results = signal<Task[]>([]);
  isLoading = signal(false);
  hasSearched = signal(false);
  showTaskForm = signal(false);
  editingTask = signal<Task | null>(null);

  constructor() {
    this.searchSubject
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        switchMap((q) => {
          if (!q.trim()) {
            this.hasSearched.set(false);
            return of([]);
          }
          this.isLoading.set(true);
          this.hasSearched.set(true);
          return this.taskService.search(q);
        })
      )
      .subscribe({
        next: (results) => {
          this.results.set(results);
          this.isLoading.set(false);
        },
        error: () => {
          this.results.set([]);
          this.isLoading.set(false);
        },
      });
  }

  ngAfterViewInit(): void {
    setTimeout(() => {
      this.searchInput()?.nativeElement.focus();
    });
  }

  ngOnDestroy(): void {
    this.searchSubject.complete();
  }

  onQueryChange(value: string): void {
    this.query.set(value);
    this.searchSubject.next(value);
  }

  onOverlayClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('search-overlay')) {
      this.close();
    }
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      this.close();
    }
  }

  close(): void {
    this.closed.emit();
  }

  onEditTask(task: Task): void {
    this.editingTask.set(task);
    this.showTaskForm.set(true);
  }

  onTaskSaved(): void {
    this.showTaskForm.set(false);
    this.editingTask.set(null);
    // Re-run search to refresh results
    if (this.query().trim()) {
      this.searchSubject.next(this.query());
    }
  }

  onTaskUpdated(): void {
    if (this.query().trim()) {
      this.searchSubject.next(this.query());
    }
  }

  onTaskDeleted(): void {
    if (this.query().trim()) {
      this.searchSubject.next(this.query());
    }
  }
}
