
import { useEffect, useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, CheckCircle, Clock } from 'lucide-react';
import { toast } from 'sonner';
import api from '@/services/api';

interface Mentor {
  id: number;
  full_name: string;
  profile_picture: string;
  job_title: string;
  company: string;
  field_of_expertise: string[];
  years_of_experience: number;
  bio: string;
  linkedin_url?: string;
  github_url?: string;
  available_for_mentorship: boolean;
  request_status?: 'none' | 'pending' | 'accepted' | 'declined';
}

const fields = [
  { id: 'all', name: 'All Fields' },
  { id: 'software', name: 'Software Development' },
  { id: 'data', name: 'Data Science & AI' },
  { id: 'design', name: 'UI/UX Design' },
  { id: 'product', name: 'Product Management' },
  { id: 'cyber', name: 'Cybersecurity' }
];

const MenteeMentors = () => {
  const [mentors, setMentors] = useState<Mentor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedField, setSelectedField] = useState('all');
  const [requestingMentorship, setRequestingMentorship] = useState<number | null>(null);

  useEffect(() => {
    const fetchMentors = async () => {
      try {
        setLoading(true);
        const response = await api.get('/mentors');
        // Check if the response data has the expected format
        if (Array.isArray(response.data)) {
          setMentors(response.data);
        } else if (Array.isArray(response.data.data)) {
          // If the data is nested under a 'data' property
          setMentors(response.data.data);
        } else {
          console.error('Unexpected API response format:', response.data);
          setError('Invalid data format received from server');
          setMentors([]); // Set empty array as fallback
        }
        setError(null);
      } catch (err: any) {
        console.error('Error fetching mentors:', err);
        setError(err.response?.data?.message || 'Failed to load mentors');
        setMentors([]); // Set empty array on error
      } finally {
        setLoading(false);
      }
    };

    fetchMentors();
  }, []);

  const handleRequestMentorship = async (mentorId: number) => {
    try {
      setRequestingMentorship(mentorId);
      
      await api.post(`/mentors/${mentorId}/request`);
      
      // Update the mentor's request status in the local state
      setMentors(prevMentors =>
        prevMentors.map(mentor =>
          mentor.id === mentorId
            ? { ...mentor, request_status: 'pending' }
            : mentor
        )
      );

      toast.success('Connection request sent successfully!');
    } catch (error: any) {
      console.error('Error requesting mentorship:', error);
      const errorMessage = error.response?.data?.error || 'Failed to send connection request';
      toast.error(errorMessage);
    } finally {
      setRequestingMentorship(null);
    }
  };

  const filteredMentors = mentors.filter(mentor => {
    const matchesSearch = mentor.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         mentor.job_title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         mentor.company.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesField = selectedField === 'all' || 
                        mentor.field_of_expertise.includes(selectedField);

    return matchesSearch && matchesField;
  });

  return (
    <DashboardLayout role="mentee">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Find Mentors</h1>
          <p className="text-muted-foreground">Connect with experienced professionals in your field</p>
        </div>

        {/* Search and Filter Section */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search mentors by name, title, or company"
              className="pl-8"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <Select value={selectedField} onValueChange={setSelectedField}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Select field" />
            </SelectTrigger>
            <SelectContent>
              {fields.map(field => (
                <SelectItem key={field.id} value={field.id}>
                  {field.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Mentors Grid */}
        {loading ? (
          <div className="text-center">Loading mentors...</div>
        ) : error ? (
          <div className="text-red-600 text-center">{error}</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredMentors.map((mentor) => (
              <Card key={mentor.id} className="overflow-hidden">
                <div className="aspect-square relative">
                  <img
                    src={mentor.profile_picture || '/placeholder.svg'}
                    alt={mentor.full_name}
                    className="object-cover w-full h-full"
                  />
                </div>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span>{mentor.full_name}</span>
                    {mentor.available_for_mentorship && (
                      <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                        Available
                      </Badge>
                    )}
                  </CardTitle>
                  <CardDescription>
                    <span className="font-medium block">{mentor.job_title}</span>
                    <span className="text-muted-foreground block">{mentor.company}</span>
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex flex-wrap gap-2">
                      {mentor.field_of_expertise.map((field, index) => (
                        <Badge key={index} variant="secondary">
                          {fields.find(f => f.id === field)?.name || field}
                        </Badge>
                      ))}
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-3">{mentor.bio}</p>
                    <div className="flex gap-2">
                      {!mentor.available_for_mentorship ? (
                        <Button className="w-full" variant="outline" disabled>
                          Not Available
                        </Button>
                      ) : mentor.request_status === 'pending' ? (
                        <Button className="w-full" variant="outline" disabled>
                          <Clock className="w-4 h-4 mr-2" />
                          Request Sent
                        </Button>
                      ) : mentor.request_status === 'accepted' ? (
                        <Button className="w-full" variant="outline" disabled>
                          <CheckCircle className="w-4 h-4 mr-2" />
                          Connected
                        </Button>
                      ) : (
                        <Button 
                          className="w-full"
                          onClick={() => handleRequestMentorship(mentor.id)}
                          disabled={requestingMentorship === mentor.id}
                        >
                          {requestingMentorship === mentor.id ? (
                            <>
                              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                              Sending...
                            </>
                          ) : (
                            'Send Connection Request'
                          )}
                        </Button>
                      )}
                      <Button variant="outline" className="px-3">
                        View Profile
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default MenteeMentors;
