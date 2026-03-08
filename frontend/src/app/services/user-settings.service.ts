import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { UserSettings, UpdateUserSettingsRequest, ThemeMode, DefaultView } from '../models/user-settings.model';

@Injectable({ providedIn: 'root' })
export class UserSettingsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/settings';

  readonly theme = signal<ThemeMode>('light');
  readonly defaultView = signal<DefaultView>('list');

  constructor() {
    const savedTheme = localStorage.getItem('theme') as ThemeMode;
    if (savedTheme) {
      this.theme.set(savedTheme);
      this.applyTheme(savedTheme);
    }

    const savedView = localStorage.getItem('defaultView') as DefaultView;
    if (savedView) {
      this.defaultView.set(savedView);
    }
  }

  get(): Observable<UserSettings> {
    return this.http.get<UserSettings>(this.baseUrl).pipe(
      tap((settings) => {
        this.theme.set(settings.theme);
        this.defaultView.set(settings.defaultView);
        this.applyTheme(settings.theme);
        localStorage.setItem('theme', settings.theme);
        localStorage.setItem('defaultView', settings.defaultView);
      })
    );
  }

  update(request: UpdateUserSettingsRequest): Observable<UserSettings> {
    return this.http.put<UserSettings>(this.baseUrl, request).pipe(
      tap((settings) => {
        if (settings.theme) {
          this.theme.set(settings.theme);
          this.applyTheme(settings.theme);
          localStorage.setItem('theme', settings.theme);
        }
        if (settings.defaultView) {
          this.defaultView.set(settings.defaultView);
          localStorage.setItem('defaultView', settings.defaultView);
        }
      })
    );
  }

  setTheme(mode: ThemeMode): void {
    this.theme.set(mode);
    this.applyTheme(mode);
    localStorage.setItem('theme', mode);
  }

  setDefaultView(view: DefaultView): void {
    this.defaultView.set(view);
    localStorage.setItem('defaultView', view);
  }

  private applyTheme(mode: ThemeMode): void {
    document.documentElement.setAttribute('data-theme', mode);
  }
}
