// src/components/mentee/MenteeActiveProjects.tsx
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';

export interface ActiveMentorship {
  id: number;
  mentor_name: string;
  mentor_title: string;
  mentor_company: string;
  status: string;
  start_date: string;
  goals: string[];
}

interface MenteeActiveProjectsProps {
  mentorships: ActiveMentorship[];
}

const MenteeActiveProjects = ({ mentorships }: MenteeActiveProjectsProps) => {
  return (
    <div className="border rounded-lg">
      <div className="p-4 border-b">
        <h2 className="text-xl font-semibold">Active Mentorships</h2>
      </div>
      <div className="overflow-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Mentor</TableHead>
              <TableHead>Title</TableHead>
              <TableHead>Company</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Start Date</TableHead>
              <TableHead>Goals</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {mentorships.length > 0 ? (
              mentorships.map((mentorship) => (
                <TableRow key={mentorship.id}>
                  <TableCell className="font-medium">{mentorship.mentor_name}</TableCell>
                  <TableCell>{mentorship.mentor_title}</TableCell>
                  <TableCell>{mentorship.mentor_company}</TableCell>
                  <TableCell>
                    <Badge variant={mentorship.status === 'active' ? 'default' : 'secondary'}>
                      {mentorship.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {new Date(mentorship.start_date).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="max-w-xs truncate">
                    {mentorship.goals.join(', ')}
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                  No active mentorships found
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default MenteeActiveProjects;