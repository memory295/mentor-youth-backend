// src/contexts/AuthContext.tsx
import { createContext, useContext, ReactNode, useState, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import api from '@/services/api';

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  profile_picture?: string;
  full_name?: string;
  token?: string;
}

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  isAuthenticated: boolean;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  useEffect(() => {
  const initializeAuth = async () => {
    const token = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');

    try {
      if (token && storedUser) {
        const user = JSON.parse(storedUser);
        setUser({
          ...user,
          token,
          full_name: user.full_name || user.name
        });
        return;
      }

      if (token) {
        const { data } = await api.get('/auth/me', {
          headers: { Authorization: `Bearer ${token}` }
        });

        const user = data.user || data;
        setUser({
          ...user,
          token,
          full_name: user.full_name || user.name
        });
        localStorage.setItem('user', JSON.stringify(user)); // Save for next time
      }
    } catch (error) {
      console.error('Auth init error:', error);
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    } finally {
      setLoading(false);
    }
  };

  initializeAuth();
}, []);



  const login = async (email: string, password: string) => {
    try {
      const { data } = await api.post('/auth/login', { email, password });
      
      // Handle both nested and direct response formats
      const responseData = data.data || data;
      
      localStorage.setItem('token', responseData.token);
      setUser({ 
        ...responseData.user, 
        token: responseData.token,
        full_name: responseData.user.full_name || responseData.user.name
      });
      navigate('/dashboard');
    } catch (error) {
      throw error;
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('authToken'); // cleanup legacy key if present
    try { queryClient.clear(); } catch {}
    setUser(null);
    navigate('/login');
  };

  const value = {
    user,
    login,
    logout,
    isAuthenticated: !!user,
    loading
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// src/contexts/AuthContext.tsx
export { AuthContext }; // Add this line at the end of the file