import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import DashboardLayout from '@/components/DashboardLayout';
import { ExternalLink, GraduationCap, User, Mail } from 'lucide-react';
import api from '@/services/api';

interface Mentee {
  id: number;
  user_id: number;
  full_name: string;
  email: string;
  profile_picture?: string;
  current_education: string;
  graduation_year?: number;
  interests?: string;
  goals?: string;
  linkedin_url?: string;
  github_url?: string;
  portfolio_url?: string;
  status: string;
  created_at: string;
}

const MentorMentees = () => {
  const [mentees, setMentees] = useState<Mentee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchMentees();
  }, []);

  const fetchMentees = async () => {
    try {
      setLoading(true);
      const response = await api.get('/mentee');
      setMentees(response.data.data || response.data);
    } catch (err) {
      console.error('Error fetching mentees:', err);
      setError('Failed to fetch mentees');
    } finally {
      setLoading(false);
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
          <Button onClick={fetchMentees} className="mt-4">
            Try Again
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="mentor">
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold">Active Mentees</h1>
          <Badge variant="secondary">{mentees.length} mentees</Badge>
        </div>

        {mentees.length === 0 ? (
          <div className="text-center py-12">
            <User className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No mentees found</h3>
            <p className="text-gray-600">There are currently no active mentees in the system.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {mentees.map((mentee) => (
              <Card key={mentee.id} className="hover:shadow-md transition-shadow">
                <CardHeader className="pb-4">
                  <div className="flex items-center space-x-4">
                    <Avatar className="h-16 w-16">
                      <AvatarImage 
                        src={mentee.profile_picture} 
                        alt={mentee.full_name}
                      />
                      <AvatarFallback className="bg-blue-100 text-blue-600 text-lg font-semibold">
                        {getInitials(mentee.full_name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <CardTitle className="text-lg font-semibold truncate">
                        {mentee.full_name}
                      </CardTitle>
                      <div className="flex items-center text-sm text-gray-600 mt-1">
                        <Mail className="w-4 h-4 mr-1" />
                        <span className="truncate">{mentee.email}</span>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                
                <CardContent className="space-y-4">
                  {/* Education */}
                  {mentee.current_education && (
                    <div className="flex items-center text-sm">
                      <GraduationCap className="w-4 h-4 mr-2 text-blue-600" />
                      <div>
                        <p className="font-medium">{mentee.current_education}</p>
                        {mentee.graduation_year && (
                          <p className="text-gray-600">Class of {mentee.graduation_year}</p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Interests */}
                  {mentee.interests && (
                    <div>
                      <p className="text-sm font-medium mb-2">Interests:</p>
                      <div className="flex flex-wrap gap-1">
                        {formatInterests(mentee.interests).slice(0, 3).map((interest, index) => (
                          <Badge key={index} variant="outline" className="text-xs">
                            {interest}
                          </Badge>
                        ))}
                        {formatInterests(mentee.interests).length > 3 && (
                          <Badge variant="outline" className="text-xs">
                            +{formatInterests(mentee.interests).length - 3} more
                          </Badge>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Goals */}
                  {mentee.goals && (
                    <div>
                      <p className="text-sm font-medium mb-1">Goals:</p>
                      <p className="text-sm text-gray-600 truncate">
                        {mentee.goals.length > 100 ? `${mentee.goals.substring(0, 100)}...` : mentee.goals}
                      </p>
                    </div>
                  )}

                  {/* Links */}
                  <div className="flex space-x-2 pt-2">
                    {mentee.linkedin_url && (
                      <Button
                        size="sm"
                        variant="outline"
                        asChild
                      >
                        <a 
                          href={mentee.linkedin_url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="flex items-center"
                        >
                          <ExternalLink className="w-3 h-3 mr-1" />
                          LinkedIn
                        </a>
                      </Button>
                    )}
                    
                    {mentee.github_url && (
                      <Button
                        size="sm"
                        variant="outline"
                        asChild
                      >
                        <a 
                          href={mentee.github_url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="flex items-center"
                        >
                          <ExternalLink className="w-3 h-3 mr-1" />
                          GitHub
                        </a>
                      </Button>
                    )}
                    
                    {mentee.portfolio_url && (
                      <Button
                        size="sm"
                        variant="outline"
                        asChild
                      >
                        <a 
                          href={mentee.portfolio_url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="flex items-center"
                        >
                          <ExternalLink className="w-3 h-3 mr-1" />
                          Portfolio
                        </a>
                      </Button>
                    )}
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

export default MentorMentees;
