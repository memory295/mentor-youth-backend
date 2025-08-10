import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, Book, Calendar } from 'lucide-react';

interface Stats {
  totalUsers: number;
  mentors: number;
  mentees: number;
  activeProjects: number;
  sessions: number;
}

interface AdminStatsProps {
  stats: Stats;
}

const AdminStats = ({ stats }: AdminStatsProps) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
      <Card>
        <CardContent className="p-6 flex flex-row items-center space-x-4">
          <div className="p-2 bg-primary/10 rounded-full">
            <Users className="h-6 w-6 text-primary" />
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground">Total Users</p>
            <h3 className="text-2xl font-bold">{stats.totalUsers}</h3>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="p-6 flex flex-row items-center space-x-4">
          <div className="p-2 bg-must-teal/10 rounded-full">
            <Users className="h-6 w-6 text-must-teal" />
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground">Mentors</p>
            <h3 className="text-2xl font-bold">{stats.mentors}</h3>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="p-6 flex flex-row items-center space-x-4">
          <div className="p-2 bg-must-blue/10 rounded-full">
            <Users className="h-6 w-6 text-must-blue" />
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground">Mentees</p>
            <h3 className="text-2xl font-bold">{stats.mentees}</h3>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="p-6 flex flex-row items-center space-x-4">
          <div className="p-2 bg-must-blue-dark/10 rounded-full">
            <Book className="h-6 w-6 text-must-blue-dark" />
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground">Active Projects</p>
            <h3 className="text-2xl font-bold">{stats.activeProjects}</h3>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="p-6 flex flex-row items-center space-x-4">
          <div className="p-2 bg-primary/10 rounded-full">
            <Calendar className="h-6 w-6 text-primary" />
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground">Sessions</p>
            <h3 className="text-2xl font-bold">{stats.sessions}</h3>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminStats;