
import DashboardLayout from '@/components/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar, Users, MessageSquare, Book } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useEffect, useState } from 'react';
import api from '@/services/api';

interface MentorDashboardData {
  activeMentees: number;
  activeProjects: number;
  upcomingSessions: number;
  unreadMessages: number;
  recentActivities: Array<{
    mentee_name: string;
    action: string;
    project: string;
    time: string;
  }>;
  upcomingSessions_list: Array<{
    mentee_name: string;
    topic: string;
    scheduled_date: string;
    duration: string;
  }>;
}

const MentorDashboard = () => {
  const { user, loading: authLoading } = useAuth();
  const [dashboardData, setDashboardData] = useState<MentorDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const response = await api.get('/mentors/dashboard');
        // Handle both nested and direct response formats
        const dashboardData = response.data.data || response.data;
        setDashboardData(dashboardData);
      } catch (err: any) {
        console.error('Dashboard error:', err);
        setError(err.response?.data?.message || 'Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };

    if (!authLoading && user) {
      fetchDashboardData();
    } else if (!authLoading && !user) {
      setError('User not authenticated.');
      setLoading(false);
    }
  }, [user, authLoading]);

  if (authLoading || loading) return <div>Loading dashboard...</div>;
  if (error) return <div className="text-red-600">{error}</div>;
  if (!dashboardData) return <div>No dashboard data available.</div>;

  return (
    <DashboardLayout role="mentor">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Welcome back, {user?.full_name || user?.name || 'Mentor'}</h1>
          <p className="text-muted-foreground">Here's what's happening with your mentees and projects.</p>
        </div>
        
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardContent className="p-6 flex flex-row items-center space-x-4">
              <div className="p-2 bg-primary/10 rounded-full">
                <Users className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Active Mentees</p>
                <h3 className="text-2xl font-bold">{dashboardData.activeMentees}</h3>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 flex flex-row items-center space-x-4">
              <div className="p-2 bg-must-teal/10 rounded-full">
                <Book className="h-6 w-6 text-must-teal" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Active Projects</p>
                <h3 className="text-2xl font-bold">{dashboardData.activeProjects}</h3>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 flex flex-row items-center space-x-4">
              <div className="p-2 bg-must-blue/10 rounded-full">
                <Calendar className="h-6 w-6 text-must-blue" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Upcoming Sessions</p>
                <h3 className="text-2xl font-bold">{dashboardData.upcomingSessions}</h3>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 flex flex-row items-center space-x-4">
              <div className="p-2 bg-must-blue-dark/10 rounded-full">
                <MessageSquare className="h-6 w-6 text-must-blue-dark" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Unread Messages</p>
                <h3 className="text-2xl font-bold">{dashboardData.unreadMessages}</h3>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Mentee Activity */}
        <Card className="col-span-1 lg:col-span-2 xl:col-span-3">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Mentee Activity</CardTitle>
              <CardDescription>Stay updated with your mentees' progress</CardDescription>
            </div>
            <Button variant="outline" asChild>
              <Link to="/mentor/mentees">View All Mentees</Link>
            </Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {dashboardData.recentActivities.map((activity, index) => (
                <div key={index} className="flex items-center space-x-4 p-3 rounded-md hover:bg-muted/50 transition-colors">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center font-semibold">
                    {activity.mentee_name.split(" ").map(n => n[0]).join("")}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      <span className="font-semibold">{activity.mentee_name}</span> {activity.action}{' '}
                      <span className="font-semibold text-must-blue">{activity.project}</span>
                    </p>
                    <p className="text-xs text-muted-foreground">{activity.time}</p>
                  </div>
                  <Button variant="ghost" size="sm">View</Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Upcoming Sessions */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Upcoming Sessions</CardTitle>
              <CardDescription>Your scheduled mentorship sessions</CardDescription>
            </div>
            <Button variant="outline" asChild>
              <Link to="/mentor/sessions">View Calendar</Link>
            </Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {dashboardData.upcomingSessions_list.map((session, index) => (
                <div key={index} className="flex items-center space-x-4 p-3 rounded-md hover:bg-muted/50 transition-colors">
                  <div className="flex-shrink-0">
                    <Calendar className="h-10 w-10 text-must-blue" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      <span className="font-semibold">{session.mentee_name}</span>: {session.topic}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {session.scheduled_date} • {session.duration}
                    </p>
                  </div>
                  <Button variant="outline" size="sm">Join</Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default MentorDashboard;
