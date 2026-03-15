import { Component, inject, OnInit, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { TranslatePipe } from '../../pipes/translate.pipe';

export interface ActivityLog {
  id: number;
  action: string;
  entityType: string;
  entityId: number;
  entityTitle: string;
  details: string | null;
  createdAt: string;
}

@Component({
  selector: 'app-activity',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  templateUrl: './activity.component.html',
  styleUrl: './activity.component.scss',
})
export class ActivityComponent implements OnInit, OnDestroy {
  private readonly http = inject(HttpClient);

  activities = signal<ActivityLog[]>([]);
  private refreshInterval: ReturnType<typeof setInterval> | null = null;

  ngOnInit(): void {
    this.loadActivity();
    this.refreshInterval = setInterval(() => this.loadActivity(), 30000);
  }

  ngOnDestroy(): void {
    if (this.refreshInterval) {
      clearInterval(this.refreshInterval);
    }
  }

  loadActivity(): void {
    this.http.get<ActivityLog[]>('/api/activity').subscribe({
      next: (data) => this.activities.set(data),
      error: () => this.activities.set([]),
    });
  }

  getActionKey(action: string): string {
    return `activity.${action.toLowerCase()}`;
  }

  getEntityKey(entityType: string): string {
    return `activity.${entityType.toLowerCase()}`;
  }

  getRelativeTime(dateStr: string): string {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMin < 1) return 'activity.just_now';
    if (diffMin < 60) return '';
    if (diffHours < 24) return '';
    return '';
  }

  getRelativeTimeValue(dateStr: string): string {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMin < 1) return '';
    if (diffMin < 60) return `${diffMin}`;
    if (diffHours < 24) return `${diffHours}`;
    return `${diffDays}`;
  }

  getRelativeTimeUnit(dateStr: string): string {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);

    if (diffMin < 1) return 'activity.just_now';
    if (diffMin < 60) return 'activity.minutes_ago';
    if (diffHours < 24) return 'activity.hours_ago';
    return 'activity.days_ago';
  }

  isJustNow(dateStr: string): boolean {
    const date = new Date(dateStr);
    const now = new Date();
    return now.getTime() - date.getTime() < 60000;
  }
}
