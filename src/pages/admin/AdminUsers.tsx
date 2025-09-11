import { useEffect, useState, useCallback } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  User, UserPlus, UserCheck, UserX, Filter, Search, 
  MoreHorizontal, Mail, ShieldAlert, Shield 
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "@/hooks/use-toast";
import userService from '@/services/userService';

// User type definition
type UserStatus = 'active' | 'pending' | 'suspended';
type UserRole = 'admin' | 'mentor' | 'mentee';

interface UserData {
  id: number;
  full_name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  created_at: string;
}

const AdminUsers = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [users, setUsers] = useState<UserData[]>([]);
  const [pendingUsers, setPendingUsers] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const loadUsers = useCallback(async (opts: { page?: number; search?: string } = {}) => {
    try {
      setLoading(true);
      const params: any = { page: opts.page || page, limit: 20 };
      if (roleFilter !== 'all') params.role = roleFilter;
      if (statusFilter !== 'all') params.status = statusFilter;
      if (opts.search !== undefined) params.search = opts.search;
      else if (searchTerm) params.search = searchTerm;
      const { users: list, pagination } = await userService.list(params);
      setUsers(list as any);
      setTotalPages(pagination.totalPages);
      // derive pending subset
      setPendingUsers(list.filter(u => u.status === 'pending'));
    } catch (e:any) {
      toast({ title: 'Failed to load users', description: e.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [page, roleFilter, statusFilter, searchTerm]);

  useEffect(() => { loadUsers({ page: 1 }); setPage(1); }, [roleFilter, statusFilter]);
  useEffect(() => { const t = setTimeout(() => loadUsers({ search: searchTerm, page: 1 }), 400); return () => clearTimeout(t); }, [searchTerm]);
  useEffect(() => { loadUsers({ page }); }, [page]);

  // Handler to approve a pending user
  const handleApproveUser = async (userId: number) => {
    try {
      await userService.updateStatus(userId, 'active');
      toast({ title: 'User approved' });
      loadUsers();
    } catch (e:any) {
      toast({ title: 'Approve failed', description: e.message, variant: 'destructive' });
    }
  };

  // Handler to reject a pending user
  const handleRejectUser = async (userId: number) => {
    try {
      await userService.updateStatus(userId, 'suspended');
      toast({ title: 'User rejected (suspended)' });
      loadUsers();
    } catch (e:any) {
      toast({ title: 'Reject failed', description: e.message, variant: 'destructive' });
    }
  };

  // Handler to change user status (activate/suspend)
  const handleChangeUserStatus = async (userId: number, newStatus: UserStatus) => {
    try {
      await userService.updateStatus(userId, newStatus);
      toast({ title: 'Status updated' });
      loadUsers();
    } catch (e:any) {
      toast({ title: 'Status update failed', description: e.message, variant: 'destructive' });
    }
  };

  // Handler to change user role
  const handleChangeUserRole = async (userId: number, newRole: UserRole) => {
    try {
      await userService.updateRole(userId, newRole);
      toast({ title: 'Role updated' });
      loadUsers();
    } catch (e:any) {
      toast({ title: 'Role update failed', description: e.message, variant: 'destructive' });
    }
  };

  // Filter and search users
  const filteredUsers = users.filter(user => {
    const matchesSearch = !searchTerm || user.full_name.toLowerCase().includes(searchTerm.toLowerCase()) || user.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || user.status === statusFilter;
    const matchesRole = roleFilter === 'all' || user.role === roleFilter;
    return matchesSearch && matchesStatus && matchesRole;
  });

  return (
    <DashboardLayout role="admin">
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Users</h1>
            <p className="text-muted-foreground">Manage system users and their roles</p>
          </div>
          <Button>
            <UserPlus className="w-4 h-4 mr-2" />
            Add User
          </Button>
        </div>

        {/* Pending Users Section */}
  {pendingUsers.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <ShieldAlert className="h-5 w-5 mr-2 text-amber-500" />
                Pending Approval
              </CardTitle>
              <CardDescription>Users waiting for account approval</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {pendingUsers.map((user) => (
                  <div
                    key={user.id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center space-x-4">
                      <div className="p-2 bg-primary/10 rounded-full">
                        <User className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <h4 className="font-semibold">{user.full_name}</h4>
                        <p className="text-sm text-muted-foreground">{user.email}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant={user.role === 'admin' ? 'default' : 
                            user.role === 'mentor' ? 'secondary' : 'outline'}>
                            {user.role}
                          </Badge>
                          <span className="text-xs text-muted-foreground">Applied: {new Date(user.created_at).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                          <Button size="sm" variant="outline" onClick={() => handleApproveUser(user.id)} disabled={loading}>
                        <UserCheck className="h-4 w-4 mr-1 text-green-500" />
                        Approve
                      </Button>
                          <Button size="sm" variant="outline" className="text-destructive border-destructive hover:bg-destructive/10" onClick={() => handleRejectUser(user.id)} disabled={loading}>
                        <UserX className="h-4 w-4 mr-1" />
                        Reject
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* User Management */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Shield className="h-5 w-5 mr-2 text-primary" />
              User Management
            </CardTitle>
            <CardDescription>Manage all users in the system</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Filters */}
            <div className="flex flex-wrap gap-4">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search users..."
                  className="pl-8"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-muted-foreground" />
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-[150px]">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="suspended">Suspended</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-muted-foreground" />
                <Select value={roleFilter} onValueChange={setRoleFilter}>
                  <SelectTrigger className="w-[150px]">
                    <SelectValue placeholder="Role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Roles</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="mentor">Mentor</SelectItem>
                    <SelectItem value="mentee">Mentee</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Users Table */}
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date Joined</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredUsers.length > 0 ? (
                    filteredUsers.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell className="font-medium">{user.full_name}</TableCell>
                        <TableCell>{user.email}</TableCell>
                        <TableCell>
                          <Badge variant={user.role === 'admin' ? 'default' : 
                                         user.role === 'mentor' ? 'secondary' : 'outline'}>
                            {user.role}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={user.status === 'active' ? 'default' :
                user.status === 'pending' ? 'secondary' :
                'destructive'}>
  {user.status}
</Badge>

                        </TableCell>
                        <TableCell>{new Date(user.created_at).toLocaleDateString()}</TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreHorizontal className="h-4 w-4" />
                                <span className="sr-only">Open menu</span>
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuLabel>Actions</DropdownMenuLabel>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem>
                                <User className="mr-2 h-4 w-4" />View Profile
                              </DropdownMenuItem>
                              <DropdownMenuItem>
                                <Mail className="mr-2 h-4 w-4" />Send Email
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuLabel>Role</DropdownMenuLabel>
                              <DropdownMenuItem onClick={() => handleChangeUserRole(user.id, 'admin')} disabled={loading}>
                                <Shield className="mr-2 h-4 w-4" />Set as Admin
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleChangeUserRole(user.id, 'mentor')} disabled={loading}>
                                <Shield className="mr-2 h-4 w-4" />Set as Mentor
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleChangeUserRole(user.id, 'mentee')} disabled={loading}>
                                <Shield className="mr-2 h-4 w-4" />Set as Mentee
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuLabel>Status</DropdownMenuLabel>
                              {user.status !== 'active' && (
                                <DropdownMenuItem onClick={() => handleChangeUserStatus(user.id, 'active')} disabled={loading}>
                                  <UserCheck className="mr-2 h-4 w-4 text-green-500" />Activate User
                                </DropdownMenuItem>
                              )}
                              {user.status !== 'suspended' && (
                                <DropdownMenuItem onClick={() => handleChangeUserStatus(user.id, 'suspended')} disabled={loading}>
                                  <UserX className="mr-2 h-4 w-4 text-destructive" />Suspend User
                                </DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={6} className="h-24 text-center">
                        No users found.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
          <CardFooter className="flex items-center justify-between border-t p-4">
            <div className="text-sm text-muted-foreground">
              {loading ? 'Loading users...' : `Showing ${filteredUsers.length} of ${users.length} users`}
            </div>
            <div className="flex items-center space-x-2">
              <Button variant="outline" size="sm" disabled={page <= 1 || loading} onClick={() => setPage(p => Math.max(1, p - 1))}>Previous</Button>
              <Button variant="outline" size="sm" disabled={page >= totalPages || loading} onClick={() => setPage(p => p + 1)}>Next</Button>
            </div>
          </CardFooter>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default AdminUsers;
