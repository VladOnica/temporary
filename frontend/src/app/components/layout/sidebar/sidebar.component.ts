import { Component, inject, OnInit, signal, output, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ModuleService } from '../../../services/module.service';
import { AuthService } from '../../../services/auth.service';
import { Module } from '../../../models/module.model';
import { TranslatePipe } from '../../../pipes/translate.pipe';
import { SearchComponent } from '../../search/search.component';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslatePipe, SearchComponent],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss',
})
export class SidebarComponent implements OnInit {
  private readonly moduleService = inject(ModuleService);
  readonly authService = inject(AuthService);
  modules = signal<Module[]>([]);
  modulesExpanded = signal(true);
  showSearch = signal(false);

  addModuleClicked = output<void>();

  constructor() {
    effect(() => {
      this.moduleService.changeSignal();
      this.loadModules();
    });
  }

  ngOnInit(): void {
    this.loadModules();
  }

  loadModules(): void {
    this.moduleService.getAll().subscribe({
      next: (modules) => this.modules.set(modules),
      error: () => this.modules.set([]),
    });
  }

  toggleModules(): void {
    this.modulesExpanded.update((v) => !v);
  }

  onAddModule(event: Event): void {
    event.stopPropagation();
    this.addModuleClicked.emit();
  }

  toggleSearch(): void {
    this.showSearch.update((v) => !v);
  }

  onLogout(): void {
    this.authService.logout();
  }
}
