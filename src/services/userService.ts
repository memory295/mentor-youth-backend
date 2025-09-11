import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  timeout: 10000
});

api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

interface UserRecord {
  id: number;
  full_name: string;
  email: string;
  role: 'admin' | 'mentor' | 'mentee';
  status: 'active' | 'pending' | 'suspended';
  created_at: string;
}

interface PaginatedUsersResponse {
  users: UserRecord[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
}

const list = async (params: { page?: number; limit?: number; role?: string; status?: string; search?: string } = {}) => {
  const { data } = await api.get('/users', { params });
  // backend success wrapper: { success, data: { users, pagination } }
  return data.data as PaginatedUsersResponse;
};

const updateRole = async (id: number, role: string) => {
  const { data } = await api.patch(`/users/${id}/role`, { role });
  return data.data;
};

const updateStatus = async (id: number, status: string) => {
  const { data } = await api.patch(`/users/${id}/status`, { status });
  return data.data;
};

const remove = async (id: number) => {
  const { data } = await api.delete(`/users/${id}`);
  return data.data;
};

export default { list, updateRole, updateStatus, remove };