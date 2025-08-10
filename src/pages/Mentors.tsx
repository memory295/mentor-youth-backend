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

  const [mentors, setMentors] = useState([]);
  const [activeCategory, setActiveCategory] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchMentors = async (category = 'all') => {
    try {
      setLoading(true);
      const params = category === 'all' ? {} : { skills: category };
      const response = await api.get('/mentors', { params });
      console.log('Mentors fetched:', response.data);
      setMentors(response.data.mentors || []);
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

  const MentorCard = ({ mentor }) => (
    <Card className="h-full">
      <CardContent className="p-6">
        <div className="flex flex-col h-full">
          <div className="mb-4">
            <div className="w-20 h-20 bg-must-blue/10 rounded-full flex items-center justify-center mb-3">
              <span className="text-xl font-bold text-must-blue">
                {mentor.name.split(' ').map(n => n[0]).join('')}
              </span>
            </div>
            <h3 className="text-xl font-semibold">{mentor.name}</h3>
            <p className="text-must-blue-dark">{mentor.title}</p>
            <p className="text-gray-500 text-sm">{mentor.company}</p>
          </div>
          
          <div className="mb-4 flex flex-wrap gap-2">
            {mentor.skills.map((skill, i) => (
              <Badge key={i} variant="outline" className="bg-must-blue/5">
                {skill}
              </Badge>
            ))}
          </div>
          
          <p className="text-sm mb-4 flex-grow">{mentor.bio}</p>
          
          <div className="mt-auto">
            <p className="text-sm text-gray-600 mb-3">
              <strong>Availability:</strong> {mentor.availability}
            </p>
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