import { Component, inject, signal, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subscription } from 'rxjs';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-toast',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './toast.component.html',
  styleUrl: './toast.component.scss',
})
export class ToastComponent implements OnInit, OnDestroy {
  private readonly toastService = inject(ToastService);
  private sub!: Subscription;
  private timeout: any;

  visible = signal(false);
  message = signal('');
  private undoCallback: (() => void) | null = null;

  get hasUndo(): boolean {
    return this.undoCallback !== null;
  }

  ngOnInit(): void {
    this.sub = this.toastService.toast$.subscribe((event) => {
      if (event) {
        this.message.set(event.message);
        this.undoCallback = event.undoFn ?? null;
        this.visible.set(true);
        clearTimeout(this.timeout);
        this.timeout = setTimeout(() => this.dismiss(), event.duration);
      } else {
        this.visible.set(false);
      }
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    clearTimeout(this.timeout);
  }

  undo(): void {
    if (this.undoCallback) {
      this.undoCallback();
    }
    this.dismiss();
  }

  dismiss(): void {
    this.visible.set(false);
    clearTimeout(this.timeout);
  }
}
