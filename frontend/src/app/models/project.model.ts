export interface Project {
  id: number;
  name: string;
  color: string;
  icon: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProjectRequest {
  name: string;
  color?: string;
  icon?: string;
}

export interface UpdateProjectRequest extends Partial<CreateProjectRequest> {
  id: number;
}
