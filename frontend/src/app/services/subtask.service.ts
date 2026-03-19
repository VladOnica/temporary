import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Subtask, CreateSubtaskRequest } from '../models/task.model';

@Injectable({ providedIn: 'root' })
export class SubtaskService {
  private readonly http = inject(HttpClient);

  private baseUrl(taskId: number): string {
    return `/api/tasks/${taskId}/subtasks`;
  }

  getByTask(taskId: number): Observable<Subtask[]> {
    return this.http.get<Subtask[]>(this.baseUrl(taskId));
  }

  create(taskId: number, request: CreateSubtaskRequest): Observable<Subtask> {
    return this.http.post<Subtask>(this.baseUrl(taskId), request);
  }

  update(taskId: number, id: number, request: CreateSubtaskRequest): Observable<Subtask> {
    return this.http.put<Subtask>(`${this.baseUrl(taskId)}/${id}`, request);
  }

  delete(taskId: number, id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl(taskId)}/${id}`);
  }

  toggle(taskId: number, id: number): Observable<Subtask> {
    return this.http.patch<Subtask>(`${this.baseUrl(taskId)}/${id}/toggle`, {});
  }
}
