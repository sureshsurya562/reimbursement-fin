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
  const { user, isDomainValid } = useAuth();
  const router = useRouter();
  const [isSigningIn, setIsSigningIn] = useState(false);

  useEffect(() => {
    const checkRedirect = async () => {
      try {
        const result = await getRedirectResult(auth);
        if (result) {
          // User is signed in. AuthProvider will handle the redirect to /dashboard.
        }
      } catch (error: any) {
        console.error("Error getting redirect result: ", error);
        if (error.code !== 'auth/user-cancelled') {
             toast({
                title: "Sign-in Failed",
                description: "There was an error during sign-in. Please try again.",
                variant: "destructive",
            });
        }
      }
    };
    checkRedirect();
  }, [toast]);

  useEffect(() => {
    if (user && isDomainValid) {
      router.push("/dashboard");
    }
  }, [user, isDomainValid, router]);

  const handleGoogleSignIn = async () => {
    const provider = new GoogleAuthProvider();
    setIsSigningIn(true);
    try {
      await signInWithRedirect(auth, provider);
    } catch (error) {
      console.error("Error signing in with Google: ", error);
      toast({
        title: "Sign-in Failed",
        description: "There was an error signing in with Google. Please try again.",
        variant: "destructive",
      });
      setIsSigningIn(false);
    }
  };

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
          {isSigningIn ? "Signing in..." : "Sign in with Google"}
        </Button>
      </div>
    </main>
  );
}
