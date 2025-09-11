import axios from 'axios';

interface DashboardStats {
  totalUsers: number;
  mentors: number;
  mentees: number;
  activeProjects: number;
  sessions: number;
  userChange: number;
  mentorChange: number;
  menteeChange: number;
  projectChange: number;
  sessionChange: number;
}

const API_URL = 'http://localhost:5000/api/admin';

// Create axios instance with default config
const api = axios.create({
  baseURL: API_URL,
  timeout: 10000, // 10 seconds timeout
});

// Add request interceptor to include auth token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Add response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      // The request was made and the server responded with a status code
      console.error('API Error:', {
        status: error.response.status,
        data: error.response.data,
        url: error.config.url,
      });
    } else if (error.request) {
      // The request was made but no response was received
      console.error('API Error: No response received', {
        url: error.config.url,
      });
    } else {
      // Something happened in setting up the request
      console.error('API Error:', error.message);
    }
    return Promise.reject(error);
  }
);

// Fetch dashboard stats and normalize backend response shape to the Stats interface
const getDashboardStats = async (signal?: AbortSignal) => {
  try {
    const response = await api.get('/dashboard/stats', { signal });

    // Expected backend shape: { success: true, data: { users: {...}, projects: <number>, sessions: <number> } }
    const raw = response.data;
    const data = raw?.data || {};
    const users = data.users || {};

    const normalized: DashboardStats = {
      totalUsers: users.totalUsers ?? 0,
      mentors: users.mentors ?? 0,
      mentees: users.mentees ?? 0,
      activeProjects: users.activeProjects ?? data.projects ?? users.totalProjects ?? 0,
      sessions: data.sessions ?? 0,
      // Change deltas aren't provided by backend yet – default to 0.
      userChange: 0,
      mentorChange: 0,
      menteeChange: 0,
      projectChange: 0,
      sessionChange: 0
    };

    return normalized;
  } catch (error) {
    if (axios.isCancel(error)) {
      console.log('Request canceled:', (error as any).message);
    } else {
      console.error('Failed to fetch dashboard stats:', error);
    }
    throw error;
  }
};

const getPendingApprovals = async (signal?: AbortSignal) => {
  try {
    const response = await api.get('/pending-approvals', { signal });
    return response.data;
  } catch (error) {
    if (axios.isCancel(error)) {
      console.log('Request canceled:', error.message);
    } else {
      console.error('Failed to fetch pending approvals:', error);
    }
    throw error;
  }
};

const getRecentActivity = async (signal?: AbortSignal) => {
  try {
    const response = await api.get('/recent-activity', { signal });
    return response.data;
  } catch (error) {
    if (axios.isCancel(error)) {
      console.log('Request canceled:', error.message);
    } else {
      console.error('Failed to fetch recent activity:', error);
    }
    throw error;
  }
};

const approveUser = async (userId: string, signal?: AbortSignal) => {
  try {
    const response = await api.patch(`/approve-user/${userId}`, {}, { signal });
    return response.data;
  } catch (error) {
    if (axios.isCancel(error)) {
      console.log('Request canceled:', error.message);
    } else {
      console.error('Failed to approve user:', error);
    }
    throw error;
  }
};

export default {
  getDashboardStats,
  getPendingApprovals,
  getRecentActivity,
  approveUser,
};