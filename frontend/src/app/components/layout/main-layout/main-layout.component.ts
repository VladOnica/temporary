import { Component, signal, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { ModuleFormComponent } from '../../module/module-form/module-form.component';
import { ChatSidebarComponent } from '../../chat/chat-sidebar.component';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, SidebarComponent, ModuleFormComponent, ChatSidebarComponent],
  templateUrl: './main-layout.component.html',
  styleUrl: './main-layout.component.scss',
})
export class MainLayoutComponent {
  @ViewChild(SidebarComponent) sidebar!: SidebarComponent;

  showModuleForm = signal(false);

  onAddModule(): void {
    this.showModuleForm.set(true);
  }

  onModuleCreated(): void {
    this.showModuleForm.set(false);
    this.sidebar.loadModules();
  }

}
