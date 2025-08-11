import { initializeApp } from 'firebase/app';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';

// Your Firebase configuration
const firebaseConfig = {

  apiKey: "AIzaSyAy4SgvG0bDWcBdRk0L-zdNohi8pYOsPQk",

  authDomain: "dhikrly-app.firebaseapp.com",

  projectId: "dhikrly-app",

  storageBucket: "dhikrly-app.firebasestorage.app",

  messagingSenderId: "938313145995",

  appId: "1:938313145995:web:0a6a825c2675e7bbf3fe8e",

  measurementId: "G-2KRD1D8TCW"

};


// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firestore
export const db = getFirestore(app);

// Connect to emulator in development
if (__DEV__) {
  // Uncomment the line below if you want to use Firestore emulator
  // connectFirestoreEmulator(db, 'localhost', 8080);
}

export default app; 