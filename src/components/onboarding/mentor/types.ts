import { z } from 'zod';

export const onboardingSchema = z.object({
  fullName: z.string().min(2, { message: 'Full name must be at least 2 characters.' }),
  jobTitle: z.string().min(2, { message: 'Job title is required.' }),
  company: z.string().min(2, { message: 'Company name is required.' }),
  yearsOfExperience: z.string().optional(),
  skills: z.string().optional(),
  bio: z.string().optional(),
  linkedIn: z.string().optional(),
  github: z.string().optional(),
  availability: z.string().optional()
});

export type OnboardingFormValues = z.infer<typeof onboardingSchema>;

// Add this export
export interface MentorProfile {
  id: number;
  user_id: number;
  full_name: string;
  job_title: string;
  company: string;
  years_of_experience: number;
  skills: string[];
  bio: string;
  linkedin_url: string | null;
  github_url: string | null;
  availability: string;
  is_profile_complete: boolean;
  created_at: string;
  updated_at: string;
}