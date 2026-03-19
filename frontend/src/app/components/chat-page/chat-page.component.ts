import {
  Component,
  inject,
  signal,
  ElementRef,
  ViewChild,
  AfterViewChecked,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ChatService, ChatMessage } from '../../services/chat.service';
import { TranslateService } from '../../services/translate.service';
import { TranslatePipe } from '../../pipes/translate.pipe';

@Component({
  selector: 'app-chat-page',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe],
  templateUrl: './chat-page.component.html',
  styleUrl: './chat-page.component.scss',
})
export class ChatPageComponent implements AfterViewChecked {
  private readonly chatService = inject(ChatService);
  readonly t = inject(TranslateService);

  @ViewChild('messagesContainer') private messagesContainer!: ElementRef;
  @ViewChild('messageInput') private messageInput!: ElementRef;
  @ViewChild('fileInput') private fileInput!: ElementRef;

  messages = signal<ChatMessage[]>([]);
  inputText = '';
  isLoading = signal(false);
  selectedImage = signal<File | null>(null);
  imagePreviewUrl = signal<string | null>(null);
  private shouldScroll = false;

  ngAfterViewChecked(): void {
    if (this.shouldScroll) {
      this.scrollToBottom();
      this.shouldScroll = false;
    }
  }

  onImageSelect(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      this.selectedImage.set(file);

      const reader = new FileReader();
      reader.onload = (e) => {
        this.imagePreviewUrl.set(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
    input.value = '';
  }

  removeImage(): void {
    this.selectedImage.set(null);
    this.imagePreviewUrl.set(null);
  }

  triggerFileInput(): void {
    this.fileInput?.nativeElement?.click();
  }

  sendMessage(): void {
    const text = this.inputText.trim();
    const image = this.selectedImage();
    if ((!text && !image) || this.isLoading()) return;

    const messageText = text || 'What is in this image?';

    const userMsg: ChatMessage = {
      role: 'user',
      content: messageText,
      imageUrl: this.imagePreviewUrl() || undefined,
      timestamp: new Date(),
    };

    this.messages.update((msgs) => [...msgs, userMsg]);
    this.inputText = '';
    this.isLoading.set(true);
    this.shouldScroll = true;

    const request$ = image
      ? this.chatService.sendWithImage(messageText, image)
      : this.chatService.send(messageText);

    this.selectedImage.set(null);
    this.imagePreviewUrl.set(null);

    request$.subscribe({
      next: (response) => {
        const assistantMsg: ChatMessage = {
          role: 'assistant',
          content: response.message,
          createdTask: response.createdTask,
          createdTasks: response.createdTasks,
          updatedTasks: response.updatedTasks,
          deletedTaskIds: response.deletedTaskIds,
          timestamp: new Date(),
        };
        this.messages.update((msgs) => [...msgs, assistantMsg]);
        this.isLoading.set(false);
        this.shouldScroll = true;
      },
      error: () => {
        const errorMsg: ChatMessage = {
          role: 'assistant',
          content: 'Sorry, something went wrong. Please try again.',
          timestamp: new Date(),
        };
        this.messages.update((msgs) => [...msgs, errorMsg]);
        this.isLoading.set(false);
        this.shouldScroll = true;
      },
    });
  }

  onKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendMessage();
    }
  }

  useSuggestion(text: string): void {
    this.inputText = text;
    this.sendMessage();
  }

  formatTime(date: Date): string {
    return new Date(date).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  formatTaskDate(dueDate: string): string {
    if (!dueDate) return '';
    const date = new Date(dueDate);
    const hasTime = dueDate.includes('T') && !dueDate.includes('T00:00:00');
    const dateStr = date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
    if (hasTime) {
      const timeStr = date.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
      return `${dateStr} at ${timeStr}`;
    }
    return dateStr;
  }

  getPriorityLabel(priority: number): string {
    switch (priority) {
      case 1: return 'Urgent';
      case 2: return 'High';
      case 3: return 'Medium';
      default: return '';
    }
  }

  getPriorityClass(priority: number): string {
    switch (priority) {
      case 1: return 'priority-urgent';
      case 2: return 'priority-high';
      case 3: return 'priority-medium';
      default: return '';
    }
  }

  private scrollToBottom(): void {
    try {
      const el = this.messagesContainer?.nativeElement;
      if (el) {
        el.scrollTop = el.scrollHeight;
      }
    } catch (_) {}
  }
}
