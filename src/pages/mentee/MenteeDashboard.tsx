import DashboardLayout from '@/components/DashboardLayout';
import MenteeStats from '@/components/mentee/MenteeStats';
import MenteeActiveProjects from '@/components/mentee/MenteeActiveProjects';
import MenteeUpcomingSessions from '@/components/mentee/MenteeUpcomingSessions';
import { useAuth } from '@/contexts/AuthContext';
import { useEffect, useState } from 'react';
import api from '@/services/api';

interface MenteeDashboardData {
  totalMentors: number;
  completedSessions: number;
  upcomingSessions: number;
  pendingRequests: number;
  activeMentorships: {
    id: number;
    mentor_name: string;
    mentor_title: string;
    mentor_company: string;
    status: string;
    start_date: string;
    goals: string[];
  }[];
  upcomingSessionsList: {
    id: number;
    mentor_name: string;
    session_title: string;
    scheduled_date: string;
    status: string;
  }[];
}

const MenteeDashboard = () => {
  const { user, loading: authLoading } = useAuth(); // ✅ Destructure loading
  const [dashboardData, setDashboardData] = useState<MenteeDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        console.log('Fetching dashboard data...');
  const response = await api.get('/mentee/dashboard');
  console.log('Dashboard response:', response);
  const wrapped = response.data;
  // Backend shape: { success: true, data: { ...dashboardFields } }
  const payload = wrapped?.data || wrapped; // fallback
  setDashboardData(payload as MenteeDashboardData);
      } catch (err: any) {
        console.error('Dashboard error details:', {
          status: err.response?.status,
          data: err.response?.data,
          message: err.message
        });

        if (err.response?.status === 400) {
          setError(err.response.data?.message || 'Please complete your mentee profile first');
        } else if (err.response?.status === 403) {
          setError(err.response.data?.message || 'Account not yet active. Awaiting approval.');
        } else {
          setError(err.response?.data?.message || 'Failed to load dashboard data.');
        }
      } finally {
        setLoading(false);
      }
    };

    // ✅ Only fetch after auth finishes loading and user is present
    if (!authLoading && user) {
      fetchDashboardData();
    } else if (!authLoading && !user) {
      setError('User not authenticated.');
      setLoading(false);
    }
  }, [user, authLoading]);

  if (authLoading || loading) return <div>Checking authentication...</div>;
  if (error) return <div className="text-red-600">{error}</div>;
  if (!dashboardData) return <div>No dashboard data available.</div>;

  return (
    <DashboardLayout role="mentee">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">
            Welcome back, {user?.full_name || user?.name || 'Mentee'}
          </h1>
          <p className="text-muted-foreground">
            Here's what's happening with your mentorship journey.
          </p>
        </div>

        <MenteeStats 
          totalMentors={dashboardData.totalMentors}
          completedSessions={dashboardData.completedSessions}
          upcomingSessions={dashboardData.upcomingSessions}
          pendingRequests={dashboardData.pendingRequests}
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <MenteeActiveProjects mentorships={dashboardData.activeMentorships} />
          <MenteeUpcomingSessions sessions={dashboardData.upcomingSessionsList} />
        </div>
      </div>
    </DashboardLayout>
  );
};

export default MenteeDashboard;
