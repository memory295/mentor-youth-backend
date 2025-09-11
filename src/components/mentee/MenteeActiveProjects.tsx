
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "react-router-dom";

interface MenteeActiveProjectsProps {
  mentorships: Array<{
    id: number;
    mentor_name: string;
    mentor_title: string;
    mentor_company: string;
    status: string;
    start_date: string;
    goals: string[];
  }>;
}

const MenteeActiveProjects = ({ mentorships }: MenteeActiveProjectsProps) => {

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Active Mentorships</CardTitle>
          <CardDescription>Your ongoing mentorship relationships</CardDescription>
        </div>
        <Button variant="outline" asChild>
          <Link to="/mentee/mentors">View All Mentors</Link>
        </Button>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {mentorships.map((mentorship) => (
            <div key={mentorship.id} className="p-4 border rounded-md hover:bg-muted/50 transition-colors">
              <div className="flex justify-between items-center mb-2">
                <h4 className="font-semibold">{mentorship.mentor_name}</h4>
                <Button variant="ghost" size="sm" asChild>
                  <Link to={`/mentee/mentors/${mentorship.id}`}>View</Link>
                </Button>
              </div>
              <p className="text-xs text-muted-foreground mb-2">{mentorship.mentor_title} at {mentorship.mentor_company}</p>
              <p className="text-sm mt-2">Goals:</p>
              <ul className="list-disc list-inside text-sm text-muted-foreground mt-1 space-y-1">
                {mentorship.goals.map((goal, idx) => (
                  <li key={idx} className="text-xs">{goal}</li>
                ))}
              </ul>
              <div className="flex justify-between items-center mt-3">
                <span className="text-xs text-muted-foreground">Started: {new Date(mentorship.start_date).toLocaleDateString()}</span>
                <span className="text-xs px-2 py-1 rounded-full bg-green-100 text-green-800">{mentorship.status}</span>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default MenteeActiveProjects;
