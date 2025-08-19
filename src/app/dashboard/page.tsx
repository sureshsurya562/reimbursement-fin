
"use client";

import { useRouter } from "next/navigation";
import { auth } from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LogOut } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function DashboardPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const handleLogout = async () => {
    try {
      await auth.signOut();
      // AuthProvider will handle the redirect to the login page
    } catch (error) {
      console.error("Error signing out: ", error);
      toast({
        title: "Logout Failed",
        description: "There was an error during logout. Please try again.",
        variant: "destructive",
      });
    }
  };

  // The AuthProvider should handle redirecting unauthenticated users.
  // This is a fallback to prevent rendering content for a moment before the redirect happens.
  if (loading || !user) {
    return null;
  }

  const userInitial = user.displayName?.charAt(0) || user.email?.charAt(0) || '?';

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="w-full max-w-4xl">
        <header className="flex justify-between items-center mb-8">
            <h1 className="text-3xl font-bold">Dashboard</h1>
            <div className="flex items-center gap-4">
                <div className="text-right">
                    <p className="font-semibold">{user.displayName || "User"}</p>
                    <p className="text-sm text-muted-foreground">{user.email}</p>
                </div>
                <Avatar className="w-12 h-12 border-2 border-primary">
                    <AvatarImage src={user.photoURL || ''} alt={user.displayName || 'User'} />
                    <AvatarFallback className="text-xl">{userInitial.toUpperCase()}</AvatarFallback>
                </Avatar>
                <Button onClick={handleLogout} variant="outline" size="icon">
                    <LogOut className="h-5 w-5" />
                    <span className="sr-only">Logout</span>
                </Button>
            </div>
        </header>

        <main>
             <Card>
                <CardHeader>
                    <CardTitle>Welcome!</CardTitle>
                    <CardDescription>You have successfully logged in.</CardDescription>
                </CardHeader>
                <CardContent>
                    <p>This is your protected dashboard page.</p>
                </CardContent>
            </Card>
        </main>
      </div>
    </div>
  );
}
