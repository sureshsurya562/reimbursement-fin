
'use client';

import { useAuth } from '@/hooks/use-auth';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function DashboardPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) {
      // Assuming all users are employees for now
      router.replace('/employee');
    }
  }, [user, loading, router]);

  if (loading || !user) {
    return (
       <div className="flex min-h-screen items-center justify-center">
        <p>Loading...</p>
      </div>
    );
  }

  // This content will be briefly visible before redirect
  return (
    <div className="flex min-h-screen items-center justify-center">
      <p>Redirecting to your dashboard...</p>
    </div>
  );
}
