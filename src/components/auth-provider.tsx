
"use client";

import { createContext, useState, useEffect, type ReactNode } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { onAuthStateChanged, getRedirectResult, type User } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { Skeleton } from '@/components/ui/skeleton';

interface AuthContextType {
  user: User | null;
  loading: boolean;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

// These are the routes that are accessible to unauthenticated users.
const PUBLIC_ROUTES = ['/'];

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  // The initial loading state should be true until we have checked the auth state.
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();
  
  useEffect(() => {
    // This effect runs only once on mount to check for a redirect result.
    getRedirectResult(auth)
      .catch((error) => {
        // Handle errors here, such as the user closing the sign-in window.
        console.error("Error from redirect result:", error);
      })
      .finally(() => {
        // After checking for a redirect, we start listening for auth state changes.
        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
          setUser(currentUser);
          // Once we get the first auth state, we are no longer loading.
          setLoading(false);
        });
        
        // Cleanup the subscription when the component unmounts.
        return () => unsubscribe();
      });
  }, []);

  useEffect(() => {
    // This effect handles all routing logic based on the auth state.
    // It does nothing while the auth state is still loading.
    if (loading) {
      return; 
    }

    const isPublicRoute = PUBLIC_ROUTES.includes(pathname);

    if (user && isPublicRoute) {
        // If the user is logged in and on a public route (like the login page),
        // redirect them to the dashboard.
        router.push('/dashboard');
    } else if (!user && !isPublicRoute) {
        // If the user is not logged in and not on a public route,
        // redirect them to the login page.
        router.push('/');
    }

  }, [user, loading, pathname, router]);
  
  // While loading, or if a redirect is imminent, show a full-page skeleton screen
  // to prevent content flashing.
  const isPublicRoute = PUBLIC_ROUTES.includes(pathname);
  const showSkeleton = loading || (user && isPublicRoute) || (!user && !isPublicRoute);

  if (showSkeleton) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <div className="flex flex-col items-center space-y-4">
            <Skeleton className="h-12 w-12 rounded-full" />
            <Skeleton className="h-4 w-[250px]" />
            <Skeleton className="h-4 w-[200px]" />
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
