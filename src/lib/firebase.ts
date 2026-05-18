import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged, User, setPersistence, browserLocalPersistence, signInAnonymously } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer, initializeFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

console.log("Firebase: Initializing app...");
const app = initializeApp(firebaseConfig);

// Use initializeFirestore with long polling to bypass potential network issues in iFrame/sandbox
console.log("Firebase: Initializing Firestore...");
export const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
}, firebaseConfig.firestoreDatabaseId);

console.log("Firebase: Initializing Auth...");
export const auth = getAuth(app);
setPersistence(auth, browserLocalPersistence);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// Connection test - wrap in a timeout to avoid blocking startup too long
async function testConnection() {
  try {
    // We expect this to fail with "insufficient permissions" if transport is working
    // because no rules allow access to 'test/connection'
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error: any) {
    if (error.code === 'unavailable' || (error.message && error.message.includes('the client is offline'))) {
      console.error("Firestore connectivity issue: Please check your Internet connection or Firebase project status.");
    } else {
      console.log("Firestore transport verified (Permission check passed/failed as expected)");
    }
  }
}
testConnection();

export { signInWithPopup, onAuthStateChanged, signInAnonymously };
export type { User };
