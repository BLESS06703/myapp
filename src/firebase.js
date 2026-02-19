// src/firebase.js
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCaJM4UVs5v2We8lvaKk0PsiE9knm5rKEs",
  authDomain: "daily-momentum.firebaseapp.com",
  projectId: "daily-momentum",
  storageBucket: "daily-momentum.firebasestorage.app",
  messagingSenderId: "1051081578817",
  appId: "1:1051081578817:web:bddc7bbf1c9af618c369c0"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
const auth = getAuth(app);
const db = getFirestore(app);

export { auth, db };