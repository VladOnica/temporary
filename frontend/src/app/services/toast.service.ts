import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface ToastEvent {
  message: string;
  undoFn?: () => void;
  duration: number;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly toastSubject = new BehaviorSubject<ToastEvent | null>(null);
  readonly toast$ = this.toastSubject.asObservable();

  show(message: string, undoFn?: () => void, duration = 5000): void {
    this.toastSubject.next({ message, undoFn, duration });
  }

  dismiss(): void {
    this.toastSubject.next(null);
  }
}
