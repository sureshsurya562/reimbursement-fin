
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
  const [isSigningIn, setIsSigningIn] = useState(true); // Default to true to handle redirect state

  useEffect(() => {
    // This effect runs once on mount to check for a redirect result.
    const checkRedirectResult = async () => {
      try {
        const result = await getRedirectResult(auth);
        if (result) {
          // User signed in. AuthProvider will handle the redirect.
          // No need to do anything here, just let the AuthProvider work.
          console.log("Sign-in successful via redirect.", result.user);
        }
      } catch (error: any) {
        // Handle specific errors, like user cancelling the popup
        if (error.code !== 'auth/user-cancelled') {
           toast({
              title: "Sign-in Failed",
              description: `There was an error during sign-in: ${error.message}`,
              variant: "destructive",
          });
        }
        console.error("Error during redirect check:", error);
      } finally {
        // Whether there was a result or not, we can stop showing the "Signing in..." state
        setIsSigningIn(false);
      }
    };

    checkRedirectResult();
  }, [toast]);
  

  const handleGoogleSignIn = async () => {
    const provider = new GoogleAuthProvider();
    setIsSigningIn(true);
    try {
      await signInWithRedirect(auth, provider);
      // The user will be redirected away, and the checkRedirectResult effect will handle the result on return.
    } catch (error: any) {
      console.error("Error starting Google sign-in:", error);
      toast({
        title: "Sign-in Failed",
        description: `Could not start the sign-in process: ${error.message}`,
        variant: "destructive",
      });
      setIsSigningIn(false);
    }
  };
  
  // AuthProvider handles redirects. If a user is logged in, it will redirect
  // to /dashboard. We return null here to avoid a flash of the login page.
  if (user) {
    return null;
  }
  
  // Show a loading state while checking for redirect or if AuthProvider is loading.
  const showLoadingState = loading || isSigningIn;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background p-8">
      <div className="w-full max-w-md text-center">
        <h1 className="text-4xl font-bold tracking-tight text-foreground mb-4 font-headline">
          Welcome to Reimbursement Flow
        </h1>
        <p className="text-lg text-muted-foreground mb-8">
          Sign in to manage your reimbursements with ease.
        </p>
        <Button onClick={handleGoogleSignIn} size="lg" className="w-full max-w-xs mx-auto" disabled={showLoadingState}>
          <LogIn className="mr-2 h-5 w-5" />
          {showLoadingState ? "Signing in..." : "Sign in with Google"}
        </Button>
      </div>
    </main>
  );
}
