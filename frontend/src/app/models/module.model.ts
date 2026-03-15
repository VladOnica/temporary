export interface Module {
  id: number;
  name: string;
  color: string;
  icon: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateModuleRequest {
  name: string;
  color?: string;
  icon?: string;
}

export interface UpdateModuleRequest extends Partial<CreateModuleRequest> {
  id: number;
}
