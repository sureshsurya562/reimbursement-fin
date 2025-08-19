
// Import the functions you need from the SDKs you need
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Your web app's Firebase configuration
const firebaseConfig = {
  "projectId": "reimbursement-flow-4f075",
  "appId": "1:370241584333:web:6447725d3d7a0e98297d84",
  "storageBucket": "reimbursement-flow-4f075.appspot.com",
  "apiKey": "AIzaSyBZ7v7X3K3gl-blCLw8geN9TlfJzmetj5k",
  "authDomain": "reimbursement-flow-4f075.firebaseapp.com",
  "messagingSenderId": "370241584333"
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app, "gs://reimbursement-flow-4f075.appspot.com");

export { app, auth, db, storage };
