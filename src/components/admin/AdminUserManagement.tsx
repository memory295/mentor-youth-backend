import React, { useState } from 'react';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { List, User, Clock, Check, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner'; // or your preferred toast library

interface User {
  id: string;
  full_name: string;
  email: string;
  role: string;
  created_at: string;
  updated_at?: string;
  status?: string;
}

interface Activity {
  id?: string;
  user: string;
  role: string;
  action: string;
  time: string;
}

interface AdminUserManagementProps {
  pendingApprovals: User[];
  recentActivity: Activity[];
  onApproveUser: (userId: string) => Promise<void>;
  onRejectUser?: (userId: string) => Promise<void>; // Optional reject functionality
  loading?: boolean;
}

const AdminUserManagement = ({ 
  pendingApprovals, 
  recentActivity, 
  onApproveUser,
  onRejectUser,
  loading = false
}: AdminUserManagementProps) => {
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);

  const handleApprove = async (userId: string) => {
    try {
      setApprovingId(userId);
      await onApproveUser(userId);
      toast.success('User approved successfully');
    } catch (error) {
      toast.error('Failed to approve user');
    } finally {
      setApprovingId(null);
    }
  };

  const handleReject = async (userId: string) => {
    if (!onRejectUser) return;
    
    try {
      setRejectingId(userId);
      await onRejectUser(userId);
      toast.success('User rejected successfully');
    } catch (error) {
      toast.error('Failed to reject user');
    } finally {
      setRejectingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* User Activity */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Recent User Activity</CardTitle>
            <CardDescription>Monitor platform activity and engagement</CardDescription>
          </div>
          <Button variant="outline" asChild>
            <Link to="/admin/activity">View All Activity</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {loading && recentActivity.length === 0 ? (
            <div className="flex justify-center items-center py-8">
              <Clock className="h-5 w-5 mr-2 animate-pulse" />
              <span>Loading activity...</span>
            </div>
          ) : recentActivity.length === 0 ? (
            <div className="flex justify-center items-center py-8 text-muted-foreground">
              <User className="h-5 w-5 mr-2" />
              <span>No recent activity</span>
            </div>
          ) : (
            <div className="space-y-4">
              {recentActivity.map((activity, index) => (
                <div 
                  key={activity.id || index} 
                  className="flex items-center space-x-4 p-3 rounded-md hover:bg-muted/50 transition-colors"
                >
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center font-semibold">
                    {activity.user.split(" ").map(n => n[0]).join("")}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      <span className="font-semibold">{activity.user}</span> 
                      <span className="text-muted-foreground"> ({activity.role})</span> {activity.action}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(activity.time).toLocaleString()}
                    </p>
                  </div>
                  <Button variant="ghost" size="sm" asChild>
                    <Link to={`/admin/users/${activity.id || ''}`}>View</Link>
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pending Approvals */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Pending Approvals</CardTitle>
            <CardDescription>Users awaiting admin approval</CardDescription>
          </div>
          <Button variant="outline" asChild>
            <Link to="/admin/approvals">View All</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {loading && pendingApprovals.length === 0 ? (
            <div className="flex justify-center items-center py-8">
              <Clock className="h-5 w-5 mr-2 animate-pulse" />
              <span>Loading approvals...</span>
            </div>
          ) : pendingApprovals.length === 0 ? (
            <div className="flex justify-center items-center py-8 text-muted-foreground">
              <Check className="h-5 w-5 mr-2" />
              <span>No pending approvals</span>
            </div>
          ) : (
            <div className="space-y-4">
              {pendingApprovals.map((user) => (
                <div 
                  key={user.id} 
                  className="flex items-center space-x-4 p-3 rounded-md hover:bg-muted/50 transition-colors"
                >
                  <div className="flex-shrink-0">
                    <User className="h-10 w-10 text-must-blue" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {user.role} Application from <span className="font-semibold">{user.full_name}</span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {user.email} • {new Date(user.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex space-x-2">
                    <Button 
                      size="sm" 
                      onClick={() => handleApprove(user.id)}
                      disabled={approvingId === user.id}
                    >
                      {approvingId === user.id ? (
                        <>
                          <Clock className="h-4 w-4 mr-2 animate-spin" />
                          Approving...
                        </>
                      ) : (
                        <>
                          <Check className="h-4 w-4 mr-2" />
                          Approve
                        </>
                      )}
                    </Button>
                    {onRejectUser && (
                      <Button 
                        size="sm" 
                        variant="destructive"
                        onClick={() => handleReject(user.id)}
                        disabled={rejectingId === user.id}
                      >
                        {rejectingId === user.id ? (
                          <>
                            <Clock className="h-4 w-4 mr-2 animate-spin" />
                            Rejecting...
                          </>
                        ) : (
                          <>
                            <X className="h-4 w-4 mr-2" />
                            Reject
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminUserManagement;