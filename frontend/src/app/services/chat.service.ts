import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  createdTask?: any;
  createdTasks?: any[];
  updatedTasks?: any[];
  deletedTaskIds?: number[];
  imageUrl?: string;
  timestamp: Date;
}

export interface ChatResponse {
  message: string;
  createdTask?: any;
  createdTasks?: any[];
  updatedTasks?: any[];
  deletedTaskIds?: number[];
}

@Injectable({ providedIn: 'root' })
export class ChatService {
  private readonly http = inject(HttpClient);

  send(message: string): Observable<ChatResponse> {
    return this.http.post<ChatResponse>('/api/chat', { message });
  }

  sendWithImage(message: string, image: File): Observable<ChatResponse> {
    const formData = new FormData();
    formData.append('message', message);
    formData.append('image', image);
    return this.http.post<ChatResponse>('/api/chat/with-image', formData);
  }
}
