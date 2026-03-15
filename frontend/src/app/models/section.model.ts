export interface Section {
  id: number;
  name: string;
  position: number;
  moduleId: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSectionRequest {
  name: string;
  position?: number;
  moduleId?: number | null;
}

export interface UpdateSectionRequest extends Partial<CreateSectionRequest> {
  id: number;
}
