import DashboardLayout from '@/components/DashboardLayout';
import { useForm } from 'react-hook-form';
import { ProjectsService, ProjectPayload } from '@/services/projectsService';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useState } from 'react';

interface FormData extends Omit<ProjectPayload, 'skills_required'> {
  skills_required: string;
}

const NewProject = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { register, handleSubmit, setValue, formState: { errors } } = useForm<FormData>();
  const [projectType, setProjectType] = useState<string>('');

  const mutation = useMutation({
    mutationFn: (payload: ProjectPayload) => ProjectsService.create(payload),
    onSuccess: () => {
      // Invalidate and refetch project-related queries
      queryClient.invalidateQueries({ queryKey: ['my-projects'] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['projects', 'pending'] });
      navigate('/my-projects');
    }
  });

  const onSubmit = (data: FormData) => {
    const payload: ProjectPayload = {
      ...data,
      project_type: projectType,
      skills_required: data.skills_required ? data.skills_required.split(',').map(s => s.trim()).filter(Boolean) : []
    };
    mutation.mutate(payload);
  };

  return (
    <DashboardLayout role="mentor">
      <h1 className="text-2xl font-bold mb-6">Post New Project</h1>
      <form className="max-w-2xl space-y-4" onSubmit={handleSubmit(onSubmit)}>
        <div>
          <label className="block text-sm font-medium mb-1">Title *</label>
          <Input {...register('title', { required: 'Title is required' })} />
          {errors.title && <p className="text-red-500 text-sm mt-1">{errors.title.message}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Description *</label>
          <Textarea rows={6} {...register('description', { required: 'Description is required' })} />
          {errors.description && <p className="text-red-500 text-sm mt-1">{errors.description.message}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Skills required (comma-separated)</label>
          <Input {...register('skills_required')} placeholder="e.g., React, Node.js, Research" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Duration</label>
            <Input {...register('duration')} placeholder="e.g., 8 weeks" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Project type</label>
            <Select onValueChange={setProjectType}>
              <SelectTrigger>
                <SelectValue placeholder="Select project type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Research">Research</SelectItem>
                <SelectItem value="Community Outreach">Community Outreach</SelectItem>
                <SelectItem value="Innovation">Innovation</SelectItem>
                <SelectItem value="Mentorship Program">Mentorship Program</SelectItem>
                <SelectItem value="Other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Contact/Mentor info</label>
          <Input {...register('contact_info')} placeholder="email or phone" />
        </div>
        <div className="flex gap-2">
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? 'Submitting...' : 'Submit Project'}
          </Button>
          <Button type="button" variant="outline" onClick={() => navigate('/my-projects')}>
            Cancel
          </Button>
        </div>
        {mutation.error && (
          <p className="text-red-500 text-sm">Error submitting project. Please try again.</p>
        )}
      </form>
    </DashboardLayout>
  );
};

export default NewProject;
