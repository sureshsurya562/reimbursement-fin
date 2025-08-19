
// Import the functions you need from the SDKs you need
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDv1Z_ww71gEHfuZ2Z636bhAtKz-Eg7OcY",
  authDomain: "optimal-analogy-394213.firebaseapp.com",
  projectId: "optimal-analogy-394213",
  storageBucket: "optimal-analogy-394213.firebasestorage.app",
  messagingSenderId: "234251111713",
  appId: "1:234251111713:web:8ee95f76e1a2c78d140260"
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app, "gs://optimal-analogy-394213.appspot.com");

export { app, auth, db, storage };
