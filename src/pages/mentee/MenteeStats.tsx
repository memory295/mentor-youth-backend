// src/components/mentee/MenteeStats.tsx
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface MenteeStatsProps {
  totalMentors: number;
  completedSessions: number;
  upcomingSessions: number;
  pendingRequests: number;
}

const MenteeStats = ({
  totalMentors,
  completedSessions,
  upcomingSessions,
  pendingRequests,
}: MenteeStatsProps) => {
  const stats = [
    {
      title: 'Total Mentors',
      value: totalMentors,
      description: 'Mentors you are connected with',
    },
    {
      title: 'Completed Sessions',
      value: completedSessions,
      description: 'Sessions you have finished',
    },
    {
      title: 'Upcoming Sessions',
      value: upcomingSessions,
      description: 'Sessions scheduled soon',
    },
    {
      title: 'Pending Requests',
      value: pendingRequests,
      description: 'Requests awaiting approval',
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat, index) => (
        <Card key={index}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stat.value}</div>
            <p className="text-xs text-muted-foreground">{stat.description}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default MenteeStats;