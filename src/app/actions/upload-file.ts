
'use server';

import { storage } from '@/lib/firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { v4 as uuidv4 } from 'uuid';

export async function uploadFile(formData: FormData): Promise<{ downloadURL?: string; filePath?: string; error?: string }> {
  try {
    const file = formData.get('file') as File;
    const claimId = formData.get('claimId') as string;

    if (!file || !claimId) {
      throw new Error('File or Claim ID not provided');
    }

    const fileId = uuidv4();
    const filePath = `claims/${claimId}/${fileId}-${file.name}`;
    const storageRef = ref(storage, filePath);

    const fileBuffer = await file.arrayBuffer();
    const uploadResult = await uploadBytes(storageRef, fileBuffer, {
        contentType: file.type
    });
    
    const downloadURL = await getDownloadURL(uploadResult.ref);

    return { downloadURL, filePath };
  } catch (error: any) {
    console.error('Server-side Upload Error:', error);
    return { error: error.message || 'An unexpected error occurred during upload.' };
  }
}
