'use client';

import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { LogIn } from 'lucide-react';

export default function Home() {
  const { signIn, loading, user } = useAuth();

  if (loading || user) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center p-24">
        <div className="text-center">
          <p className="mt-6 text-lg leading-8 text-muted-foreground">
            Loading...
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24">
      <div className="text-center">
        <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-6xl">
          Welcome to Reimbursement Flow
        </h1>
        <p className="mt-6 text-lg leading-8 text-muted-foreground">
          Sign in to manage your reimbursements.
        </p>
        <div className="mt-10">
          <Button onClick={signIn}>
            <LogIn className="mr-2 h-4 w-4" /> Sign In with Google
          </Button>
        </div>
      </div>
    </main>
  );
}
