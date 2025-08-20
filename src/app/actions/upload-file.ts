'use server';

import { storage } from '@/lib/firebase-admin'; // We need to use the admin SDK on the server
import { getDownloadURL } from 'firebase-admin/storage';

type UploadFileProps = {
    base64: string;
    filePath: string;
    contentType: string;
};

export async function uploadFile({ base64, filePath, contentType }: UploadFileProps): Promise<{ downloadURL?: string, error?: string }> {
    try {
        const bucket = storage.bucket();
        const file = bucket.file(filePath);

        // Convert base64 to a buffer
        const buffer = Buffer.from(base64, 'base64');

        // Upload the file
        await file.save(buffer, {
            metadata: {
                contentType: contentType,
            },
        });

        // Get the public URL
        const downloadURL = await getDownloadURL(file);

        return { downloadURL };
    } catch (e: any) {
        console.error('[UPLOAD_FILE_ACTION_ERROR]', e);
        return { error: e.message };
    }
}

    