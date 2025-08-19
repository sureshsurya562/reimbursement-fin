"use client";

import { GoogleAuthProvider, signInWithRedirect, getRedirectResult } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { LogIn } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function Home() {
  const { toast } = useToast();
  const { user, loading } = useAuth();
  const router = useRouter();
  const [isSigningIn, setIsSigningIn] = useState(false);

  useEffect(() => {
    // getRedirectResult should be checked to see if a redirect-based sign-in just completed.
    const checkRedirect = async () => {
      try {
        console.log("Checking for redirect result...");
        const result = await getRedirectResult(auth);
        if (result) {
          // User is signed in. The AuthProvider will handle the redirect to /dashboard.
          console.log("Redirect result found, user signed in:", result.user);
        } else {
          console.log("No redirect result found.");
        }
      } catch (error: any) {
        console.error("Error getting redirect result in useEffect:", error);
        // Do not show a toast for user-cancelled operations.
        if (error.code !== 'auth/user-cancelled') {
             toast({
                title: "Sign-in Failed",
                description: `There was an error during sign-in: ${error.message}`,
                variant: "destructive",
            });
        }
      }
    };
    checkRedirect();
  }, [toast]);
  

  const handleGoogleSignIn = async () => {
    const provider = new GoogleAuthProvider();
    setIsSigningIn(true);
    try {
      // We use signInWithRedirect which is more robust than popups.
      await signInWithRedirect(auth, provider);
    } catch (error: any) {
      console.error("Error signing in with Google:", error);
      toast({
        title: "Sign-in Failed",
        description: `There was an error signing in with Google: ${error.message}`,
        variant: "destructive",
      });
      setIsSigningIn(false);
    }
  };
  
  // AuthProvider handles the loading and redirect states. 
  // We can just render the page content.
  if (user) {
    // If user is logged in, AuthProvider will redirect to /dashboard.
    // We can return null here to avoid a flash of the login page.
    return null;
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background p-8">
      <div className="w-full max-w-md text-center">
        <h1 className="text-4xl font-bold tracking-tight text-foreground mb-4 font-headline">
          Welcome to Reimbursement Flow
        </h1>
        <p className="text-lg text-muted-foreground mb-8">
          Sign in to manage your reimbursements with ease.
        </p>
        <Button onClick={handleGoogleSignIn} size="lg" className="w-full max-w-xs mx-auto" disabled={isSigningIn || loading}>
          <LogIn className="mr-2 h-5 w-5" />
          {isSigningIn || loading ? "Signing in..." : "Sign in with Google"}
        </Button>
      </div>
    </main>
  );
}
