
"use client";

import { GoogleAuthProvider, signInWithRedirect, getRedirectResult } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { LogIn } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useEffect, useState } from "react";

export default function Home() {
  const { toast } = useToast();
  const { user, loading } = useAuth();
  const [isProcessingSignIn, setIsProcessingSignIn] = useState(true);

  useEffect(() => {
    // This effect runs on mount to check for a redirect result from Firebase.
    const checkRedirect = async () => {
      try {
        const result = await getRedirectResult(auth);
        if (result) {
          // A sign-in was successful. The AuthProvider will now handle the redirect to the dashboard.
          // We don't need to do anything else here.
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
        console.error("Error during redirect result check:", error);
      } finally {
        // We're done checking, so we can allow the page to render the button.
        setIsProcessingSignIn(false);
      }
    };

    checkRedirect();
  }, [toast]);
  

  const handleGoogleSignIn = async () => {
    const provider = new GoogleAuthProvider();
    setIsProcessingSignIn(true); // Show loading state on button click
    try {
      // signInWithRedirect will navigate the user away from the app.
      // The checkRedirect effect will handle the result when they return.
      await signInWithRedirect(auth, provider);
    } catch (error: any) {
      console.error("Error starting Google sign-in:", error);
      toast({
        title: "Sign-in Failed",
        description: `Could not start the sign-in process: ${error.message}`,
        variant: "destructive",
      });
      setIsProcessingSignIn(false);
    }
  };
  
  // AuthProvider handles redirects away from this page if the user is already logged in.
  // We can return null to avoid a "flash" of the login page content.
  if (user) {
    return null;
  }
  
  // Show a loading state while AuthProvider is loading or we're checking the redirect.
  const showLoadingState = loading || isProcessingSignIn;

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
