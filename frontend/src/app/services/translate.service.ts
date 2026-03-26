import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';

export type Language = 'ro' | 'en' | 'ru';

export interface LanguageOption {
  code: Language;
  name: string;
  nativeName: string;
}

export const LANGUAGES: LanguageOption[] = [
  { code: 'ro', name: 'Romanian', nativeName: 'Română' },
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'ru', name: 'Russian', nativeName: 'Русский' },
];

@Injectable({ providedIn: 'root' })
export class TranslateService {
  private readonly http = inject(HttpClient);
  private translations: Record<string, any> = {};

  readonly currentLang = signal<Language>('ro');
  readonly version = signal(0);

  constructor() {
    const saved = localStorage.getItem('language') as Language;
    const lang = saved && ['ro', 'en', 'ru'].includes(saved) ? saved : 'ro';
    this.currentLang.set(lang);
    this.loadTranslations(lang);
  }

  setLanguage(lang: Language): void {
    this.currentLang.set(lang);
    localStorage.setItem('language', lang);
    this.loadTranslations(lang);
  }

  get(key: string): string {
    // Read version signal to trigger change detection when translations load
    this.version();
    const parts = key.split('.');
    let value: any = this.translations;
    for (const part of parts) {
      if (value && typeof value === 'object' && part in value) {
        value = value[part];
      } else {
        return key;
      }
    }
    return typeof value === 'string' ? value : key;
  }

  private loadTranslations(lang: Language): void {
    this.http.get<Record<string, any>>(`/assets/i18n/${lang}.json`, {
      headers: new HttpHeaders({ 'Cache-Control': 'no-cache' }),
    }).subscribe({
      next: (data) => {
        this.translations = data;
        this.version.update((v) => v + 1);
      },
      error: () => {
        console.warn(`Failed to load translations for ${lang}`);
      },
    });
  }
}
