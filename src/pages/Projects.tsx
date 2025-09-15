import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ProjectsService } from '@/services/projectsService';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/contexts/AuthContext';

const Projects = () => {
  const { user } = useAuth();
  const [type, setType] = useState<string | undefined>(undefined);
  const { data: projects } = useQuery({
    queryKey: ['projects', type],
    queryFn: () => ProjectsService.listApproved({ type }),
    staleTime: 0, // Always consider data stale
    gcTime: 5 * 60 * 1000, // Keep in cache for 5 minutes but check for updates (renamed from cacheTime)
  });

  const canCreateProject = user?.role === 'mentor' || user?.role === 'admin';

  return (
    <DashboardLayout role={user?.role as any || 'mentee'}>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Projects</h1>
        <div className="flex gap-2">
          <Select onValueChange={(v)=> setType(v === 'all' ? undefined : v)} defaultValue="all">
            <SelectTrigger className="w-56">
              <SelectValue placeholder="Filter by type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="Research">Research</SelectItem>
              <SelectItem value="Community Outreach">Community Outreach</SelectItem>
              <SelectItem value="Innovation">Innovation</SelectItem>
            </SelectContent>
          </Select>
          {canCreateProject && (
            <Link to="/mentor/projects/new"><Button>Post New Project</Button></Link>
          )}
        </div>
      </div>

      {!projects || projects.length === 0 ? (
        <div className="text-center py-12">
          <h3 className="text-lg font-semibold mb-2">No projects found</h3>
          <p className="text-muted-foreground mb-4">
            {canCreateProject 
              ? "Be the first to create a project and start collaborating!" 
              : "Check back later for new project opportunities."
            }
          </p>
          {canCreateProject && (
            <Link to="/mentor/projects/new">
              <Button>Create Your First Project</Button>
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
                    {p.project_type && (
                      <span className="text-xs px-2 py-1 rounded bg-green-100 text-green-800 ml-2 flex-shrink-0">
                        {p.project_type}
                      </span>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="line-clamp-3 text-sm text-muted-foreground mb-3">{p.description}</p>
                  <div className="flex justify-between items-center text-xs text-muted-foreground mb-3">
                    <span>Duration: {p.duration || 'N/A'}</span>
                    {p.skills_required && Array.isArray(p.skills_required) && p.skills_required.length > 0 && (
                      <span>{p.skills_required.length} skills required</span>
                    )}
                  </div>
                  <Link 
                    to={`/projects/${pid}`} 
                    className="inline-flex items-center text-primary hover:underline text-sm font-medium"
                  >
                    View details →
                  </Link>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
};

export default Projects;
