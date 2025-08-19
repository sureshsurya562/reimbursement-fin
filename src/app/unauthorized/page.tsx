"use client";

import { useRouter } from "next/navigation";
import { auth } from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { LogOut, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/use-auth";

export default function UnauthorizedPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { user } = useAuth();

  const handleLogout = async () => {
    try {
      await auth.signOut();
      router.push('/');
    } catch (error) {
      console.error("Error signing out: ", error);
      toast({
        title: "Logout Failed",
        description: "There was an error during logout. Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <div className="mx-auto bg-destructive/10 text-destructive p-3 rounded-full w-fit">
            <AlertTriangle className="h-8 w-8" />
          </div>
          <CardTitle className="text-2xl font-headline mt-4">Access Denied</CardTitle>
          <CardDescription className="text-base">
            Your email domain is not authorized to access this application.
            Please sign in with a nxtwave.com email address.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
            {user && <p className="text-sm text-muted-foreground">Logged in as: {user.email}</p>}
            <Button onClick={handleLogout} className="w-full" variant="outline">
                <LogOut className="mr-2 h-4 w-4" />
                Sign Out and Try Again
            </Button>
        </CardContent>
      </Card>
    </div>
  );
}
