import { useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import api from '@/services/api';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';

export default function PostJob() {
  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [industry, setIndustry] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState('internship');
  const [location, setLocation] = useState('');
  const [skills, setSkills] = useState('');
  const [application, setApplication] = useState('');
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  const submit = async () => {
    try {
      setSaving(true);
      const required_skills = skills
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);
      const res = await api.post('/jobs', {
        title,
        company,
        industry: industry || null,
        description,
        type,
        location,
        required_skills,
        application_method: application,
      });
      const id = res.data?.data?.id || res.data?.id;
      toast.success('Job posted');
      navigate(`/jobs/${id}`);
    } catch (err: any) {
      console.error('Failed to post job', err);
      toast.error(err.response?.data?.message || 'Failed to post job');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout role="mentor">
      <Card>
        <CardHeader>
          <CardTitle>Post a new opportunity</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2">
          <Input placeholder="Job title" value={title} onChange={e=>setTitle(e.target.value)} />
          <Input placeholder="Company" value={company} onChange={e=>setCompany(e.target.value)} />
          <Input placeholder="Industry (optional)" value={industry} onChange={e=>setIndustry(e.target.value)} />
          <Select value={type} onValueChange={setType}>
            <SelectTrigger>
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="internship">Internship</SelectItem>
              <SelectItem value="graduate_program">Graduate Program</SelectItem>
              <SelectItem value="full_time">Full-time</SelectItem>
              <SelectItem value="part_time">Part-time</SelectItem>
            </SelectContent>
          </Select>
          <Input placeholder="Location (city, remote)" value={location} onChange={e=>setLocation(e.target.value)} />
          <Input placeholder="Required skills (comma separated)" value={skills} onChange={e=>setSkills(e.target.value)} />
          <div className="md:col-span-2">
            <Textarea placeholder="Description" value={description} onChange={e=>setDescription(e.target.value)} rows={8} />
          </div>
          <div className="md:col-span-2">
            <Textarea placeholder="Application method (e.g., Apply via email: careers@example.com or Apply at: https://...)" value={application} onChange={e=>setApplication(e.target.value)} rows={4} />
          </div>
          <div className="md:col-span-2 flex justify-end gap-2">
            <Button disabled={saving} onClick={submit}>Post</Button>
          </div>
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}
