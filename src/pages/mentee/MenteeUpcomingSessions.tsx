// src/components/mentee/MenteeUpcomingSessions.tsx
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export interface UpcomingSession {
  id: number;
  mentor_name: string;
  session_title: string;
  scheduled_date: string;
  status: string;
}

interface MenteeUpcomingSessionsProps {
  sessions: UpcomingSession[];
}

const MenteeUpcomingSessions = ({ sessions }: MenteeUpcomingSessionsProps) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Upcoming Sessions</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {sessions.length > 0 ? (
          sessions.map((session) => (
            <div key={session.id} className="flex items-center justify-between p-3 border rounded-lg">
              <div className="space-y-1">
                <h3 className="font-medium">{session.session_title}</h3>
                <p className="text-sm text-muted-foreground">
                  With {session.mentor_name}
                </p>
                <p className="text-sm">
                  {new Date(session.scheduled_date).toLocaleString()}
                </p>
              </div>
              <Badge variant="outline">{session.status}</Badge>
            </div>
          ))
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            No upcoming sessions scheduled
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default MenteeUpcomingSessions;