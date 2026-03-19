export interface TaskTemplate {
  id: number;
  name: string;
  title: string;
  description: string;
  priority: number;
  recurrenceType: string;
  recurrenceInterval: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaskTemplateRequest {
  name: string;
  title: string;
  description?: string;
  priority?: number;
  recurrenceType?: string;
  recurrenceInterval?: number;
}

export interface UpdateTaskTemplateRequest extends Partial<CreateTaskTemplateRequest> {
  id: number;
}
