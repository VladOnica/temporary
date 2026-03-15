import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap, catchError, of } from 'rxjs';

export interface AuthResponse {
  token: string;
  name: string;
  email: string;
}

export interface CurrentUser {
  name: string;
  email: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private currentUser = signal<CurrentUser | null>(null);

  isAuthenticated = computed(() => this.currentUser() !== null);
  user = this.currentUser.asReadonly();

  constructor() {
    this.loadFromStorage();
  }

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>('/api/auth/login', { email, password })
      .pipe(
        tap((res) => this.handleAuthSuccess(res))
      );
  }

  register(name: string, email: string, password: string): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>('/api/auth/register', { name, email, password })
      .pipe(
        tap((res) => this.handleAuthSuccess(res))
      );
  }

  logout(): void {
    localStorage.removeItem('dome_token');
    localStorage.removeItem('dome_user');
    this.currentUser.set(null);
    this.router.navigate(['/login']);
  }

  getToken(): string | null {
    return localStorage.getItem('dome_token');
  }

  isLoggedIn(): boolean {
    const token = this.getToken();
    if (!token) return false;

    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const expiry = payload.exp * 1000;
      return Date.now() < expiry;
    } catch {
      return false;
    }
  }

  private handleAuthSuccess(res: AuthResponse): void {
    localStorage.setItem('dome_token', res.token);
    localStorage.setItem('dome_user', JSON.stringify({ name: res.name, email: res.email }));
    this.currentUser.set({ name: res.name, email: res.email });
  }

  private loadFromStorage(): void {
    if (this.isLoggedIn()) {
      const userJson = localStorage.getItem('dome_user');
      if (userJson) {
        try {
          this.currentUser.set(JSON.parse(userJson));
        } catch {
          this.currentUser.set(null);
        }
      }
    } else {
      localStorage.removeItem('dome_token');
      localStorage.removeItem('dome_user');
    }
  }
}
