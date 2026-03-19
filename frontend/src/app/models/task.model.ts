import { Label } from './label.model';

export interface Subtask {
  id: number;
  title: string;
  completed: boolean;
  position: number;
  createdAt: string;
}

export interface CreateSubtaskRequest {
  title: string;
  completed?: boolean;
}

export interface Attachment {
  id: number;
  fileName: string;
  fileType: string;
  fileSize: number;
  taskId: number;
  createdAt: string;
}

export interface Task {
  id: number;
  title: string;
  description: string;
  completed: boolean;
  priority: number; // 1=urgent, 2=high, 3=medium, 4=none
  dueDate: string | null;
  position: number;
  moduleId: number | null;
  moduleName: string | null;
  sectionId: number | null;
  sectionName: string | null;
  labels: Label[];
  subtasks: Subtask[];
  attachments: Attachment[];
  recurrenceType: string;
  recurrenceInterval: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaskRequest {
  title: string;
  description?: string;
  completed?: boolean;
  priority?: number;
  dueDate?: string | null;
  position?: number;
  moduleId?: number | null;
  sectionId?: number | null;
  labelIds?: number[];
  recurrenceType?: string;
  recurrenceInterval?: number;
}

export interface UpdateTaskRequest {
  id: number;
  title?: string;
  description?: string;
  completed?: boolean;
  priority?: number;
  dueDate?: string | null;
  position?: number;
  moduleId?: number | null;
  sectionId?: number | null;
  labelIds?: number[];
  recurrenceType?: string;
  recurrenceInterval?: number;
}
