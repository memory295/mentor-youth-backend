import { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Link } from 'react-router-dom';
import api from '@/services/api';

const Mentors = () => {
  const mentorCategories = [
    { id: 'all', name: 'All Mentors' },
    { id: 'software', name: 'Software Development' },
    { id: 'data', name: 'Data Science & AI' },
    { id: 'design', name: 'UI/UX Design' },
    { id: 'product', name: 'Product Management' },
    { id: 'cyber', name: 'Cybersecurity' }
  ];

  interface BackendMentor {
    id: number;
    full_name: string;
    profile_picture?: string;
  // Backend currently (route /api/mentors) sends field_of_expertise already split into an array.
  // But fallback/newer controller variant may send it as a raw comma-separated string.
  field_of_expertise?: string | string[];
  company?: string;
  bio?: string;
  // Can be a comma-separated string OR a JSON string array (from onboarding which stores JSON.stringify).
  skills?: string;
    years_of_experience?: number;
    linkedin_url?: string;
    github_url?: string;
    completed_mentorships?: number;
    avg_rating?: number;
  }

  interface UIMentor {
    id: number;
    full_name: string;
    profile_picture?: string;
    field_of_expertise?: string;
    company: string;
    expertise: string[];      // canonical array
    categories: string[];     // normalized for tab filtering
    bio: string;
    skills?: string;
    years_of_experience: number;
    linkedin_url?: string;
    github_url?: string;
    completed_mentorships?: number;
    avg_rating?: number;
  }

  const [mentors, setMentors] = useState<UIMentor[]>([]);
  const [activeCategory, setActiveCategory] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchMentors = async (category = 'all') => {
    try {
      setLoading(true);
      const params = category === 'all' ? {} : { skills: category };
      const response = await api.get('/mentors', { params });
      console.log('Mentors fetched:', response.data);

      // Backend returns { success: true, data: [...] }
      const raw: BackendMentor[] = Array.isArray(response.data)
        ? response.data as BackendMentor[]
        : Array.isArray(response.data.data)
          ? response.data.data as BackendMentor[]
          : [];

      // Normalize to UI shape
      const normalized: UIMentor[] = raw.map(m => {
        // Handle expertise/skills from different possible formats
        let expertise: string[] = [];
        // field_of_expertise may be array already or a string
        if (m.field_of_expertise) {
          if (Array.isArray(m.field_of_expertise)) {
            expertise = expertise.concat(
              m.field_of_expertise
                .filter(v => typeof v === 'string')
                .map(s => s.trim())
                .filter(Boolean)
            );
          } else if (typeof m.field_of_expertise === 'string') {
            expertise = expertise.concat(
              m.field_of_expertise
                .split(',')
                .map(s => s.trim())
                .filter(Boolean)
            );
          }
        }
        // skills may be comma-separated or JSON stringified array
        if (m.skills) {
          let skillsArray: string[] = [];
            const trimmed = m.skills.trim();
            if ((trimmed.startsWith('[') && trimmed.endsWith(']')) || (trimmed.startsWith('"['))) {
              try {
                const parsed = JSON.parse(trimmed);
                if (Array.isArray(parsed)) {
                  skillsArray = parsed.filter(v => typeof v === 'string').map(s => s.trim()).filter(Boolean);
                }
              } catch {
                // fallback to comma split below
              }
            }
            if (skillsArray.length === 0) {
              skillsArray = m.skills.split(',').map(s => s.trim()).filter(Boolean);
            }
            expertise = expertise.concat(skillsArray);
        }
        // De-duplicate while preserving order
        const seen = new Set();
        expertise = expertise.filter(item => {
          if (!item || seen.has(item.toLowerCase())) return false;
          seen.add(item.toLowerCase());
          return true;
        });
        if (expertise.length === 0) {
          expertise = ['General Mentoring'];
        }
        
        const categories = expertise
          .filter(e => typeof e === 'string')
          .map(e => e.toLowerCase())
          .map(e => e.replace(/[^a-z0-9]+/g,'').trim())
          .filter(Boolean);
        
        return {
          id: m.id,
          full_name: m.full_name,
          profile_picture: m.profile_picture,
          field_of_expertise: Array.isArray(m.field_of_expertise)
            ? m.field_of_expertise.join(', ')
            : (m.field_of_expertise || ''),
          company: m.company || 'Not specified',
          expertise,
          categories,
          bio: m.bio || 'Experienced professional ready to share knowledge and guide the next generation.',
          skills: m.skills,
          years_of_experience: m.years_of_experience || 0,
          linkedin_url: m.linkedin_url,
          github_url: m.github_url,
          completed_mentorships: m.completed_mentorships || 0,
          avg_rating: m.avg_rating || 0
        };
      });

      setMentors(normalized);
    } catch (err) {
      console.error('Error fetching mentors:', err);
      setError('Failed to load mentors. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMentors(activeCategory);
  }, [activeCategory]);

  const MentorCard = ({ mentor }: { mentor: UIMentor }) => (
    <Card className="h-full">
      <CardContent className="p-6">
        <div className="flex flex-col h-full">
          <div className="mb-4">
            {/* Profile Picture */}
            <div className="w-20 h-20 rounded-full overflow-hidden mb-3 bg-must-blue/10 flex items-center justify-center">
              {mentor.profile_picture ? (
                <img 
                  src={mentor.profile_picture} 
                  alt={mentor.full_name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-xl font-bold text-must-blue">
                  {mentor.full_name.split(' ').map(n => n[0]).join('')}
                </span>
              )}
            </div>
            
            {/* Key Info #1: Name & Expertise */}
            <h3 className="text-xl font-semibold">{mentor.full_name}</h3>
            <p className="text-must-blue-dark font-medium">
              {Array.isArray(mentor.expertise) 
                ? mentor.expertise.slice(0,2).join(', ') 
                : mentor.field_of_expertise || 'Mentor'}
            </p>
            
            {/* Key Info #2: Company & Experience */}
            <p className="text-gray-600 text-sm">
              {mentor.company && `${mentor.company} • `}
              {mentor.years_of_experience} years experience
            </p>
          </div>
          
          {/* Key Info #3: Skills */}
          <div className="mb-4 flex flex-wrap gap-2">
            {(Array.isArray(mentor.expertise) ? mentor.expertise :
              mentor.skills ? mentor.skills.split(',').map(s => s.trim()) :
              [mentor.field_of_expertise || 'General Mentoring']
            )
              .filter(s => typeof s === 'string' && s.length > 0)
              .slice(0, 3)
              .map((skill, i) => (
                <Badge key={i} variant="outline" className="bg-must-blue/5">
                  {skill}
                </Badge>
              ))}
          </div>
          
          {/* Key Info #4: Bio */}
          <p className="text-sm mb-4 flex-grow line-clamp-3">
            {mentor.bio || 'Experienced professional ready to share knowledge and guide the next generation.'}
          </p>
          
          <div className="mt-auto">
            {/* Availability removed (no backend field). Could compute later. */}
            <Button asChild className="w-full">
              <Link to={`/mentors/${mentor.id}/request`}>Request Mentorship</Link>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        {/* Hero Section */}
        <div className="bg-must-blue-dark text-white py-16">
          <div className="container px-4 md:px-6 mx-auto">
            <div className="text-center">
              <h1 className="text-3xl md:text-4xl font-bold mb-4">Our Mentors</h1>
              <p className="text-xl max-w-2xl mx-auto text-must-blue-light">
                Connect with experienced professionals who are passionate about helping the next generation of tech leaders.
              </p>
            </div>
          </div>
        </div>

        {/* Mentors Section */}
        <div className="container px-4 md:px-6 mx-auto py-12">
          <div className="mb-10">
            <h2 className="text-2xl font-bold mb-4 text-center">Find Your Perfect Mentor</h2>
            <p className="text-center max-w-3xl mx-auto text-gray-600">
              Our mentors are industry professionals and experts who volunteer their time to help you develop your skills, 
              advance your career, and navigate the tech industry.
            </p>
          </div>
          
          {error && (
            <div className="text-center text-red-500 mb-6">
              {error}
            </div>
          )}

          {loading ? (
            <div className="text-center">Loading mentors...</div>
          ) : (
            <Tabs value={activeCategory} onValueChange={setActiveCategory} className="w-full">
              <div className="flex justify-center mb-8">
                <TabsList className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
                  {mentorCategories.map((category) => (
                    <TabsTrigger key={category.id} value={category.id}>
                      {category.name}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </div>
              
              {mentorCategories.map((category) => (
                <TabsContent key={category.id} value={category.id}>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {mentors.length > 0 ? (
                      mentors
                        .filter(mentor => category.id === 'all' || mentor.categories.includes(category.id))
                        .map(mentor => (
                          <MentorCard key={mentor.id} mentor={mentor} />
                        ))
                    ) : (
                      <div className="col-span-full text-center text-gray-600">
                        No mentors found for this category.
                      </div>
                    )}
                  </div>
                </TabsContent>
              ))}
            </Tabs>
          )}
          
          <div className="mt-16 text-center">
            <h2 className="text-2xl font-bold mb-4">Want to Become a Mentor?</h2>
            <p className="max-w-2xl mx-auto text-gray-600 mb-6">
              Are you a tech professional looking to give back to the community? Join our mentor network and help shape the next generation of tech leaders.
            </p>
            <Button asChild size="lg">
              <Link to="/register">Join As Mentor</Link>
            </Button>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Mentors;