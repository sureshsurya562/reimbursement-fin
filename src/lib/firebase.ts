// Import the functions you need from the SDKs you need
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCV_1bF7gYWaE-3aM6O5otPHf2M2Gv5r4U",
  authDomain: "reimbursement-flow-4f075.firebaseapp.com",
  projectId: "reimbursement-flow-4f075",
  storageBucket: "reimbursement-flow-4f075.appspot.com",
  messagingSenderId: "349973824586",
  appId: "1:349973824586:web:2f85771752f01f4a47814b"
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

export { app, auth, db, storage };
