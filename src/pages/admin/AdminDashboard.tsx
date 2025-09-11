import { useEffect, useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import AdminStats from '@/components/admin/AdminStats';
import AdminUserManagement from '@/components/admin/AdminUserManagement';
import adminService from '@/services/adminService';
import axios from 'axios';
import { toast } from 'sonner'; // or your preferred toast library

interface Stats {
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

interface User {
  id: string;
  full_name: string;
  email: string;
  role: string;
  created_at: string;
  status?: string;
}

interface Activity {
  user: string;
  role: string;
  action: string;
  time: string;
}

const AdminDashboard = () => {
  const [stats, setStats] = useState<Stats>({
    totalUsers: 0,
    mentors: 0,
    mentees: 0,
    activeProjects: 0,
    sessions: 0,
    userChange: 0,
    mentorChange: 0,
    menteeChange: 0,
    projectChange: 0,
    sessionChange: 0
  });
  const [pendingApprovals, setPendingApprovals] = useState<User[]>([]);
  const [recentActivity, setRecentActivity] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const [statsData, approvalsData, activityData] = await Promise.all([
          adminService.getDashboardStats(signal),
          adminService.getPendingApprovals(signal),
          adminService.getRecentActivity(signal)
        ]);
        
        setStats(statsData);
        setPendingApprovals(approvalsData);
        setRecentActivity(activityData);
      } catch (err) {
        if (axios.isCancel(err)) {
          console.log('Request canceled:', err.message);
          return;
        }
        
        console.error('Error fetching dashboard data:', err);
        setError('Failed to load dashboard data. Please try again later.');
        toast.error('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };

    fetchData();

    return () => {
      controller.abort(); // Cancel ongoing requests on unmount
    };
  }, []);

  const handleApproveUser = async (userId: string) => {
    try {
      await adminService.approveUser(userId);
      toast.success('User approved successfully');
      // Refresh pending approvals
      const updatedApprovals = await adminService.getPendingApprovals();
      setPendingApprovals(updatedApprovals);
    } catch (err) {
      console.error('Error approving user:', err);
      toast.error('Failed to approve user');
    }
  };

  if (loading) {
    return (
      <DashboardLayout role="admin">
        <div className="flex justify-center items-center h-64">
          <div className="flex flex-col items-center space-y-2">
            <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            <p>Loading dashboard data...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout role="admin">
        <div className="flex justify-center items-center h-64">
          <div className="text-center space-y-2">
            <p className="text-red-500">{error}</p>
            <button 
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition"
            >
              Retry
            </button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="admin">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Admin Dashboard</h1>
          <p className="text-muted-foreground">Platform overview and statistics</p>
        </div>
        
        <AdminStats stats={stats} />
        <AdminUserManagement 
          pendingApprovals={pendingApprovals} 
          recentActivity={recentActivity}
          onApproveUser={handleApproveUser}
        />
      </div>
    </DashboardLayout>
  );
};

export default AdminDashboard;