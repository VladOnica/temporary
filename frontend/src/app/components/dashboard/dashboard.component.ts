import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { DashboardService } from '../../services/dashboard.service';
import { Dashboard } from '../../models/dashboard.model';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { TranslateService } from '../../services/translate.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, DecimalPipe, TranslatePipe],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent implements OnInit {
  private readonly dashboardService = inject(DashboardService);
  private readonly translate = inject(TranslateService);

  data = signal<Dashboard>({
    totalTasks: 0,
    completedTasks: 0,
    activeTasks: 0,
    overdueTasks: 0,
    completionRate: 0,
    todayTasks: 0,
    upcomingTasks: 0,
    tasksByPriority: { urgent: 0, high: 0, medium: 0, none: 0 },
    tasksByModule: [],
    completionHistory: [],
    currentStreak: 0,
    bestStreak: 0,
  });

  loading = signal(true);

  // Progress ring: circumference = 2 * PI * r = 2 * 3.14159 * 52 ≈ 326.73
  readonly circumference = 2 * Math.PI * 52;

  progressOffset = computed(() => {
    const rate = this.data().completionRate;
    return this.circumference - (rate / 100) * this.circumference;
  });

  priorityEntries = computed(() => {
    this.translate.version();
    const p = this.data().tasksByPriority;
    const total = (p.urgent || 0) + (p.high || 0) + (p.medium || 0) + (p.none || 0);
    return [
      { key: 'urgent', label: this.translate.get('priority.urgent'), count: p.urgent || 0, percent: total > 0 ? ((p.urgent || 0) / total) * 100 : 0 },
      { key: 'high', label: this.translate.get('priority.high'), count: p.high || 0, percent: total > 0 ? ((p.high || 0) / total) * 100 : 0 },
      { key: 'medium', label: this.translate.get('priority.medium'), count: p.medium || 0, percent: total > 0 ? ((p.medium || 0) / total) * 100 : 0 },
      { key: 'none', label: this.translate.get('priority.none'), count: p.none || 0, percent: total > 0 ? ((p.none || 0) / total) * 100 : 0 },
    ];
  });

  barScale = computed(() => {
    const history = this.data().completionHistory;
    const maxVal = Math.max(
      ...history.map((d) => Math.max(d.created, d.completed)),
      1
    );
    return 120 / maxVal;
  });

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {
    this.loading.set(true);
    this.dashboardService.getDashboard().subscribe({
      next: (dashboard) => {
        this.data.set(dashboard);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }
}
