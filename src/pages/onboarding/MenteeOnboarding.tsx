import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/components/ui/use-toast';
import { menteeOnboardingSchema, type MenteeOnboardingFormValues } from '@/components/onboarding/mentee/mentee-types';
import MenteeOnboardingProgress from '@/components/onboarding/mentee/MenteeOnboardingProgress';
import BasicInfoForm from '@/components/onboarding/mentee/BasicInfoForm';
import CareerGoalsForm from '@/components/onboarding/mentee/CareerGoalsForm';
import AvailabilityForm from '@/components/onboarding/mentee/AvailabilityForm';
import api from '@/services/api';

interface UserData {
  id: number;
  email: string;
  full_name: string;
  role: string;
}

const MenteeOnboarding = () => {
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [user, setUser] = useState<UserData | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  // Initialize form with all fields
  const form = useForm<MenteeOnboardingFormValues>({
    resolver: zodResolver(menteeOnboardingSchema),
    defaultValues: {
      fullName: '',
      current_education: '',
      graduation_year: 2025,
      interests: '',
      goals: '',
      preferredCommunication: '',
      availability: '',
      timezone: '',
      linkedin: '',
      github: '',
      portfolio: '',
    }
  });

  // Check authentication and set user data
  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (!userData) {
      toast({
        title: "Authentication Required",
        description: "Please log in to continue with onboarding",
        variant: "destructive"
      });
      navigate('/login');
      return;
    }

    try {
      const parsedUser = JSON.parse(userData);
      if (!parsedUser?.id) {
        throw new Error("Invalid user data");
      }
      setUser(parsedUser);
      
      // Set the fullName from user data
      form.setValue('fullName', parsedUser.full_name || '');
    } catch (error) {
      console.error("Failed to parse user data:", error);
      localStorage.removeItem('user');
      navigate('/login');
    }
  }, [navigate, toast, form]);

  const handleNext = () => {
    setStep(prev => Math.min(prev + 1, 3));
  };

  const handleBack = () => {
    setStep(prev => Math.max(prev - 1, 1));
  };

  const onSubmitBasicInfo = () => {
    handleNext();
  };

  const onSubmitCareerGoals = () => {
    handleNext();
  };

 const onSubmitAvailability = async (values: MenteeOnboardingFormValues) => {
  console.log("Submission payload:", values);
  setIsSubmitting(true);

  try {
    const payload = {
      fullName: values.fullName,
      current_education: values.current_education,
      graduation_year: Number(values.graduation_year),
      interests: values.interests,
      goals: values.goals,
      preferredCommunication: values.preferredCommunication?.trim() || 'Not specified',
      availability: values.availability?.trim() || 'Flexible',
      timezone: values.timezone || null,
      linkedin: values.linkedin || null,
      github: values.github || null,
      portfolio: values.portfolio || null
    };

    if (!payload.fullName || !payload.current_education || !payload.graduation_year) {
      throw new Error("Please fill all required fields");
    }

    const token = localStorage.getItem('token');
    if (!token) {
      throw new Error("Authentication token missing. Please login again.");
    }

    console.log('Sending request to:', api.defaults.baseURL + '/mentee/onboard'); // Debug log

    const response = await api.post('/mentee/onboard', payload, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    if (response.data.success) {
      const payload = response.data.data || response.data; // successResponse wrapper vs raw
      toast({ title: 'Success!', description: payload.message || 'Profile submitted for approval' });
      navigate('/waiting-approval');
      return;
    }
  } catch (error) {
    console.error('Full error:', error);
    const serverError = error.response?.data;
    let errorMessage = "An unexpected error occurred";
    if (typeof serverError?.message === 'string') {
      errorMessage = serverError.message;
    } else if (Array.isArray(serverError?.errors)) {
      errorMessage = serverError.errors.map((e: any) => e.msg || e.message).join(', ');
    } else if (typeof error.message === 'string') {
      errorMessage = error.message;
    }
    toast({
      title: "Error",
      description: errorMessage,
      variant: "destructive"
    });
  } finally {
    setIsSubmitting(false);
  }
};
  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="container max-w-4xl mx-auto">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-must-blue-dark">Mentee Onboarding</h1>
          <p className="text-muted-foreground mt-2">Complete your profile to start your mentorship journey</p>
        </div>

        <MenteeOnboardingProgress currentStep={step} />

        <Card className="shadow-md">
          <CardHeader>
            <CardTitle>
              {step === 1 && "Basic Information"}
              {step === 2 && "Career Goals"}
              {step === 3 && "Availability"}
            </CardTitle>
            <CardDescription>
              {step === 1 && "Tell us about yourself"}
              {step === 2 && "What are you looking to achieve?"}
              {step === 3 && "When are you available to meet with mentors?"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {step === 1 && (
              <BasicInfoForm form={form} onSubmit={onSubmitBasicInfo} />
            )}
            {step === 2 && (
              <CareerGoalsForm 
                form={form} 
                onSubmit={onSubmitCareerGoals}
                onBack={handleBack}
              />
            )}
            {step === 3 && (
              <AvailabilityForm 
                form={form} 
                onSubmit={onSubmitAvailability}
                onBack={handleBack}
                isSubmitting={isSubmitting}
              />
            )}
          </CardContent>
          <CardFooter className="flex justify-center border-t p-4">
            <p className="text-xs text-center text-muted-foreground max-w-md">
              By completing your profile, you agree to our Terms of Service and Privacy Policy. 
              We're excited to have you start your mentorship journey!
            </p>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
};

export default MenteeOnboarding;