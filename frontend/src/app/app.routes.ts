import { Routes } from '@angular/router';
import { MainLayoutComponent } from './components/layout/main-layout/main-layout.component';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () =>
      import('./components/auth/login/login.component').then(
        (m) => m.LoginComponent
      ),
  },
  {
    path: 'register',
    loadComponent: () =>
      import('./components/auth/register/register.component').then(
        (m) => m.RegisterComponent
      ),
  },
  {
    path: '',
    component: MainLayoutComponent,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'inbox', pathMatch: 'full' },
      {
        path: 'chat',
        loadComponent: () =>
          import('./components/chat-page/chat-page.component').then(
            (m) => m.ChatPageComponent
          ),
      },
      {
        path: 'inbox',
        loadComponent: () =>
          import('./components/inbox/inbox.component').then(
            (m) => m.InboxComponent
          ),
      },
      {
        path: 'today',
        loadComponent: () =>
          import('./components/today/today.component').then(
            (m) => m.TodayComponent
          ),
      },
      {
        path: 'module/:id',
        loadComponent: () =>
          import('./components/module-view/module-view.component').then(
            (m) => m.ModuleViewComponent
          ),
      },
      {
        path: 'calendar',
        loadComponent: () =>
          import('./components/calendar/calendar.component').then(
            (m) => m.CalendarComponent
          ),
      },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./components/dashboard/dashboard.component').then(
            (m) => m.DashboardComponent
          ),
      },
      {
        path: 'gantt',
        loadComponent: () =>
          import('./components/gantt/gantt.component').then(
            (m) => m.GanttComponent
          ),
      },
      {
        path: 'activity',
        loadComponent: () =>
          import('./components/activity/activity.component').then(
            (m) => m.ActivityComponent
          ),
      },
      {
        path: 'settings',
        loadComponent: () =>
          import('./components/settings/settings.component').then(
            (m) => m.SettingsComponent
          ),
      },
    ],
  },
  { path: '**', redirectTo: 'inbox' },
];
