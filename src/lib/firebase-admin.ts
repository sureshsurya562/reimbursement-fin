
import admin from 'firebase-admin';

// --- Start of Environment Variable Check ---
if (!process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
  throw new Error(
    'FIREBASE_SERVICE_ACCOUNT_JSON is not set. Please check your .env file. You need to paste the entire content of your service account JSON file into this variable.'
  );
}
// --- End of Environment Variable Check ---

let serviceAccount;
try {
  serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
} catch (e) {
    throw new Error('Failed to parse FIREBASE_SERVICE_ACCOUNT_JSON. Please ensure it is a valid JSON string.');
}


if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    storageBucket: `${serviceAccount.project_id}.appspot.com`,
  });
}

const db = admin.firestore();
const auth = admin.auth();
const storage = admin.storage();

export { db, auth, storage };
