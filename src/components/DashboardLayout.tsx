// src/components/DashboardLayout.tsx
import { ReactNode } from 'react';
import DashboardSidebar from './DashboardSidebar';
import DashboardHeader from './DashboardHeader';

// Consider moving this to a shared types file if used elsewhere
export type UserRole = 'admin' | 'mentor' | 'mentee';

interface DashboardLayoutProps {
  children: ReactNode;
  role: UserRole;
}

const DashboardLayout = ({ children, role }: DashboardLayoutProps) => {
  return (
    <div className="flex min-h-screen bg-muted/20">
      <DashboardSidebar role={role} />
      <div className="flex flex-col flex-1 overflow-hidden">
        <DashboardHeader role={role} />
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          {children}
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;