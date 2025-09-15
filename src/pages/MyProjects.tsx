import DashboardLayout from '@/components/DashboardLayout';
import { useQuery } from '@tanstack/react-query';
import { ProjectsService } from '@/services/projectsService';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Link } from 'react-router-dom';
import { Plus, Calendar, Users, Clock } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

const MyProjects = () => {
  const { user } = useAuth();
  
  const { data: projects, isLoading, error, refetch } = useQuery({
    queryKey: ['my-projects', user?.id], // Include user ID to make query unique
    queryFn: ProjectsService.myProjects,
    enabled: !!user, // Only run query if user is available
    staleTime: 0, // Always consider data stale
    gcTime: 5 * 60 * 1000, // Keep in cache for 5 minutes but check for updates (renamed from cacheTime)
  });

  // Log errors for debugging
  if (error && process.env.NODE_ENV === 'development') {
    console.error('MyProjects query error:', (error as any)?.response?.data || (error as any)?.message);
  }

  const canCreateProject = user?.role === 'mentor' || user?.role === 'admin';

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return 'bg-green-100 text-green-800';
      case 'active': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'rejected': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getPageTitle = () => {
    switch (user?.role) {
      case 'mentor': return 'My Created Projects';
      case 'mentee': return 'My Joined Projects';
      case 'admin': return 'All Projects (Admin View)';
      default: return 'My Projects';
    }
  };

  const getEmptyMessage = () => {
    switch (user?.role) {
      case 'mentor': return 'You haven\'t created any projects yet. Start by creating your first project!';
      case 'mentee': return 'You haven\'t joined any projects yet. Browse available projects to get started.';
      case 'admin': return 'No projects in the system yet.';
      default: return 'No projects found.';
    }
  };

  if (!user) {
    return (
      <DashboardLayout role="mentee">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <h3 className="text-lg font-semibold mb-2">Please Log In</h3>
            <p className="text-muted-foreground mb-4">
              You need to be logged in to view your projects.
            </p>
            <Link to="/login">
              <Button>Go to Login</Button>
            </Link>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (isLoading) {
    return (
      <DashboardLayout role={(user?.role as any) || 'mentee'}>
        <div className="flex items-center justify-center h-64">
          <div>Loading your projects...</div>
        </div>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout role={(user?.role as any) || 'mentee'}>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <h3 className="text-lg font-semibold mb-2 text-red-600">Error Loading Projects</h3>
            <p className="text-muted-foreground mb-4">
              {(error as any)?.response?.data?.message || 'Failed to load projects. Please try again.'}
            </p>
            <Button onClick={() => window.location.reload()}>
              Retry
            </Button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role={(user?.role as any) || 'mentee'}>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">{getPageTitle()}</h1>
          <p className="text-muted-foreground mt-1">
            {projects?.length || 0} project{projects?.length !== 1 ? 's' : ''}
          </p>
        </div>
        <div className="flex gap-2">
          {canCreateProject && (
            <Link to="/mentor/projects/new">
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                New Project
              </Button>
            </Link>
          )}
          <Button variant="outline" onClick={() => refetch()}>
            Refresh
          </Button>
        </div>
      </div>

      {!projects || projects.length === 0 ? (
        <div className="text-center py-12">
          <h3 className="text-lg font-semibold mb-2">No projects found</h3>
          <p className="text-muted-foreground mb-4">{getEmptyMessage()}</p>
          {canCreateProject ? (
            <Link to="/mentor/projects/new">
              <Button>Create Your First Project</Button>
            </Link>
          ) : (
            <Link to="/projects">
              <Button>Browse Projects</Button>
            </Link>
          )}
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {projects.map(p => {
            const pid = (p as any).id ?? (p as any).project_id;
            return (
              <Card key={pid} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <CardTitle className="flex justify-between items-start">
                    <span className="line-clamp-2">{p.title}</span>
                    {(user?.role === 'mentor' && p.status === 'pending' && (p.created_by === Number(user.id))) ? (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span>
                            <Badge className={getStatusColor(p.status)}>
                              {p.status === 'pending' && <Clock className="w-3 h-3 mr-1" />}
                              {p.status}
                            </Badge>
                          </span>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Awaiting admin review. It won’t be listed publicly until approved.</p>
                        </TooltipContent>
                      </Tooltip>
                    ) : (
                      <Badge className={getStatusColor(p.status)}>
                        {p.status === 'pending' && <Clock className="w-3 h-3 mr-1" />}
                        {p.status}
                      </Badge>
                    )}
                  </CardTitle>
                  {p.project_type && (
                    <div className="text-sm text-muted-foreground">{p.project_type}</div>
                  )}
                </CardHeader>
                <CardContent>
                  <p className="line-clamp-3 text-sm text-muted-foreground mb-3">{p.description}</p>
                  <div className="flex justify-between items-center text-xs text-muted-foreground mb-3">
                    {p.duration && (
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {p.duration}
                      </div>
                    )}
                    {p.participants && (
                      <div className="flex items-center gap-1">
                        <Users className="w-3 h-3" />
                        {p.participants.length} participants
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Link 
                      to={`/projects/${pid}`} 
                      className="flex-1"
                    >
                      <Button variant="outline" size="sm" className="w-full">
                        View Details
                      </Button>
                    </Link>
                    {user?.role === 'mentor' && (p.created_by === Number(user.id)) && (
                      <Link to={`/projects/${pid}/edit`}>
                        <Button variant="ghost" size="sm">
                          Edit
                        </Button>
                      </Link>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
};

export default MyProjects;
