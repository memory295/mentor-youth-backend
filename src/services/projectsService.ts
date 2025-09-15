import api from './api';

export interface ProjectPayload {
  title: string;
  description: string;
  skills_required?: string[];
  duration?: string;
  project_type?: string;
  contact_info?: string;
}

export interface ProjectParticipant {
  id: number;
  project_id: number;
  student_id: number;
  status: 'applied' | 'accepted' | 'rejected';
  joined_at: string | null;
  full_name?: string;
  email?: string;
}

export interface Project extends ProjectPayload {
  id?: number;
  project_id?: number;
  status: 'pending'|'approved'|'rejected'|'active';
  created_by: number;
  created_at: string;
  updated_at: string;
  participants?: ProjectParticipant[];
}

export const ProjectsService = {
  create: async (payload: ProjectPayload) => {
    const { data } = await api.post('/projects', payload);
    return data.data as Project;
  },
  listApproved: async (params?: { type?: string }) => {
    const { data } = await api.get('/projects', { params });
    return data.data as Project[];
  },
  listPending: async () => {
    const { data } = await api.get('/projects/pending');
    return data.data as Project[];
    },
  approve: async (id: number) => {
    const { data } = await api.put(`/projects/${id}/approve`);
    return data.data as Project;
  },
  reject: async (id: number) => {
    const { data } = await api.put(`/projects/${id}/reject`);
    return data.data as Project;
  },
  get: async (id: number) => {
    const { data } = await api.get(`/projects/${id}`);
    return data.data as Project;
  },
  join: async (id: number) => {
    const { data } = await api.post(`/projects/${id}/join`);
    return data.data;
  },
  acceptParticipant: async (projectId: number, userId: number) => {
    const { data } = await api.put(`/projects/${projectId}/participants/${userId}`, { status: 'accepted' });
    return data.data;
  },
  rejectParticipant: async (projectId: number, userId: number) => {
    const { data } = await api.put(`/projects/${projectId}/participants/${userId}`, { status: 'rejected' });
    return data.data;
  },
  myProjects: async () => {
    const { data } = await api.get('/projects/me/list');
    return data.data as Project[];
  }
};
