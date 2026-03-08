import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Label, CreateLabelRequest, UpdateLabelRequest } from '../models/label.model';

@Injectable({ providedIn: 'root' })
export class LabelService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/labels';

  getAll(): Observable<Label[]> {
    return this.http.get<Label[]>(this.baseUrl);
  }

  getById(id: number): Observable<Label> {
    return this.http.get<Label>(`${this.baseUrl}/${id}`);
  }

  create(request: CreateLabelRequest): Observable<Label> {
    return this.http.post<Label>(this.baseUrl, request);
  }

  update(request: UpdateLabelRequest): Observable<Label> {
    const { id, ...body } = request;
    return this.http.put<Label>(`${this.baseUrl}/${id}`, body);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
