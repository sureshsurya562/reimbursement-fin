
'use client';

import { useState, useEffect, useCallback } from 'react';
import { useForm, useFieldArray, Controller } from 'react-hook-form';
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
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/hooks/use-auth';
import { db, storage } from '@/lib/firebase';
import { doc, getDoc, addDoc, collection, serverTimestamp, writeBatch } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { useDropzone } from 'react-dropzone';
import { v4 as uuidv4 } from 'uuid';
import { cn } from '@/lib/utils';
import { CalendarIcon, UploadCloud, X, PlusCircle, Trash2, Loader2, Sparkles } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { extractBillData, BillDataOutput } from '@/ai/flows/extract-bill-data';
import { Badge } from '@/components/ui/badge';


const billSchema = z.object({
  id: z.string(),
  billDate: z.date({ required_error: 'Bill date is required.' }),
  billNo: z.string().min(1, 'Bill number is required.'),
  category: z.string().min(1, 'Category is required.'),
  purpose: z.string().min(1, 'Purpose is required.'),
  amount: z.coerce.number().min(0.01, 'Amount must be greater than 0.'),
  product: z.string().min(1, 'Product/Vendor is required.'), // Corresponds to vendorName from AI
  cluster: z.string().min(1, 'Cluster is required.'),
  remarks: z.string().optional(),
  peopleInvolved: z.array(z.string()).optional(),
  file: z.instanceof(File).refine(file => file.size > 0, 'A file is required.'),
  aiData: z.any().optional(),
  userCorrections: z.array(z.string()).optional(),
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

type BillFormValues = z.infer<typeof billSchema>;

export default function SubmitClaimPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isExtracting, setIsExtracting] = useState<Record<string, boolean>>({});

  const form = useForm<z.infer<typeof claimSchema>>({
    resolver: zodResolver(claimSchema),
    defaultValues: {
      bills: [],
    },
  });

  const { fields, append, remove, update } = useFieldArray({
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

  const addBill = () => {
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
      file: new File([], ""),
      aiData: null,
      userCorrections: [],
    });
  };
  
  useEffect(() => {
    if (fields.length === 0) {
      addBill();
    }
  }, [fields.length]);


  const handleFieldEdit = (index: number, fieldName: keyof BillFormValues) => {
    const currentBill = form.getValues(`bills.${index}`);
    const corrections = currentBill.userCorrections || [];
    if (currentBill.aiData && !corrections.includes(fieldName)) {
       update(index, {
        ...currentBill,
        userCorrections: [...corrections, fieldName]
      });
    }
  };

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
        const fileRef = ref(storage, `claims/${claimId}/${bill.id}-${bill.file.name}`);
        const uploadResult = await uploadBytes(fileRef, bill.file);
        const downloadURL = await getDownloadURL(uploadResult.ref);

        const billRef = doc(collection(db, `claims/${claimId}/bills`));
        const { file, ...billDataToSave } = bill;
        batch.set(billRef, {
          ...billDataToSave,
          billDate: billDataToSave.billDate,
          aiExtracted: bill.aiData?.data || null,
          userCorrected: bill.userCorrections || [],
          fileUrl: downloadURL,
          filePath: uploadResult.ref.fullPath,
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

  const FileUploader = ({ fieldIndex }: { fieldIndex: number }) => {
    const onDrop = useCallback(async (acceptedFiles: File[]) => {
      if (acceptedFiles.length > 0) {
        const file = acceptedFiles[0];
        form.setValue(`bills.${fieldIndex}.file`, file, { shouldValidate: true });
        setIsExtracting(prev => ({...prev, [fieldIndex]: true}));
        try {
          const reader = new FileReader();
          reader.readAsDataURL(file);
          reader.onloadend = async () => {
            const fileDataUri = reader.result as string;
            const result = await extractBillData({ fileDataUri });
            
            const currentValues = form.getValues(`bills.${fieldIndex}`);
            const newValues: Partial<BillFormValues> = {};
            
            if (result.data.billNumber) newValues.billNo = result.data.billNumber;
            if (result.data.billDate) {
                // More robust date parsing
                const date = new Date(result.data.billDate + 'T00:00:00');
                if (!isNaN(date.getTime())) {
                    newValues.billDate = date;
                }
            }
            if (result.data.amount) newValues.amount = result.data.amount;
            if (result.data.vendorName) newValues.product = result.data.vendorName;
            if (result.data.purpose) newValues.purpose = result.data.purpose;
            if (result.data.remarks) newValues.remarks = result.data.remarks;
            if (result.data.transactionCategory) newValues.category = result.data.transactionCategory;
            if (result.data.cluster) newValues.cluster = result.data.cluster;

            update(fieldIndex, { ...currentValues, ...newValues, file, aiData: result, userCorrections: [] });

            toast({ title: "AI Extraction Complete", description: "Fields have been pre-filled." });
          };
        } catch (e) {
            console.error(e);
            toast({ variant: "destructive", title: "AI Extraction Failed", description: "Could not extract data from the bill." });
        } finally {
            setIsExtracting(prev => ({...prev, [fieldIndex]: false}));
        }
      }
    }, [fieldIndex, form, toast, update]);
  
    const { getRootProps, getInputProps, isDragActive } = useDropzone({
      onDrop,
      accept: { 'image/*': ['.jpeg', '.png'], 'application/pdf': ['.pdf'] },
      maxFiles: 1,
    });

    const currentFile = form.watch(`bills.${fieldIndex}.file`);
    const isProcessing = isExtracting[fieldIndex];
  
    return (
        <div {...getRootProps()} className={cn("border-2 border-dashed rounded-lg p-8 text-center cursor-pointer", isDragActive ? "border-primary" : "border-input", form.formState.errors.bills?.[fieldIndex]?.file && "border-destructive")}>
          <input {...getInputProps()} />
          { isProcessing ? (
             <div className="flex flex-col items-center gap-2">
                <Loader2 className="h-12 w-12 text-muted-foreground animate-spin" />
                <p className="mt-2 text-sm text-muted-foreground">Extracting bill data...</p>
             </div>
          ) : (
            <>
              <UploadCloud className="mx-auto h-12 w-12 text-muted-foreground" />
              {currentFile && currentFile.size > 0 ? (
                <div>
                  <p className="mt-2">{currentFile.name}</p>
                  <Button variant="link" size="sm" className="text-red-500 h-auto p-0" onClick={(e) => { e.stopPropagation(); update(fieldIndex, { ...form.getValues(`bills.${fieldIndex}`), file: new File([], "")}); }}>Remove</Button>
                </div>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">{isDragActive ? "Drop the file here..." : "Drag 'n' drop a file here, or click to select one"}</p>
              )}
            </>
          )}
          <FormMessage>{form.formState.errors.bills?.[fieldIndex]?.file?.message as string}</FormMessage>
        </div>
    );
  };
  
  const ConfidenceBadge = ({ score }: { score: number | undefined }) => {
    if (score === undefined) return null;
    const level = score > 0.8 ? 'high' : score > 0.5 ? 'medium' : 'low';
    const color = { high: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300', medium: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300', low: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300' }[level];
    return <Badge variant="outline" className={`ml-2 border-0 ${color}`}><Sparkles className="mr-1 h-3 w-3"/> AI: {level}</Badge>
  }

  return (
    <div className="container mx-auto py-8">
      <Card>
        <CardHeader>
          <CardTitle>Employee Details</CardTitle>
        </CardHeader>
        <CardContent>
          {loadingUser ? (
            <p>Loading user details...</p>
          ) : userData ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div><span className="font-semibold">Name:</span> {userData.name}</div>
              <div><span className="font-semibold">Department:</span> {userData.department}</div>
              <div><span className="font-semibold">HOD Name:</span> {userData.hodName}</div>
              <div><span className="font-semibold">HOD Email:</span> {userData.hodEmail}</div>
              <div><span className="font-semibold">CC Emails:</span> {userData.ccEmails.join(', ')}</div>
            </div>
          ) : (
            <p>Could not load user details.</p>
          )}
        </CardContent>
      </Card>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8 mt-8">
          {fields.map((field, index) => {
             const aiData = form.watch(`bills.${index}.aiData`) as BillDataOutput | undefined;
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
                <FormField
                  control={form.control}
                  name={`bills.${index}.file`}
                  render={() => (
                    <FormItem>
                      <FormLabel>Bill/Receipt</FormLabel>
                      <FormControl>
                        <FileUploader fieldIndex={index} />
                      </FormControl>
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                   <FormField
                      control={form.control}
                      name={`bills.${index}.billDate`}
                      render={({ field: { onChange, value, ...fieldProps } }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>Bill Date <ConfidenceBadge score={aiData?.confidences?.billDate} /></FormLabel>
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
                                    onChange(date);
                                    handleFieldEdit(index, 'billDate');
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
                                <FormLabel>Bill No. <ConfidenceBadge score={aiData?.confidences?.billNumber} /></FormLabel>
                                <FormControl>
                                    <Input placeholder="e.g. INV-123" {...field} onBlur={() => handleFieldEdit(index, 'billNo')}/>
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
                        <FormLabel>Transaction Category <ConfidenceBadge score={aiData?.confidences?.transactionCategory} /></FormLabel>
                        <Select onValueChange={(value) => {field.onChange(value); handleFieldEdit(index, 'category')}} value={field.value}>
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
                        <FormLabel>Cluster (Location) <ConfidenceBadge score={aiData?.confidences?.cluster} /></FormLabel>
                        <Select onValueChange={(value) => {field.onChange(value); handleFieldEdit(index, 'cluster')}} value={field.value}>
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
                                <FormLabel>Product/Vendor <ConfidenceBadge score={aiData?.confidences?.vendorName} /></FormLabel>
                                <FormControl>
                                    <Input placeholder="e.g. Laptop Charger / Amazon" {...field} onBlur={() => handleFieldEdit(index, 'product')}/>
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
                                <FormLabel>Amount <ConfidenceBadge score={aiData?.confidences?.amount} /></FormLabel>
                                <FormControl>
                                    <Input type="number" placeholder="0.00" {...field} onBlur={() => handleFieldEdit(index, 'amount')}/>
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
                            <FormLabel>Purpose <ConfidenceBadge score={aiData?.confidences?.purpose} /></FormLabel>
                            <FormControl>
                                <Textarea placeholder="e.g. Client meeting" {...field} onBlur={() => handleFieldEdit(index, 'purpose')}/>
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
                            <FormLabel>Remarks <span className="text-muted-foreground">(optional)</span><ConfidenceBadge score={aiData?.confidences?.remarks} /></FormLabel>
                            <FormControl>
                                <Textarea placeholder="Any extra details..." {...field} onBlur={() => handleFieldEdit(index, 'remarks')}/>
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

    