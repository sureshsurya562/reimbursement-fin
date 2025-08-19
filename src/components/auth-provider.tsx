"use client";

import { createContext, useState, useEffect, type ReactNode } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { Skeleton } from '@/components/ui/skeleton';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isDomainValid: boolean | null;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

const VALID_DOMAIN = "nxtwave.com";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDomainValid, setIsDomainValid] = useState<boolean | null>(null);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setUser(user);
        const emailDomain = user.email?.split('@')[1];
        if (emailDomain === VALID_DOMAIN) {
          setIsDomainValid(true);
          if (pathname === '/' || pathname === '/unauthorized') {
            router.push('/dashboard');
          }
        } else {
          setIsDomainValid(false);
          if (pathname !== '/unauthorized') {
            router.push('/unauthorized');
          }
        }
      } else {
        setUser(null);
        setIsDomainValid(null);
        if (pathname !== '/' && pathname !== '/unauthorized') {
            router.push('/');
        }
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [router, pathname]);
  
  if (loading) {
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

  // Prevent rendering children for paths that will redirect
  if (!user && (pathname.startsWith('/dashboard') || pathname.startsWith('/profile'))) {
    return null;
  }
   if (user && !isDomainValid && pathname !== '/unauthorized') {
    return null;
   }
   if (user && isDomainValid && (pathname === '/' || pathname === '/unauthorized')) {
    return null;
   }


  return (
    <AuthContext.Provider value={{ user, loading, isDomainValid }}>
      {children}
    </AuthContext.Provider>
  );
}
