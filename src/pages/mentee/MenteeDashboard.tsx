import DashboardLayout from '@/components/DashboardLayout';
import MenteeStats from '@/components/mentee/MenteeStats';
import MenteeActiveProjects from '@/components/mentee/MenteeActiveProjects';
import MenteeUpcomingSessions from '@/components/mentee/MenteeUpcomingSessions';
import { useAuth } from '@/contexts/AuthContext';
import { useEffect, useState } from 'react';
import api from '@/services/api';
import { useQuery } from '@tanstack/react-query';
import { ProjectsService } from '@/services/projectsService';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';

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

  // Fetch a few approved projects for quick access
  const { data: approvedProjects } = useQuery({
    queryKey: ['projects', 'approved', 'dashboard'],
    queryFn: () => ProjectsService.listApproved({}),
    staleTime: 60_000
  });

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

        {/* Available Projects preview */}
        <div className="mt-6">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-xl font-semibold">Available Projects</h2>
            <Link to="/projects"><Button variant="outline" size="sm">Browse all</Button></Link>
          </div>
          {!approvedProjects || approvedProjects.length === 0 ? (
            <div className="text-muted-foreground text-sm">No approved projects available right now. Check back soon.</div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {approvedProjects.slice(0, 3).map((p) => {
                const pid = (p as any).id ?? (p as any).project_id;
                return (
                  <Card key={pid}>
                    <CardHeader>
                      <CardTitle className="text-base line-clamp-2">{p.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground line-clamp-3 mb-3">{p.description}</p>
                      <Link to={`/projects/${pid}`}><Button size="sm">View details</Button></Link>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default MenteeDashboard;
