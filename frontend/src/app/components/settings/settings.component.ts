import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { UserSettingsService } from '../../services/user-settings.service';
import { ThemeMode, DefaultView } from '../../models/user-settings.model';
import { TranslateService, Language, LANGUAGES } from '../../services/translate.service';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { EmailService } from '../../services/email.service';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss',
})
export class SettingsComponent {
  private readonly settingsService = inject(UserSettingsService);
  private readonly translateService = inject(TranslateService);
  private readonly http = inject(HttpClient);
  private readonly emailService = inject(EmailService);

  theme = this.settingsService.theme;
  defaultView = this.settingsService.defaultView;
  currentLang = this.translateService.currentLang;
  languages = LANGUAGES;

  saving = signal(false);
  importStatus = signal<'idle' | 'success' | 'error'>('idle');

  // Email integration
  notificationEmail = '';
  emailStatus = signal<string>('');
  emailConfigured = signal(false);
  sendingEmail = signal(false);

  ngOnInit(): void {
    this.emailService.checkStatus().subscribe({
      next: (status) => this.emailConfigured.set(status.configured),
      error: () => this.emailConfigured.set(false),
    });
  }

  setTheme(mode: ThemeMode): void {
    this.settingsService.setTheme(mode);
    this.persistSettings();
  }

  setDefaultView(view: DefaultView): void {
    this.settingsService.setDefaultView(view);
    this.persistSettings();
  }

  setLanguage(lang: Language): void {
    this.translateService.setLanguage(lang);
  }

  exportJson(): void {
    this.http.get('/api/data/export/json', { responseType: 'blob' }).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'tasks.json';
        a.click();
        URL.revokeObjectURL(url);
      },
    });
  }

  exportCsv(): void {
    this.http.get('/api/data/export/csv', { responseType: 'blob' }).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'tasks.csv';
        a.click();
        URL.revokeObjectURL(url);
      },
    });
  }

  importJson(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    const file = input.files[0];
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const tasks = JSON.parse(reader.result as string);
        this.http.post('/api/data/import/json', tasks).subscribe({
          next: () => {
            this.importStatus.set('success');
            setTimeout(() => this.importStatus.set('idle'), 3000);
          },
          error: () => {
            this.importStatus.set('error');
            setTimeout(() => this.importStatus.set('idle'), 3000);
          },
        });
      } catch {
        this.importStatus.set('error');
        setTimeout(() => this.importStatus.set('idle'), 3000);
      }
    };
    reader.readAsText(file);
    input.value = '';
  }

  sendDailySummary(): void {
    if (!this.notificationEmail.trim()) return;
    this.sendingEmail.set(true);
    this.emailService.sendSummary(this.notificationEmail.trim()).subscribe({
      next: () => {
        this.emailStatus.set('Daily summary sent successfully!');
        this.sendingEmail.set(false);
        setTimeout(() => this.emailStatus.set(''), 4000);
      },
      error: (err) => {
        const msg = err.error?.error || 'Failed to send daily summary. Check email configuration.';
        this.emailStatus.set('');
        this.importStatus.set('error');
        this.sendingEmail.set(false);
        setTimeout(() => this.importStatus.set('idle'), 4000);
      },
    });
  }

  private persistSettings(): void {
    this.saving.set(true);
    this.settingsService
      .update({
        theme: this.theme(),
        defaultView: this.defaultView(),
      })
      .subscribe({
        next: () => this.saving.set(false),
        error: () => this.saving.set(false),
      });
  }
}
