import { useEffect, useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import api from '@/services/api';
import { useNavigate } from 'react-router-dom';

type Job = {
  id: number; title: string; company: string; status: string; type: string; created_at: string;
};

export default function ManageJobs() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const load = async () => {
    try {
      setLoading(true);
      const res = await api.get('/jobs/me/list');
      const data: Job[] = res.data?.data || res.data || [];
      setJobs(Array.isArray(data) ? data : []);
      setError(null);
    } catch (err: any) {
      console.error('Failed to load my jobs', err);
      setError(err.response?.data?.message || 'Failed to load jobs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const closeJob = async (id: number) => {
    try {
      await api.put(`/jobs/${id}`, { status: 'closed' });
      await load();
    } catch (err) { console.error(err); }
  };

  return (
    <DashboardLayout role="mentor">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-semibold">My Posted Jobs</h2>
          <Button onClick={()=>navigate('/mentor/jobs/new')}>Post New</Button>
        </div>
        {loading && <div>Loading...</div>}
        {error && <div className="text-red-600">{error}</div>}
        {!loading && !error && jobs.map(j => (
          <Card key={j.id}>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>{j.title} at {j.company}</span>
                <div className="flex gap-2">
                  <Button variant="secondary" size="sm" onClick={()=>navigate(`/jobs/${j.id}`)}>View</Button>
                  {j.status !== 'closed' && <Button size="sm" onClick={()=>closeJob(j.id)}>Mark Closed</Button>}
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">Type: {j.type} • Status: {j.status}</CardContent>
          </Card>
        ))}
        {!loading && !error && !jobs.length && (
          <Card><CardContent className="p-6">No jobs posted yet.</CardContent></Card>
        )}
      </div>
    </DashboardLayout>
  );
}
