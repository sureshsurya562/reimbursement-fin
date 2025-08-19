
'use server';
/**
 * @fileOverview An AI flow for extracting structured data from bill/receipt images.
 *
 * - extractBillData - A function that handles the bill data extraction process.
 * - BillDataInput - The input type for the extractBillData function.
 * - BillDataOutput - The return type for the extractBillData function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const BillDataInputSchema = z.object({
  fileDataUri: z
    .string()
    .describe(
      "A photo or PDF of a bill, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type BillDataInput = z.infer<typeof BillDataInputSchema>;

const BillDataSchema = z.object({
    billNumber: z.string().optional().describe('The bill or invoice number.'),
    billDate: z.string().optional().describe('The date of the bill in YYYY-MM-DD format.'),
    vendorName: z.string().optional().describe('The name of the vendor or store.'),
    amount: z.number().optional().describe('The total amount of the bill.'),
    currency: z.string().optional().describe('The currency of the amount (e.g., USD, EUR, INR).'),
    transactionCategory: z.string().optional().describe('The likely category of the expense (e.g., Food, Travel, Supplies).'),
    purpose: z.string().optional().describe('A brief purpose of the expense if discernible.'),
    cluster: z.string().optional().describe('The location or cluster if mentioned.'),
    remarks: z.string().optional().describe('Any other relevant remarks or notes.'),
});

const BillDataOutputSchema = z.object({
  data: BillDataSchema.describe("The extracted data from the bill."),
  confidences: z.object({
    billNumber: z.number().min(0).max(1).optional().describe('Confidence score for the bill number extraction.'),
    billDate: z.number().min(0).max(1).optional().describe('Confidence score for the bill date extraction.'),
    vendorName: z.number().min(0).max(1).optional().describe('Confidence score for the vendor name extraction.'),
    amount: z.number().min(0).max(1).optional().describe('Confidence score for the amount extraction.'),
    currency: z.number().min(0).max(1).optional().describe('Confidence score for the currency extraction.'),
    transactionCategory: z.number().min(0).max(1).optional().describe('Confidence score for the transaction category inference.'),
    purpose: z.number().min(0).max(1).optional().describe('Confidence score for the purpose inference.'),
    cluster: z.number().min(0).max(1).optional().describe('Confidence score for the cluster inference.'),
    remarks: z.number().min(0).max(1).optional().describe('Confidence score for the remarks inference.'),
  }).describe("The confidence scores for each extracted field."),
});

export type BillDataOutput = z.infer<typeof BillDataOutputSchema>;

export async function extractBillData(input: BillDataInput): Promise<BillDataOutput> {
  return extractBillDataFlow(input);
}

const prompt = ai.definePrompt({
  name: 'extractBillDataPrompt',
  input: {schema: BillDataInputSchema},
  output: {schema: BillDataOutputSchema},
  prompt: `You are an expert at extracting structured data from images of receipts and bills.
  Your task is to analyze the provided file and extract the key information in JSON format.
  The date MUST be in YYYY-MM-DD format.
  For each field you extract, you must also provide a confidence score between 0 (not confident) and 1 (very confident).
  If you cannot find a value for a field, omit it from the output.
  Infer the transactionCategory based on the vendor and items.

  File: {{media url=fileDataUri}}`,
});

const extractBillDataFlow = ai.defineFlow(
  {
    name: 'extractBillDataFlow',
    inputSchema: BillDataInputSchema,
    outputSchema: BillDataOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    if (!output) {
      throw new Error("AI failed to extract data from the bill.");
    }
    return output;
  }
);

    