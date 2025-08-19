
"use client";

import { useRouter } from "next/navigation";
import { auth } from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LogOut, User } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function DashboardPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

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

  if (loading || !user) {
    // AuthProvider should handle redirects, so this is mainly a fallback
    // and to prevent flicker before the redirect happens.
    return null;
  }

  const userInitial = user.displayName?.charAt(0) || user.email?.charAt(0) || '?';

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="w-64 bg-card border-r border-border p-4 flex flex-col">
        <div className="flex items-center gap-2 mb-8">
            <div className="w-8 h-8 bg-primary rounded-lg"></div>
            <h1 className="text-xl font-bold">Dashboard</h1>
        </div>
        <nav className="flex flex-col space-y-2">
            {/* Add nav items here */}
        </nav>
        <div className="mt-auto">
            <Button onClick={() => router.push('/profile')} variant="ghost" className="w-full justify-start mb-2">
                <User className="mr-2 h-4 w-4" />
                Profile
            </Button>
            <Button onClick={handleLogout} className="w-full justify-start" variant="destructive">
                <LogOut className="mr-2 h-4 w-4" />
                Logout
            </Button>
        </div>
      </aside>
      <main className="flex-1 p-8">
        <header className="flex justify-between items-center mb-8">
            <div>
                <h1 className="text-3xl font-bold">Welcome, {user.displayName || "User"}!</h1>
                <p className="text-muted-foreground">Here's what's happening today.</p>
            </div>
            <Avatar className="w-12 h-12 border-2 border-primary">
                <AvatarImage src={user.photoURL || ''} alt={user.displayName || 'User'} />
                <AvatarFallback className="text-xl">{userInitial.toUpperCase()}</AvatarFallback>
            </Avatar>
        </header>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <Card>
                <CardHeader>
                    <CardTitle>Card 1</CardTitle>
                    <CardDescription>Description for card 1</CardDescription>
                </CardHeader>
                <CardContent>
                    <p>Content for card 1.</p>
                </CardContent>
            </Card>
             <Card>
                <CardHeader>
                    <CardTitle>Card 2</CardTitle>
                    <CardDescription>Description for card 2</CardDescription>
                </CardHeader>
                <CardContent>
                    <p>Content for card 2.</p>
                </CardContent>
            </Card>
             <Card>
                <CardHeader>
                    <CardTitle>Card 3</CardTitle>
                    <CardDescription>Description for card 3</CardDescription>
                </CardHeader>
                <CardContent>
                    <p>Content for card 3.</p>
                </CardContent>
            </Card>
        </div>
      </main>
    </div>
  );
}
