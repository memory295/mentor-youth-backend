import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ProjectsService } from '@/services/projectsService';
import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/contexts/AuthContext';
import { ArrowLeft, Clock, Users, Mail, Check, X, CheckCircle, XCircle } from 'lucide-react';

const ProjectDetails = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const projectId = Number(id);
  
  const { data: project, isLoading, error } = useQuery({
    queryKey: ['project', projectId],
    queryFn: () => ProjectsService.get(projectId),
    enabled: !!projectId
  });

  const joinMutation = useMutation({
    mutationFn: () => ProjectsService.join(projectId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project', projectId] });
    }
  });

  const approveMutation = useMutation({
    mutationFn: () => ProjectsService.approve(projectId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project', projectId] });
      queryClient.invalidateQueries({ queryKey: ['projects', 'pending'] });
    }
  });

  const rejectMutation = useMutation({
    mutationFn: () => ProjectsService.reject(projectId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project', projectId] });
      queryClient.invalidateQueries({ queryKey: ['projects', 'pending'] });
    }
  });

  if (isLoading) {
    return (
      <DashboardLayout role={user?.role as any || 'mentee'}>
        <div className="flex items-center justify-center h-64">
          <div>Loading project details...</div>
        </div>
      </DashboardLayout>
    );
  }

  if (error || !project) {
    const serverMsg = (error as any)?.response?.data?.message as string | undefined;
    const status = (error as any)?.response?.status as number | undefined;
    const title = status === 403 ? 'Access denied' : status === 404 ? 'Project not found' : 'Unable to load project';
    return (
      <DashboardLayout role={user?.role as any || 'mentee'}>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <h2 className="text-xl font-semibold mb-2">{title}</h2>
            {serverMsg && <p className="text-muted-foreground mb-4">{serverMsg}</p>}
            <Button onClick={() => navigate('/projects')}>Back to Projects</Button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const canJoin = user?.role === 'mentee' && (project.status === 'approved' || project.status === 'active');
  const isCreator = Number(user?.id) === project.created_by;
  const canManage = user?.role === 'admin' || isCreator;
  const showPendingBanner = isCreator && project.status === 'pending';
  const canApprove = user?.role === 'admin' && project.status === 'pending';

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return 'bg-green-100 text-green-800';
      case 'active': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'rejected': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <DashboardLayout role={user?.role as any || 'mentee'}>
      <div className="max-w-4xl">
        <Button 
          variant="ghost" 
          className="mb-4"
          onClick={() => navigate('/projects')}
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Projects
        </Button>

        {showPendingBanner && (
          <div className="mb-4 p-3 rounded border border-yellow-200 bg-yellow-50 text-yellow-800 text-sm">
            <div className="flex items-start gap-2">
              <span className="inline-block px-2 py-0.5 text-xs font-medium rounded bg-yellow-100 text-yellow-800">Pending approval</span>
              <p>
                Your project is awaiting admin approval. It won't appear in the public projects list until approved. You can still review and manage applicants in the meantime.
              </p>
            </div>
          </div>
        )}

        {canApprove && (
          <div className="mb-4 p-4 rounded border border-blue-200 bg-blue-50">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-semibold text-blue-900 mb-2">Admin Review Required</h3>
                <p className="text-blue-800 text-sm mb-3">
                  This project is pending approval. Review the details below and approve to make it visible to mentees, or reject if it doesn't meet guidelines.
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <Button 
                onClick={() => approveMutation.mutate()} 
                disabled={approveMutation.isPending || rejectMutation.isPending}
                className="bg-green-600 hover:bg-green-700"
              >
                <CheckCircle className="w-4 h-4 mr-2" />
                {approveMutation.isPending ? 'Approving...' : 'Approve Project'}
              </Button>
              <Button 
                variant="destructive"
                onClick={() => rejectMutation.mutate()} 
                disabled={approveMutation.isPending || rejectMutation.isPending}
              >
                <XCircle className="w-4 h-4 mr-2" />
                {rejectMutation.isPending ? 'Rejecting...' : 'Reject Project'}
              </Button>
            </div>
          </div>
        )}

        <Card>
          <CardHeader>
            <div className="flex justify-between items-start">
              <div>
                <CardTitle className="text-3xl mb-2">{project.title}</CardTitle>
                <div className="flex gap-2 items-center text-sm text-muted-foreground mb-2">
                  {project.project_type && (
                    <Badge variant="secondary">{project.project_type}</Badge>
                  )}
                  <span className={`px-2 py-1 rounded text-xs ${getStatusColor(project.status)}`}>
                    {project.status}
                  </span>
                </div>
                <div className="flex gap-4 text-sm text-muted-foreground">
                  {project.duration && (
                    <div className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      {project.duration}
                    </div>
                  )}
                  {project.participants && (
                    <div className="flex items-center gap-1">
                      <Users className="w-4 h-4" />
                      {project.participants.length} participants
                    </div>
                  )}
                </div>
              </div>
              <div className="flex gap-2">
                {canJoin && (
                  <Button 
                    onClick={() => joinMutation.mutate()} 
                    disabled={joinMutation.isPending}
                  >
                    {joinMutation.isPending ? 'Applying...' : 'Join Project'}
                  </Button>
                )}
                {canManage && (
                  <Button variant="outline" onClick={() => navigate(`/projects/${projectId}/edit`)}>
                    Edit Project
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <h3 className="font-semibold mb-2">Description</h3>
              <p className="whitespace-pre-wrap text-muted-foreground">{project.description}</p>
            </div>

            {project.skills_required && Array.isArray(project.skills_required) && project.skills_required.length > 0 && (
              <div>
                <h3 className="font-semibold mb-2">Skills Required</h3>
                <div className="flex flex-wrap gap-2">
                  {project.skills_required.map((skill: string) => (
                    <Badge key={skill} variant="outline">{skill}</Badge>
                  ))}
                </div>
              </div>
            )}

            {project.contact_info && (
              <div>
                <h3 className="font-semibold mb-2">Contact Information</h3>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Mail className="w-4 h-4" />
                  {project.contact_info}
                </div>
              </div>
            )}

            {project.participants && project.participants.length > 0 && (
              <div>
                <h3 className="font-semibold mb-2">Participants</h3>
                <div className="space-y-2">
                  {project.participants.map((participant: any) => {
                    const pending = participant.status === 'applied';
                    return (
                      <div key={participant.student_id} className="flex justify-between items-center p-2 bg-muted rounded">
                        <div className="flex items-center gap-2">
                          <span>{participant.full_name}</span>
                          <Badge variant={participant.status === 'accepted' ? 'default' : participant.status === 'applied' ? 'secondary' : 'destructive'}>
                            {participant.status}
                          </Badge>
                        </div>
                        {canManage && pending && (
                          <div className="flex gap-2">
                            <Button size="sm" variant="default" onClick={async ()=>{
                              await ProjectsService.acceptParticipant(projectId, participant.student_id);
                              queryClient.invalidateQueries({ queryKey: ['project', projectId] });
                            }}>
                              <Check className="w-4 h-4 mr-1" /> Accept
                            </Button>
                            <Button size="sm" variant="destructive" onClick={async ()=>{
                              await ProjectsService.rejectParticipant(projectId, participant.student_id);
                              queryClient.invalidateQueries({ queryKey: ['project', projectId] });
                            }}>
                              <X className="w-4 h-4 mr-1" /> Reject
                            </Button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {joinMutation.error && (
              <div className="text-red-500 text-sm">
                Error joining project. Please try again.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default ProjectDetails;
