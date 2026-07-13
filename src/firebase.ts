import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getDatabase } from "firebase/database";
import { getStorage } from "firebase/storage";
import { getMessaging } from "firebase/messaging";

const FIREBASE_CONFIG = {
  apiKey: "AIzaSyDY7_JLAWXfDJyd7_bLpm8jM67VQuj4GAs",
  authDomain: "axis-sails-1.firebaseapp.com",
  databaseURL: "https://axis-sails-1-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "axis-sails-1",
  storageBucket: "axis-sails-1.firebasestorage.app",
  messagingSenderId: "712320529774",
  appId: "1:712320529774:web:3866f456989218e88d3d7f"
};

// Initialize Firebase
const app = getApps().length === 0 ? initializeApp(FIREBASE_CONFIG) : getApp();
const auth = getAuth(app);
const database = getDatabase(app);
const storage = getStorage(app);

let messaging = null;
try {
  // Messaging only in client environment if supported
  if (typeof window !== "undefined" && "serviceWorker" in navigator) {
    messaging = getMessaging(app);
  }
} catch (e) {
  console.warn("Firebase Messaging is not supported or failed to load in this environment:", e);
}

export { app, auth, database, storage, messaging };
export default app;
