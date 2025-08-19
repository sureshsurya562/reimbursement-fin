
'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { DollarSign, CheckCircle, Clock, Calendar, Loader2, AlertTriangle } from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '@/hooks/use-auth';
import { db } from '@/lib/firebase';
import { collection, query, where, onSnapshot, orderBy, limit } from 'firebase/firestore';
import { format } from 'date-fns';

type Claim = {
  id: string;
  submittedAt: { toDate: () => Date };
  totalAmount: number;
  overallStatus: 'pending' | 'approved' | 'rejected';
};

export default function EmployeeDashboard() {
  const { user } = useAuth();
  const [claims, setClaims] = useState<Claim[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const stats = [
    { title: 'Total Claims', value: claims.length, icon: DollarSign },
    { title: 'Pending', value: claims.filter(c => c.overallStatus === 'pending').length, icon: Clock },
    { title: 'Approved', value: claims.filter(c => c.overallStatus === 'approved').length, icon: CheckCircle },
    { title: 'This Month', value: claims.filter(c => c.submittedAt.toDate().getMonth() === new Date().getMonth()).length, icon: Calendar },
  ];
  
  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    };

    setLoading(true);
    setError(null);
    const q = query(
        collection(db, 'claims'), 
        where('userId', '==', user.uid),
        orderBy('submittedAt', 'desc'),
        limit(10)
    );

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const userClaims: Claim[] = [];
      querySnapshot.forEach((doc) => {
        userClaims.push({ id: doc.id, ...doc.data() } as Claim);
      });
      setClaims(userClaims);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching claims: ", error);
      if (error.code === 'permission-denied') {
        setError('permission-denied');
      } else if (error.code === 'failed-precondition') {
        setError('failed-precondition');
      } else {
        setError('unknown');
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'approved':
        return 'default';
      case 'pending':
        return 'secondary';
      case 'rejected':
        return 'destructive';
      default:
        return 'outline';
    }
  };

  const ErrorCard = () => (
     <Card className="bg-yellow-50 border-yellow-200">
        <CardHeader className="flex flex-row items-start gap-4 space-y-0">
            <AlertTriangle className="h-6 w-6 text-yellow-500" />
            <div className="flex-1">
                <CardTitle className="text-lg text-yellow-900">
                    {error === 'permission-denied' ? 'Permissions Needed' : 'Database Index Required'}
                </CardTitle>
                <CardDescription className="text-yellow-800">
                    {error === 'permission-denied' ? (
                        <>To see your claims, you need to update your database security rules.</>
                    ) : (
                        <>A database index is required for this query. Your Firestore rules and indexes might not be deployed yet.</>
                    )}
                     <br />
                    Please run the following command in your terminal from the project root: <br />
                    <code className="font-mono bg-yellow-100 p-1 rounded my-2 inline-block text-sm">firebase deploy --only firestore</code>
                </CardDescription>
            </div>
        </CardHeader>
    </Card>
  )

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">My Claims</h1>
        <Link href="/employee/submit" passHref>
          <Button>Submit New Claim</Button>
        </Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {stat.title}
              </CardTitle>
              <stat.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {loading ? <Loader2 className="h-6 w-6 animate-spin" /> : <div className="text-2xl font-bold">{stat.value}</div>}
            </CardContent>
          </Card>
        ))}
      </div>
      <div>
        <Card>
          <CardHeader>
            <CardTitle>Recent Claims</CardTitle>
          </CardHeader>
          <CardContent>
             {error ? <ErrorCard /> :
              loading ? (
                <div className="flex justify-center items-center h-40">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
            ) : claims.length === 0 ? (
                 <p className="text-muted-foreground text-center py-10">
                    You haven&apos;t submitted any claims yet.
                </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Claim ID</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {claims.map((claim) => (
                    <TableRow key={claim.id}>
                      <TableCell>{format(claim.submittedAt.toDate(), 'PP')}</TableCell>
                      <TableCell className="font-mono text-xs">{claim.id.substring(0,8)}...</TableCell>
                      <TableCell>${claim.totalAmount.toFixed(2)}</TableCell>
                      <TableCell>
                        <Badge variant={getStatusVariant(claim.overallStatus)} className="capitalize">
                            {claim.overallStatus}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
