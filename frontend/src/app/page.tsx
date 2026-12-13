'use client';

import { useAuth } from '@/context/AuthContext';
import { PageSpinner } from '@/components/ui/Spinner';
import { LandingPage } from '@/components/landing/LandingPage';
import { DashboardView } from '@/components/dashboard/DashboardView';

export default function HomePage() {
  const { user, loading } = useAuth();

  if (loading) return <PageSpinner />;
  if (!user) return <LandingPage />;
  return <DashboardView />;
}
