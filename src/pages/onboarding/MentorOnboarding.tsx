import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { onboardingSchema, type OnboardingFormValues, type MentorProfile } from '@/components/onboarding/mentor/types';
import OnboardingProgress from '@/components/onboarding/mentor/OnboardingProgress';
import BasicInfoForm from '@/components/onboarding/mentor/BasicInfoForm';
import ExpertiseForm from '@/components/onboarding/mentor/ExpertiseForm';
import AvailabilityForm from '@/components/onboarding/mentor/AvailabilityForm';
import api from '@/services/api';

interface OnboardingResponse {
  success: boolean;
  message: string;
  data?: {
    profileId: number;
    redirectTo: string;
    approvalStatus: string;
  };
  error?: string;
  code?: string;
}

const MentorOnboarding = () => {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState<Partial<OnboardingFormValues>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const form = useForm<OnboardingFormValues>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      fullName: '',
      jobTitle: '',
      company: '',
      yearsOfExperience: '',
      skills: '',
      bio: '',
      linkedIn: '',
      github: '',
      availability: '',
    }
  });

  const onSubmitBasicInfo = (values: Partial<OnboardingFormValues>) => {
    setFormData({ ...formData, ...values });
    setStep(2);
  };

  const onSubmitExpertise = (values: Partial<OnboardingFormValues>) => {
    setFormData({ ...formData, ...values });
    setStep(3);
  };

  const onSubmitAvailability = async (values: OnboardingFormValues) => {
    const token = localStorage.getItem('token');
    if (!token) {
      toast({ title: "Authentication Error", description: "Please log in again", variant: "destructive" });
      navigate('/login');
      return;
    }

    try {
      setIsSubmitting(true);
      
      const payload = {
        ...formData,
        ...values,
        yearsOfExperience: Number(values.yearsOfExperience) || 0
      };

      const response = await api.post('/mentors/onboard', payload, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.data.success) {
        toast({
          title: "Success",
          description: response.data.message || "Profile submitted successfully",
          variant: "default"
        });
        navigate(response.data.data.redirectTo);
      }
    } catch (error: any) {
      console.error('Submission error:', error);
      
      let errorMessage = "Failed to submit profile";
      if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      }
      if (error.response?.status === 403) {
        errorMessage = error.response.data.error || "You don't have permission to complete onboarding. Please ensure you are registered as a mentor.";
      } else if (error.response?.status === 401) {
        errorMessage = "Session expired. Please log in again.";
        navigate('/login');
      } else if (error.response?.data?.missingFields) {
        errorMessage = `Missing required fields: ${error.response.data.missingFields.join(', ')}`;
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
          <h1 className="text-3xl font-bold text-must-blue-dark">Mentor Onboarding</h1>
          <p className="text-muted-foreground mt-2">Complete your profile to start mentoring</p>
        </div>

        <OnboardingProgress currentStep={step} />

        <Card className="shadow-md">
          <CardHeader>
            <CardTitle>
              {step === 1 && "Basic Information"}
              {step === 2 && "Your Expertise"}
              {step === 3 && "Availability"}
            </CardTitle>
            <CardDescription>
              {step === 1 && "Tell us about yourself"}
              {step === 2 && "What skills and experience can you share?"}
              {step === 3 && "When are you available to mentor?"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {step === 1 && (
              <BasicInfoForm form={form} onSubmit={onSubmitBasicInfo} />
            )}
            {step === 2 && (
              <ExpertiseForm 
                form={form} 
                onSubmit={onSubmitExpertise}
                onBack={() => setStep(1)}
              />
            )}
            {step === 3 && (
              <AvailabilityForm 
                form={form} 
                onSubmit={onSubmitAvailability}
                onBack={() => setStep(2)}
                isSubmitting={isSubmitting}
              />
            )}
          </CardContent>
          <CardFooter className="flex justify-center border-t p-4">
            <p className="text-xs text-center text-muted-foreground max-w-md">
              By completing your profile, you agree to our Terms of Service and Privacy Policy. 
              We're excited to have you join our mentorship community!
            </p>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
};

export default MentorOnboarding;