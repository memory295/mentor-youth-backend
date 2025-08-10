// src/types/mentee.ts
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