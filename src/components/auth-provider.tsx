
"use client";

import { createContext, useState, useEffect, type ReactNode } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { Skeleton } from '@/components/ui/skeleton';

interface AuthContextType {
  user: User | null;
  loading: boolean;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();
  
  const isProtectedRoute = pathname.startsWith('/dashboard') || pathname.startsWith('/profile');
  const isLoginPage = pathname === '/';

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (loading) {
      return; // Don't do anything until auth state is confirmed
    }

    if (user && isLoginPage) {
      // If the user is logged in and on the login page, redirect to dashboard.
      router.push('/dashboard');
    } else if (!user && isProtectedRoute) {
      // If the user is not logged in and trying to access a protected route, redirect to login.
      router.push('/');
    }

  }, [user, loading, pathname, router, isProtectedRoute, isLoginPage]);
  
  // While loading, or if a redirect is about to happen, show a skeleton screen.
  // This prevents content flashing.
  if (loading || (user && isLoginPage) || (!user && isProtectedRoute)) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <div className="flex flex-col items-center space-y-4">
            <Skeleton className="h-24 w-24 rounded-full" />
            <Skeleton className="h-6 w-[250px]" />
            <Skeleton className="h-4 w-[200px]" />
            <Skeleton className="h-10 w-[150px] mt-4" />
        </div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, loading }}>
      {children}
    </AuthContext.Provider>
  );
}
