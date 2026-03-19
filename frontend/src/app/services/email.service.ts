import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Task } from '../models/task.model';

export interface EmailStatusResponse {
  configured: boolean;
}

@Injectable({ providedIn: 'root' })
export class EmailService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/email';

  checkStatus(): Observable<EmailStatusResponse> {
    return this.http.get<EmailStatusResponse>(`${this.baseUrl}/status`);
  }

  sendReminder(taskId: number, email: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/send-reminder`, { taskId, email });
  }

  sendSummary(email: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/send-summary`, { email });
  }

  createFromEmail(subject: string, body: string): Observable<Task> {
    return this.http.post<Task>(`${this.baseUrl}/create-from-email`, { subject, body });
  }
}
