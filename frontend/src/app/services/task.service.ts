import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Task, CreateTaskRequest, UpdateTaskRequest } from '../models/task.model';

export interface FilterParams {
  completed?: boolean;
  priority?: number;
  sortBy?: string;
  sortDir?: string;
}

@Injectable({ providedIn: 'root' })
export class TaskService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/tasks';

  getAll(): Observable<Task[]> {
    return this.http.get<Task[]>(this.baseUrl);
  }

  getById(id: number): Observable<Task> {
    return this.http.get<Task>(`${this.baseUrl}/${id}`);
  }

  getByModule(moduleId: number): Observable<Task[]> {
    return this.http.get<Task[]>(`/api/modules/${moduleId}/tasks`);
  }

  getInbox(): Observable<Task[]> {
    return this.http.get<Task[]>('/api/inbox/tasks');
  }

  create(request: CreateTaskRequest): Observable<Task> {
    return this.http.post<Task>(this.baseUrl, request);
  }

  update(request: UpdateTaskRequest): Observable<Task> {
    const { id, ...body } = request;
    return this.http.put<Task>(`${this.baseUrl}/${id}`, body);
  }

  toggle(id: number): Observable<Task> {
    return this.http.patch<Task>(`${this.baseUrl}/${id}/toggle`, {});
  }

  getByDateRange(start: string, end: string): Observable<Task[]> {
    return this.http.get<Task[]>(
      `${this.baseUrl}/calendar?start=${start}&end=${end}`
    );
  }

  getToday(): Observable<Task[]> {
    return this.http.get<Task[]>(`${this.baseUrl}/today`);
  }

  search(query: string): Observable<Task[]> {
    return this.http.get<Task[]>(`${this.baseUrl}/search?q=${encodeURIComponent(query)}`);
  }

  getFiltered(params: FilterParams): Observable<Task[]> {
    let httpParams = new HttpParams();
    if (params.completed !== undefined) {
      httpParams = httpParams.set('completed', String(params.completed));
    }
    if (params.priority !== undefined) {
      httpParams = httpParams.set('priority', String(params.priority));
    }
    if (params.sortBy) {
      httpParams = httpParams.set('sortBy', params.sortBy);
    }
    if (params.sortDir) {
      httpParams = httpParams.set('sortDir', params.sortDir);
    }
    return this.http.get<Task[]>(`${this.baseUrl}/filtered`, { params: httpParams });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  bulkComplete(ids: number[]): Observable<Task[]> {
    return this.http.post<Task[]>(`${this.baseUrl}/bulk/complete`, { taskIds: ids });
  }

  bulkDelete(ids: number[]): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/bulk/delete`, { taskIds: ids });
  }

  bulkMove(ids: number[], moduleId: number | null, sectionId: number | null): Observable<Task[]> {
    return this.http.post<Task[]>(`${this.baseUrl}/bulk/move`, { taskIds: ids, moduleId, sectionId });
  }
}
