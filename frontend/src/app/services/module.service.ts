import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Module, CreateModuleRequest, UpdateModuleRequest } from '../models/module.model';

@Injectable({ providedIn: 'root' })
export class ModuleService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/modules';

  /** Incremented whenever modules are created, updated, or deleted. Sidebar watches this. */
  readonly changeSignal = signal(0);

  notifyChange(): void {
    this.changeSignal.update(v => v + 1);
  }

  getAll(): Observable<Module[]> {
    return this.http.get<Module[]>(this.baseUrl);
  }

  getById(id: number): Observable<Module> {
    return this.http.get<Module>(`${this.baseUrl}/${id}`);
  }

  create(request: CreateModuleRequest): Observable<Module> {
    return this.http.post<Module>(this.baseUrl, request);
  }

  update(request: UpdateModuleRequest): Observable<Module> {
    const { id, ...body } = request;
    return this.http.put<Module>(`${this.baseUrl}/${id}`, body);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
