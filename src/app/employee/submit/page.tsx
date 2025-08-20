
'use client';

import { useState, useEffect, useCallback } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/hooks/use-auth';
import { db } from '@/lib/firebase';
import { doc, getDoc, addDoc, collection, serverTimestamp, writeBatch } from 'firebase/firestore';
import { v4 as uuidv4 } from 'uuid';
import { cn } from '@/lib/utils';
import { CalendarIcon, PlusCircle, Trash2, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';

const billSchema = z.object({
  id: z.string(),
  billDate: z.date({ required_error: 'Bill date is required.' }),
  billNo: z.string().min(1, 'Bill number is required.'),
  category: z.string().min(1, 'Category is required.'),
  purpose: z.string().min(1, 'Purpose is required.'),
  amount: z.coerce.number().min(0.01, 'Amount must be greater than 0.'),
  product: z.string().min(1, 'Product/Vendor is required.'),
  cluster: z.string().min(1, 'Cluster is required.'),
  remarks: z.string().optional(),
  peopleInvolved: z.array(z.string()).optional(),
});

const claimSchema = z.object({
  bills: z.array(billSchema).min(1, 'At least one bill is required.'),
});

type UserData = {
  name: string;
  department: string;
  hodName: string;
  hodEmail: string;
  ccEmails: string[];
};

export default function SubmitClaimPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<z.infer<typeof claimSchema>>({
    resolver: zodResolver(claimSchema),
    defaultValues: {
      bills: [{
          id: uuidv4(),
          billDate: new Date(),
          billNo: '',
          category: '',
          purpose: '',
          amount: 0,
          product: '',
          cluster: '',
          remarks: '',
          peopleInvolved: [],
      }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'bills',
  });

  useEffect(() => {
    if (user) {
      const fetchUserData = async () => {
        try {
          const userDocRef = doc(db, 'users', user.uid);
          const userDoc = await getDoc(userDocRef);
          if (userDoc.exists()) {
            setUserData(userDoc.data() as UserData);
          } else {
             // Mock data if user doc doesn't exist
            setUserData({
              name: user.displayName || 'Test User',
              department: 'Engineering',
              hodName: 'John Doe',
              hodEmail: 'john.doe@example.com',
              ccEmails: ['finance@example.com'],
            });
          }
        } catch (error) {
          console.error("Error fetching user data:", error);
          toast({ variant: 'destructive', title: 'Error', description: 'Could not fetch user data.' });
        } finally {
          setLoadingUser(false);
        }
      };
      fetchUserData();
    }
  }, [user, toast]);

  const addBill = useCallback(() => {
    append({
      id: uuidv4(),
      billDate: new Date(),
      billNo: '',
      category: '',
      purpose: '',
      amount: 0,
      product: '',
      cluster: '',
      remarks: '',
      peopleInvolved: [],
    });
  }, [append]);

  const onSubmit = async (values: z.infer<typeof claimSchema>) => {
    if (!user || !userData) {
      toast({ variant: 'destructive', title: 'Error', description: 'You must be logged in to submit a claim.' });
      return;
    }
    setIsSubmitting(true);

    try {
      const claimId = uuidv4();
      const batch = writeBatch(db);

      const claimRef = doc(db, 'claims', claimId);
      batch.set(claimRef, {
        claimId,
        userId: user.uid,
        employeeName: userData.name,
        department: userData.department,
        submittedAt: serverTimestamp(),
        overallStatus: 'pending',
        currentLevel: 1,
        totalAmount: values.bills.reduce((sum, bill) => sum + bill.amount, 0),
      });

      for (const bill of values.bills) {
        const billRef = doc(collection(db, `claims/${claimId}/bills`));
        batch.set(billRef, {
          ...bill,
          billDate: bill.billDate,
          status: 'pending',
        });
      }

      const approvalRef = doc(db, `approvals`, uuidv4());
      batch.set(approvalRef, {
        claimId,
        level: 1,
        approverId: 'HOD_USER_ID_PLACEHOLDER', // This should be dynamically determined
        status: 'pending',
        createdAt: serverTimestamp(),
      });

      await batch.commit();

      toast({ title: 'Success', description: 'Your claim has been submitted successfully.' });
      router.push('/employee');
    } catch (error) {
      console.error('Submission Error:', error);
      toast({ variant: 'destructive', title: 'Submission Failed', description: 'An unexpected error occurred.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="container mx-auto py-8">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8 mt-8">
          {fields.map((field, index) => {
             return (
            <Card key={field.id}>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Expense #{index + 1}</CardTitle>
                {fields.length > 1 && (
                  <Button variant="ghost" size="icon" onClick={() => remove(index)}>
                    <Trash2 className="h-4 w-4 text-red-500" />
                  </Button>
                )}
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                   <FormField
                      control={form.control}
                      name={`bills.${index}.billDate`}
                      render={({ field: { onChange, value, ...fieldProps } }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>Bill Date</FormLabel>
                          <Popover>
                            <PopoverTrigger asChild>
                              <FormControl>
                                <Button
                                  variant={"outline"}
                                  className={cn(
                                    "w-full pl-3 text-left font-normal",
                                    !value && "text-muted-foreground"
                                  )}
                                >
                                  {value ? (
                                    format(value, "PPP")
                                  ) : (
                                    <span>Pick a date</span>
                                  )}
                                  <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                </Button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                              <Calendar
                                mode="single"
                                selected={value}
                                onSelect={(date) => {
                                    if (date) onChange(date);
                                }}
                                disabled={(date) =>
                                  date > new Date() || date < new Date("1900-01-01")
                                }
                                initialFocus
                              />
                            </PopoverContent>
                          </Popover>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                        control={form.control}
                        name={`bills.${index}.billNo`}
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Bill No.</FormLabel>
                                <FormControl>
                                    <Input placeholder="e.g. INV-123" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                </div>
                
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name={`bills.${index}.category`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Transaction Category</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a category" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="travel">Travel</SelectItem>
                            <SelectItem value="food">Food</SelectItem>
                            <SelectItem value="supplies">Office Supplies</SelectItem>
                            <SelectItem value="other">Other</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                   <FormField
                    control={form.control}
                    name={`bills.${index}.cluster`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Cluster (Location)</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a location" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="hq">Headquarters</SelectItem>
                            <SelectItem value="north">North Region</SelectItem>
                            <SelectItem value="south">South Region</SelectItem>
                            <SelectItem value="west">West Region</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                 </div>
                 
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <FormField
                        control={form.control}
                        name={`bills.${index}.product`}
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Product/Vendor</FormLabel>
                                <FormControl>
                                    <Input placeholder="e.g. Laptop Charger / Amazon" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                      />
                     <FormField
                        control={form.control}
                        name={`bills.${index}.amount`}
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Amount</FormLabel>
                                <FormControl>
                                    <Input type="number" placeholder="0.00" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                      />
                  </div>

                <FormField
                    control={form.control}
                    name={`bills.${index}.purpose`}
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Purpose</FormLabel>
                            <FormControl>
                                <Textarea placeholder="e.g. Client meeting" {...field} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <FormField
                    control={form.control}
                    name={`bills.${index}.remarks`}
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Remarks <span className="text-muted-foreground">(optional)</span></FormLabel>
                            <FormControl>
                                <Textarea placeholder="Any extra details..." {...field} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
              </CardContent>
            </Card>
             )
          })}

          <Button type="button" variant="outline" onClick={addBill}>
            <PlusCircle className="mr-2 h-4 w-4" /> Add Another Transaction
          </Button>
          
          <div className="flex justify-end">
            <Button type="submit" disabled={isSubmitting || loadingUser}>
              {(isSubmitting || loadingUser) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Submit Claim
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
