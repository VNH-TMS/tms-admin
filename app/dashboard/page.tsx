import { Metadata } from 'next';
import DashboardLayout from './DashboardLayout';
import UsersList from './UsersList';

export const metadata: Metadata = {
  title: 'TMS Admin | Dashboard',
  description: 'Admin dashboard with users management',
};

export default function DashboardPage() {
  return (
    <DashboardLayout>
      <UsersList />
    </DashboardLayout>
  );
}
