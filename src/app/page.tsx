
"use client";

import { GoogleAuthProvider, signInWithRedirect } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { LogIn } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useState } from "react";

export default function Home() {
  const { toast } = useToast();
  const { user, loading } = useAuth();
  const [isSigningIn, setIsSigningIn] = useState(false);

  const handleGoogleSignIn = async () => {
    setIsSigningIn(true);
    const provider = new GoogleAuthProvider();
    try {
      // signInWithRedirect will navigate the user away from the app.
      // The AuthProvider will handle the redirect result on the next page load.
      await signInWithRedirect(auth, provider);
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
  
  // The AuthProvider handles redirecting logged-in users away from this page.
  // We can return null or a loading indicator to prevent a "flash" of the login page.
  if (user || loading) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-background p-8">
         <div className="w-full max-w-md text-center">
            <h1 className="text-4xl font-bold tracking-tight text-foreground mb-4 font-headline">
              Welcome to Reimbursement Flow
            </h1>
            <p className="text-lg text-muted-foreground mb-8">
              Please wait while we sign you in...
            </p>
        </div>
      </main>
    )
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
        <Button onClick={handleGoogleSignIn} size="lg" className="w-full max-w-xs mx-auto" disabled={isSigningIn}>
          <LogIn className="mr-2 h-5 w-5" />
          {isSigningIn ? "Redirecting..." : "Sign in with Google"}
        </Button>
      </div>
    </main>
  );
}
