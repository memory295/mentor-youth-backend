// src/components/onboarding/mentee/mentee-types.ts
import { z } from 'zod';

export const menteeOnboardingSchema = z.object({
  fullName: z.string().min(1, 'Full name is required'),
  current_education: z.string().min(1, 'Current education is required'),
  graduation_year: z.number().min(1900, 'Invalid graduation year').max(2100, 'Invalid graduation year'),
  interests: z.string().optional(),
  goals: z.string().optional(),
  preferredCommunication: z.string().optional(),
  availability: z.string().optional(),
  timezone: z.string().optional(),
  linkedin: z.string().optional(),
  github: z.string().optional(),
  portfolio: z.string().optional(),
});

export type MenteeOnboardingFormValues = z.infer<typeof menteeOnboardingSchema>;

// Dashboard types
export interface ActiveMentorship {
  id: number;
  mentor_name: string;
  mentor_title: string;
  mentor_company: string;
  status: string;
  start_date: string;
  goals: string[];
}

export interface UpcomingSession {
  id: number;
  mentor_name: string;
  session_title: string;
  scheduled_date: string;
  status: string;
}

export interface MenteeDashboardData {
  totalMentors: number;
  completedSessions: number;
  upcomingSessions: number;
  pendingRequests: number;
  activeMentorships: ActiveMentorship[];
  upcomingSessionsList: UpcomingSession[];
}