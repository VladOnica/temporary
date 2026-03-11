import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UserSettingsService } from '../../services/user-settings.service';
import { ThemeMode, DefaultView } from '../../models/user-settings.model';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss',
})
export class SettingsComponent {
  private readonly settingsService = inject(UserSettingsService);

  theme = this.settingsService.theme;
  defaultView = this.settingsService.defaultView;

  saving = signal(false);

  setTheme(mode: ThemeMode): void {
    this.settingsService.setTheme(mode);
    this.persistSettings();
  }

  setDefaultView(view: DefaultView): void {
    this.settingsService.setDefaultView(view);
    this.persistSettings();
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
