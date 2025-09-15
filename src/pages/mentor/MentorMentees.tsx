import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import DashboardLayout from '@/components/DashboardLayout';
import { User, Mail } from 'lucide-react';
import { toast } from 'sonner';
import api from '@/services/api';

interface Mentorship {
  id: number;
  mentee_id: number;
  mentee_name: string;
  mentee_email: string;
  mentee_profile_picture?: string | null;
  status: 'pending' | 'accepted' | 'declined' | 'active' | string;
  created_at?: string;
}

const MentorMentees = () => {
  const [pending, setPending] = useState<Mentorship[]>([]);
  const [connected, setConnected] = useState<Mentorship[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<number | null>(null);

  useEffect(() => {
    fetchMentorships();
  }, []);

  const fetchMentorships = async () => {
    try {
      setLoading(true);
      const res = await api.get('/mentorships');
      const data: Mentorship[] = (res.data?.data || res.data) as Mentorship[];
      const p = data.filter((m) => m.status === 'pending');
      const c = data.filter((m) => m.status === 'accepted' || m.status === 'active');
      setPending(p);
      setConnected(c);
      setError(null);
    } catch (err) {
      console.error('Error fetching mentorships:', err);
      setError('Failed to load mentees');
    } finally {
      setLoading(false);
    }
  };

  const handleMentorshipResponse = async (id: number, status: 'accepted' | 'declined') => {
    try {
      setProcessingId(id);
      await api.put(`/mentorships/${id}`, { status });

      setPending((prev) => prev.filter((m) => m.id !== id));
      if (status === 'accepted') {
        // Move to connected
        setConnected((prev) => {
          const item = pending.find((m) => m.id === id);
          return item ? [{ ...item, status: 'accepted' }, ...prev] : prev;
        });
      }

      toast.success(`Connection request ${status} successfully!`);
    } catch (err: any) {
      console.error(`Error ${status === 'accepted' ? 'accepting' : 'declining'} request:`, err);
      const errorMessage = err.response?.data?.error || `Failed to ${status === 'accepted' ? 'accept' : 'decline'} connection request`;
      toast.error(errorMessage);
    } finally {
      setProcessingId(null);
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const formatInterests = (interests: string | null | undefined) => {
    if (!interests) return [];
    try {
      // Try to parse as JSON array first
      if (interests.startsWith('[')) {
        return JSON.parse(interests);
      }
      // Otherwise split by comma
      return interests.split(',').map(i => i.trim());
    } catch {
      return interests.split(',').map(i => i.trim());
    }
  };

  if (loading) {
    return (
      <DashboardLayout role="mentor">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout role="mentor">
        <div className="text-center py-8">
          <p className="text-red-600">{error}</p>
          <Button onClick={fetchMentorships} className="mt-4">
            Try Again
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  // Helper to build absolute image URL if backend sends relative paths like "uploads/..."
  const toAbsolute = (src?: string | null) => {
    if (!src) return undefined;
    if (/^https?:\/\//i.test(src)) return src;
    const base = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
    // If base ends with /api, strip it to use server origin for static files
    const origin = base.replace(/\/?api\/?$/, '');
    return `${origin}/${src.replace(/^\/?/, '')}`;
  };

  return (
    <DashboardLayout role="mentor">
      <div className="space-y-8">
        {/* Pending Requests Container */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
            <CardTitle className="text-2xl">Pending Requests</CardTitle>
            <Badge variant="secondary">{pending.length} pending</Badge>
          </CardHeader>
          <CardContent>
            {pending.length === 0 ? (
              <div className="text-center py-12">
                <User className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Pending Requests</h3>
                <p className="text-gray-600">You don't have any connection requests at the moment.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {pending.map((m) => (
                  <Card key={m.id} className="hover:shadow-md transition-shadow">
                    <CardHeader className="pb-4">
                      <div className="flex items-center space-x-4">
                        <Avatar className="h-16 w-16">
                          <AvatarImage src={toAbsolute(m.mentee_profile_picture)} alt={m.mentee_name} />
                          <AvatarFallback className="bg-blue-100 text-blue-600 text-lg font-semibold">
                            {getInitials(m.mentee_name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <CardTitle className="text-lg font-semibold truncate">
                            {m.mentee_name}
                          </CardTitle>
                          <div className="flex items-center text-sm text-gray-600 mt-1">
                            <Mail className="w-4 h-4 mr-1" />
                            <a className="truncate hover:underline" href={`mailto:${m.mentee_email}`}>{m.mentee_email}</a>
                          </div>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="text-xs text-gray-500">Requested: {m.created_at ? new Date(m.created_at).toLocaleDateString() : '—'}</div>
                      <div className="flex space-x-2 pt-4">
                        <Button
                          size="sm"
                          onClick={() => handleMentorshipResponse(m.id, 'accepted')}
                          disabled={processingId === m.id}
                          className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                        >
                          {processingId === m.id ? 'Processing…' : 'Accept'}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleMentorshipResponse(m.id, 'declined')}
                          disabled={processingId === m.id}
                          className="flex-1 border-red-200 text-red-600 hover:bg-red-50"
                        >
                          Decline
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Connected Mentees Container */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
            <CardTitle className="text-2xl">Connected Mentees</CardTitle>
            <Badge variant="secondary">{connected.length} connected</Badge>
          </CardHeader>
          <CardContent>
            {connected.length === 0 ? (
              <div className="text-center py-12">
                <User className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Connected Mentees</h3>
                <p className="text-gray-600">Accept a request to start mentoring.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {connected.map((m) => (
                  <Card key={m.id} className="hover:shadow-md transition-shadow">
                    <CardHeader className="pb-4">
                      <div className="flex items-center space-x-4">
                        <Avatar className="h-16 w-16">
                          <AvatarImage src={toAbsolute(m.mentee_profile_picture)} alt={m.mentee_name} />
                          <AvatarFallback className="bg-green-100 text-green-700 text-lg font-semibold">
                            {getInitials(m.mentee_name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <CardTitle className="text-lg font-semibold truncate">
                            {m.mentee_name}
                          </CardTitle>
                          <div className="flex items-center text-sm text-gray-600 mt-1">
                            <Mail className="w-4 h-4 mr-1" />
                            <a className="truncate hover:underline" href={`mailto:${m.mentee_email}`}>{m.mentee_email}</a>
                          </div>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <Badge variant="outline" className="text-xs">{m.status === 'active' ? 'Active' : 'Accepted'}</Badge>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default MentorMentees;
