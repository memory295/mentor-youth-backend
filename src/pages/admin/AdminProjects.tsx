import DashboardLayout from '@/components/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ProjectsService } from '@/services/projectsService';
import { Link } from 'react-router-dom';
import { Eye, Clock, User } from 'lucide-react';

const AdminProjects = () => {
  const queryClient = useQueryClient();
  const { data: pending } = useQuery({ queryKey: ['projects','pending'], queryFn: ProjectsService.listPending });

  const approve = useMutation({
    mutationFn: (id: number) => ProjectsService.approve(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['projects','pending'] })
  });

  const reject = useMutation({
    mutationFn: (id: number) => ProjectsService.reject(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['projects','pending'] })
  });

  return (
    <DashboardLayout role="admin">
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Projects</h1>
            <p className="text-muted-foreground">Pending approvals</p>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-1 lg:grid-cols-2">
          {pending?.map(p => {
            const projectId = (p as any).id ?? (p as any).project_id;
            return (
              <Card key={projectId} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <CardTitle className="flex justify-between items-start">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-lg line-clamp-2">{p.title}</h3>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground mt-2">
                        {p.project_type && (
                          <span className="flex items-center gap-1">
                            <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                            {p.project_type}
                          </span>
                        )}
                        {p.duration && (
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {p.duration}
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="text-xs px-2 py-1 rounded bg-yellow-100 text-yellow-800 ml-2 flex-shrink-0">
                      {p.status}
                    </span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="line-clamp-4 text-sm text-muted-foreground mb-4">{p.description}</p>
                  
                  {p.skills_required && Array.isArray(p.skills_required) && p.skills_required.length > 0 && (
                    <div className="mb-4">
                      <p className="text-xs font-medium text-muted-foreground mb-2">Skills Required:</p>
                      <div className="flex flex-wrap gap-1">
                        {p.skills_required.slice(0, 3).map((skill: string, idx: number) => (
                          <span key={idx} className="text-xs px-2 py-1 bg-gray-100 rounded">
                            {skill}
                          </span>
                        ))}
                        {p.skills_required.length > 3 && (
                          <span className="text-xs px-2 py-1 bg-gray-100 rounded">
                            +{p.skills_required.length - 3} more
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-col gap-2">
                    <Link 
                      to={`/projects/${projectId}`}
                      className="w-full"
                    >
                      <Button variant="outline" size="sm" className="w-full">
                        <Eye className="w-4 h-4 mr-2" />
                        View Full Details
                      </Button>
                    </Link>
                    <div className="flex gap-2">
                      <Button 
                        size="sm" 
                        onClick={() => approve.mutate(projectId)} 
                        disabled={approve.isPending}
                        className="flex-1"
                      >
                        Approve
                      </Button>
                      <Button 
                        size="sm" 
                        variant="destructive" 
                        onClick={() => reject.mutate(projectId)} 
                        disabled={reject.isPending}
                        className="flex-1"
                      >
                        Reject
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AdminProjects;
