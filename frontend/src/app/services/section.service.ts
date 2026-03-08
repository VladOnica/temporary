import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Section, CreateSectionRequest, UpdateSectionRequest } from '../models/section.model';

@Injectable({ providedIn: 'root' })
export class SectionService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/sections';

  getAll(): Observable<Section[]> {
    return this.http.get<Section[]>(this.baseUrl);
  }

  getById(id: number): Observable<Section> {
    return this.http.get<Section>(`${this.baseUrl}/${id}`);
  }

  getByProject(projectId: number): Observable<Section[]> {
    return this.http.get<Section[]>(`/api/projects/${projectId}/sections`);
  }

  getInbox(): Observable<Section[]> {
    return this.http.get<Section[]>('/api/inbox/sections');
  }

  create(request: CreateSectionRequest): Observable<Section> {
    return this.http.post<Section>(this.baseUrl, request);
  }

  update(request: UpdateSectionRequest): Observable<Section> {
    const { id, ...body } = request;
    return this.http.put<Section>(`${this.baseUrl}/${id}`, body);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
