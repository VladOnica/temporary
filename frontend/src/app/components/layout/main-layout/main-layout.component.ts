import { Component, inject, signal, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { ModuleFormComponent } from '../../module/module-form/module-form.component';
import { ChatSidebarComponent } from '../../chat/chat-sidebar.component';
import { ToastComponent } from '../../toast/toast.component';
import { ModuleService } from '../../../services/module.service';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, SidebarComponent, ModuleFormComponent, ChatSidebarComponent, ToastComponent],
  templateUrl: './main-layout.component.html',
  styleUrl: './main-layout.component.scss',
})
export class MainLayoutComponent {
  @ViewChild(SidebarComponent) sidebar!: SidebarComponent;
  private readonly moduleService = inject(ModuleService);

  showModuleForm = signal(false);
  showInstallBanner = signal(false);

  private deferredPrompt: any;

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('beforeinstallprompt', (e: Event) => {
        e.preventDefault();
        this.deferredPrompt = e;
        this.showInstallBanner.set(true);
      });
    }
  }

  installPwa(): void {
    if (this.deferredPrompt) {
      this.deferredPrompt.prompt();
      this.deferredPrompt.userChoice.then(() => {
        this.showInstallBanner.set(false);
        this.deferredPrompt = null;
      });
    }
  }

  dismissInstall(): void {
    this.showInstallBanner.set(false);
  }

  onAddModule(): void {
    this.showModuleForm.set(true);
  }

  onModuleCreated(): void {
    this.showModuleForm.set(false);
    this.moduleService.notifyChange();
  }
}
