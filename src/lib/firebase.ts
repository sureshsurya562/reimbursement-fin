
// Import the functions you need from the SDKs you need
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAO6YZ92BWjzpssgnlt6ARJ5IVlEhHsjxA",
  authDomain: "reimbersement-fin.firebaseapp.com",
  projectId: "reimbersement-fin",
  storageBucket: "reimbersement-fin.appspot.com",
  messagingSenderId: "597015170326",
  appId: "1:597015170326:web:7b0856363ebd26fcc39437"
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app, "gs://reimbersement-fin.appspot.com");

export { app, auth, db, storage };
