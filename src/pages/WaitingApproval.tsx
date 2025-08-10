import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useEffect, useRef, useState } from 'react';
import api from '@/services/api';

// Import your images or use placeholder URLs
import networkingImg from '@/assets/networking.jpg';
import mentorshipImg from '@/assets/mentorship.jpg';
import careerImg from '@/assets/career.jpg';
import eventsImg from '@/assets/events.jpg';
import communityImg from '@/assets/community.jpg';

const WaitingApproval = () => {
  const navigate = useNavigate();
  const carouselRef = useRef<HTMLDivElement>(null);
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    const checkApprovalStatus = async () => {
      try {
        const response = await api.get('/auth/status');
        if (response.data.status === 'active') {
          const dashboard = response.data.role === 'mentee' ? '/mentee/dashboard' : '/mentor/dashboard';
          navigate(dashboard);
        }
      } catch (error) {
        console.error('Status check failed:', error);
      }
    };

    checkApprovalStatus();
    const interval = setInterval(checkApprovalStatus, 30000);
    return () => clearInterval(interval);
  }, [navigate]);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % benefits.length);
    }, 5000); // Increased duration to 5 seconds for better viewing

    return () => clearInterval(interval);
  }, []);

  const benefits = [
    {
      title: "Global Networking",
      description: "Connect with MUST graduates worldwide across all industries",
      image: networkingImg
    },
    {
      title: "Mentorship Programs",
      description: "Give back by mentoring current students or get mentored by experienced alumni",
      image: mentorshipImg
    },
    {
      title: "Career Advancement",
      description: "Access exclusive job opportunities and career resources",
      image: careerImg
    },
    {
      title: "Alumni Events",
      description: "Participate in reunions, workshops, and networking events",
      image: eventsImg
    },
    {
      title: "Strong Community",
      description: "Be part of a supportive community that lasts a lifetime",
      image: communityImg
    }
  ];

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gradient-to-b from-blue-50 to-white">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="max-w-4xl w-full text-center space-y-8"
      >
        <div className="space-y-4">
          <h1 className="text-4xl font-bold text-blue-800">Welcome to MUST Alumni Network!</h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.5 }}
            className="text-xl text-gray-700"
          >
            Your profile is being reviewed by our team. Approval typically takes 1-2 business days.
          </motion.p>
        </div>

        <div className="relative h-[500px] w-full overflow-hidden rounded-lg bg-white shadow-md">
          {/* Benefits Carousel */}
          <motion.div
            ref={carouselRef}
            className="absolute inset-0 flex"
            animate={{ x: `-${currentSlide * 100}%` }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          >
            {benefits.map((benefit, index) => (
              <motion.div
                key={index}
                className="flex-shrink-0 w-full h-full flex flex-col items-center justify-center p-8"
                initial={{ opacity: 0, x: 100 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -100 }}
                transition={{ duration: 0.5 }}
              >
                <div className="max-w-md space-y-6 mb-8">
                  <motion.h2 
                    className="text-3xl font-semibold text-blue-700"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.2 }}
                  >
                    {benefit.title}
                  </motion.h2>
                  <motion.p 
                    className="text-lg text-gray-700"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.4 }}
                  >
                    {benefit.description}
                  </motion.p>
                </div>
                <motion.div 
                  className="w-[400px] h-[250px] rounded-xl overflow-hidden shadow-2xl"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ 
                    opacity: 1, 
                    scale: 1,
                    transition: { 
                      delay: 0.6,
                      type: 'spring',
                      stiffness: 100,
                      damping: 10
                    }
                  }}
                  whileHover={{ scale: 1.03 }}
                >
                  <img 
                    src={benefit.image} 
                    alt={benefit.title}
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                  />
                </motion.div>
              </motion.div>
            ))}
          </motion.div>

          {/* Dots indicator */}
          <div className="absolute bottom-6 left-0 right-0 flex justify-center space-x-2">
            {benefits.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentSlide(index)}
                className={`w-3 h-3 rounded-full transition-all ${currentSlide === index ? 'bg-blue-600 w-6' : 'bg-gray-300'}`}
              />
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row justify-center gap-4 pt-4">
          <Button 
            variant="outline" 
            onClick={() => navigate('/')}
            className="border-blue-500 text-blue-600 hover:bg-blue-50 px-8 py-3 text-lg"
          >
            Return Home
          </Button>
          <Button 
            onClick={() => window.location.reload()}
            className="bg-blue-600 hover:bg-blue-700 px-8 py-3 text-lg"
          >
            Check Approval Status
          </Button>
        </div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2, duration: 0.5 }}
          className="text-sm text-gray-500 pt-4"
        >
          If you have any questions, please contact alumni@must.ac.mw
        </motion.p>
      </motion.div>
    </div>
  );
};

export default WaitingApproval;