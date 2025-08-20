
'use client';

import { useAuth } from '@/hooks/use-auth';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function DashboardPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login');
    }
  }, [user, loading, router]);

   useEffect(() => {
    if (!loading && user) {
      // Assuming all users are employees for now
      router.replace('/employee');
    }
  }, [user, loading, router]);


  // This will show a loading state while we check for the user.
  // It will be replaced by the redirect logic if the user is not logged in.
  return (
      <div className="flex min-h-screen items-center justify-center">
      <p>Loading...</p>
    </div>
  );
}
