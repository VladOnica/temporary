import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { TaskTemplate, CreateTaskTemplateRequest, UpdateTaskTemplateRequest } from '../models/template.model';
import { Task } from '../models/task.model';

@Injectable({ providedIn: 'root' })
export class TemplateService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/templates';

  getAll(): Observable<TaskTemplate[]> {
    return this.http.get<TaskTemplate[]>(this.baseUrl);
  }

  getById(id: number): Observable<TaskTemplate> {
    return this.http.get<TaskTemplate>(`${this.baseUrl}/${id}`);
  }

  create(request: CreateTaskTemplateRequest): Observable<TaskTemplate> {
    return this.http.post<TaskTemplate>(this.baseUrl, request);
  }

  update(id: number, request: Partial<CreateTaskTemplateRequest>): Observable<TaskTemplate> {
    return this.http.put<TaskTemplate>(`${this.baseUrl}/${id}`, request);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  apply(templateId: number, moduleId?: number | null, sectionId?: number | null): Observable<Task> {
    let params = new HttpParams();
    if (moduleId != null) {
      params = params.set('moduleId', String(moduleId));
    }
    if (sectionId != null) {
      params = params.set('sectionId', String(sectionId));
    }
    return this.http.post<Task>(`${this.baseUrl}/${templateId}/apply`, null, { params });
  }
}
