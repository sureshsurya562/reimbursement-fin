
'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DollarSign, CheckCircle, Clock, Calendar } from 'lucide-react';
import Link from 'next/link';

export default function EmployeeDashboard() {
  const stats = [
    { title: 'Total Claims', value: '125', icon: DollarSign },
    { title: 'Pending', value: '5', icon: Clock },
    { title: 'Approved', value: '110', icon: CheckCircle },
    { title: 'This Month', value: '10', icon: Calendar },
  ];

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
              <div className="text-2xl font-bold">{stat.value}</div>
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
            <p className="text-muted-foreground">
              Your recent claims will be listed here.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
