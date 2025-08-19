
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
  const isAuthRoute = pathname === '/' || pathname === '/unauthorized';

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    // Don't run router logic until the auth state is confirmed
    if (loading) {
      return; 
    }

    if (user) {
        // User is logged in
        if (isAuthRoute) {
            router.push('/dashboard');
        }
    } else {
        // User is not logged in
        if (isProtectedRoute) {
            router.push('/');
        }
    }

  }, [user, loading, pathname, router, isProtectedRoute, isAuthRoute]);
  
  // While loading, or if a redirect is imminent, show a skeleton screen
  // to prevent content flashing.
  const showSkeleton = loading || (user && isAuthRoute) || (!user && isProtectedRoute);

  if (showSkeleton) {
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
