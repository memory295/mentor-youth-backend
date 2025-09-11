import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from "../ui/card";
import { Input } from "../ui/input";
import { Avatar, AvatarImage, AvatarFallback } from "../ui/avatar";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { useToast } from "../../hooks/use-toast";

interface Mentor {
  id: number;
  full_name: string;
  profile_picture: string | null;
  job_title: string;
  company: string;
  field_of_expertise: string[];
  years_of_experience: number;
  bio: string;
  linkedin_url: string | null;
  github_url: string | null;
  available_for_mentorship: boolean;
  completed_mentorships: number;
  avg_rating: number | null;
}

export default function MenteeMentors() {
  const [mentors, setMentors] = useState<Mentor[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchMentors = async () => {
      try {
        // Get the auth token from localStorage
        const token = localStorage.getItem('authToken');
        const headers: HeadersInit = {
          'Content-Type': 'application/json'
        };

        // Add authorization header if token exists
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }

        const response = await fetch('/api/mentors', {
          headers
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => null);
          throw new Error(errorData?.message || 'Failed to fetch mentors');
        }

        const result = await response.json();
        
        // The response should be wrapped in a success and data object
        if (!result.success || !result.data) {
          throw new Error('Invalid response format');
        }

        const mentorsData = result.data;
        // Ensure we have an array of mentors
        if (!Array.isArray(mentorsData)) {
          throw new Error('Invalid mentors data format');
        }

        setMentors(mentorsData);
      } catch (error) {
        console.error('Error fetching mentors:', error);
        toast({
          title: "Error",
          description: "Failed to load mentors. Please try again later.",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchMentors();
  }, [toast, navigate]);

  const filteredMentors = mentors.filter(mentor => {
    const searchLower = searchTerm.toLowerCase();
    return (
      mentor.full_name.toLowerCase().includes(searchLower) ||
      mentor.job_title.toLowerCase().includes(searchLower) ||
      mentor.company.toLowerCase().includes(searchLower) ||
      mentor.field_of_expertise.some(field => 
        field.toLowerCase().includes(searchLower)
      )
    );
  });

  return (
    <div className="container mx-auto py-8">
      <div className="mb-6">
        <Input
          type="text"
          placeholder="Search mentors by name, job title, company, or expertise..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="max-w-xl"
        />
      </div>

      {loading ? (
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
        </div>
      ) : filteredMentors.length === 0 ? (
        <div className="text-center text-gray-500">
          No mentors found matching your search criteria.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMentors.map((mentor) => (
            <Card key={mentor.id} className="overflow-hidden">
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <Avatar className="h-16 w-16">
                    {mentor.profile_picture && (
                      <AvatarImage src={mentor.profile_picture} alt={mentor.full_name} />
                    )}
                    <AvatarFallback>{mentor.full_name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold">{mentor.full_name}</h3>
                    <p className="text-sm text-gray-600">{mentor.job_title} at {mentor.company}</p>
                    {mentor.avg_rating && (
                      <p className="text-sm text-yellow-600">
                        Rating: {mentor.avg_rating.toFixed(1)} ⭐
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-4">
                  <div className="flex flex-wrap gap-2 mb-3">
                    {mentor.field_of_expertise.map((field, index) => (
                      <Badge key={index} variant="outline">
                        {field}
                      </Badge>
                    ))}
                  </div>
                  <p className="text-sm text-gray-600 mb-4 line-clamp-3">
                    {mentor.bio}
                  </p>
                  <p className="text-sm text-gray-600 mb-4">
                    {mentor.years_of_experience} years of experience
                  </p>
                  <div className="flex gap-2">
                    {mentor.available_for_mentorship ? (
                      localStorage.getItem('authToken') ? (
                        <Button className="w-full">Request Mentorship</Button>
                      ) : (
                        <Button className="w-full" onClick={() => navigate('/login')}>
                          Login to Request
                        </Button>
                      )
                    ) : (
                      <Button className="w-full" disabled>
                        Currently Unavailable
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
