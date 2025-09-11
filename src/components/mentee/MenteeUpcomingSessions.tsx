
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar, Clock } from "lucide-react";
import { Link } from "react-router-dom";

interface MenteeUpcomingSessionsProps {
  sessions: Array<{
    id: number;
    mentor_name: string;
    session_title: string;
    scheduled_date: string;
    status: string;
  }>;
}

const MenteeUpcomingSessions = ({ sessions = [] }: MenteeUpcomingSessionsProps) => {

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Upcoming Sessions</CardTitle>
          <CardDescription>Your scheduled mentorship sessions</CardDescription>
        </div>
        <Button variant="outline" asChild>
          <Link to="/mentee/sessions">View All Sessions</Link>
        </Button>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {sessions.map((session) => (
            <div
              key={session.id}
              className="flex flex-col md:flex-row justify-between p-4 border rounded-md hover:bg-muted/50 transition-colors"
            >
              <div className="space-y-2">
                <h4 className="font-semibold">{session.session_title}</h4>
                <p className="text-sm text-muted-foreground">with {session.mentor_name}</p>
                <div className="flex items-center space-x-4 text-sm">
                  <span className="flex items-center">
                    <Calendar className="w-4 h-4 mr-1" />
                    {new Date(session.scheduled_date).toLocaleDateString()}
                  </span>
                  <span className="flex items-center">
                    <Clock className="w-4 h-4 mr-1" />
                    {new Date(session.scheduled_date).toLocaleTimeString()}
                  </span>
                </div>
              </div>
              <div className="mt-4 md:mt-0 flex items-center space-x-2">
                <Button asChild>
                  <Link to={`/mentee/sessions/${session.id}`}>
                    View Details
                  </Link>
                </Button>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default MenteeUpcomingSessions;
