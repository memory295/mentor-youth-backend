import { useEffect, useMemo, useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import api from '@/services/api';

type Job = {
  id: number;
  title: string;
  company: string;
  industry?: string | null;
  description: string;
  type: 'internship'|'graduate_program'|'full_time'|'part_time';
  location: string;
  required_skills?: string[] | null;
  application_method: string;
  posted_by: number;
  status: 'open'|'closed';
  created_at: string;
};

export default function JobBoard() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [location, setLocation] = useState('');
  const [type, setType] = useState<string>('any');
  const [skill, setSkill] = useState('');
  const navigate = useNavigate();

  const loadJobs = async () => {
    try {
      setLoading(true);
      const params: Record<string, string> = {};
      if (query) params.role = query;
      if (location) params.location = location;
  if (type && type !== 'any') params.type = type;
      if (skill) params.skills = skill;
      const res = await api.get('/jobs', { params });
      const data: Job[] = res.data?.data || res.data || [];
      setJobs(Array.isArray(data) ? data : []);
      setError(null);
    } catch (err: any) {
      console.error('Failed to load jobs', err);
      setError(err.response?.data?.message || 'Failed to load jobs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadJobs(); }, []);

  const list = useMemo(() => jobs, [jobs]);

  const role = (user?.role === 'admin' || user?.role === 'mentor' || user?.role === 'mentee') ? user.role : 'mentee';

  return (
    <DashboardLayout role={role as 'admin' | 'mentor' | 'mentee'}>
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Find Opportunities</CardTitle>
          </CardHeader>
          <CardContent className="grid md:grid-cols-4 gap-3">
            <Input placeholder="Role or title" value={query} onChange={e=>setQuery(e.target.value)} />
            <Input placeholder="Location (city, remote)" value={location} onChange={e=>setLocation(e.target.value)} />
            <Select value={type} onValueChange={setType}>
              <SelectTrigger>
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="any">Any</SelectItem>
                <SelectItem value="internship">Internship</SelectItem>
                <SelectItem value="graduate_program">Graduate Program</SelectItem>
                <SelectItem value="full_time">Full-time</SelectItem>
                <SelectItem value="part_time">Part-time</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex gap-2">
              <Input placeholder="Skill (e.g., Python)" value={skill} onChange={e=>setSkill(e.target.value)} />
              <Button onClick={loadJobs}>Search</Button>
            </div>
          </CardContent>
        </Card>

        {loading && <div>Loading jobs...</div>}
        {error && <div className="text-red-600">{error}</div>}

        {!loading && !error && (
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
            {list.map(job => (
              <Card key={job.id} className="flex flex-col">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center justify-between gap-2">
                    <span>{job.title}</span>
                    <Badge variant={job.type === 'internship' ? 'default' : 'secondary'}>
                      {job.type.replace('_',' ')}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex-1 flex flex-col gap-3">
                  <div className="text-sm text-muted-foreground">{job.company} • {job.location}</div>
                  <div className="line-clamp-3 text-sm">{job.description}</div>
                  {!!job.required_skills?.length && (
                    <div className="flex gap-2 flex-wrap pt-1">
                      {job.required_skills.slice(0,6).map((s, i)=> (
                        <Badge key={i} variant="outline">{s}</Badge>
                      ))}
                    </div>
                  )}
                  <div className="pt-2">
                    <Button size="sm" onClick={()=>navigate(`/jobs/${job.id}`)}>View details</Button>
                  </div>
                </CardContent>
              </Card>
            ))}
            {!list.length && (
              <div className="col-span-full text-center text-muted-foreground">No jobs found.</div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
