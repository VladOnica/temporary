import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Attachment } from '../models/task.model';

@Injectable({ providedIn: 'root' })
export class AttachmentService {
  private readonly http = inject(HttpClient);

  upload(taskId: number, file: File): Observable<Attachment> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<Attachment>(`/api/tasks/${taskId}/attachments`, formData);
  }

  getByTask(taskId: number): Observable<Attachment[]> {
    return this.http.get<Attachment[]>(`/api/tasks/${taskId}/attachments`);
  }

  download(taskId: number, attachmentId: number): Observable<Blob> {
    return this.http.get(`/api/tasks/${taskId}/attachments/${attachmentId}/download`, {
      responseType: 'blob',
    });
  }

  delete(taskId: number, attachmentId: number): Observable<void> {
    return this.http.delete<void>(`/api/tasks/${taskId}/attachments/${attachmentId}`);
  }
}
