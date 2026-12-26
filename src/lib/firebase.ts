import { initializeApp } from 'firebase/app';
import {
  getAuth, GoogleAuthProvider, signInWithPopup, signOut, signInWithEmailAndPassword,
  createUserWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail,
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const env = import.meta.env;
export const firebaseEnabled = Boolean(env.VITE_FIREBASE_API_KEY && env.VITE_FIREBASE_PROJECT_ID);

const app = firebaseEnabled
  ? initializeApp({
      apiKey: env.VITE_FIREBASE_API_KEY, authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: env.VITE_FIREBASE_PROJECT_ID, storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
      appId: env.VITE_FIREBASE_APP_ID,
    })
  : null;

export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;
export const storage = app ? getStorage(app) : null;

export const signInGoogle = () => signInWithPopup(auth!, new GoogleAuthProvider());
export const signInEmail = (e: string, p: string) => signInWithEmailAndPassword(auth!, e, p);
export async function registerEmail(e: string, p: string) {
  const c = await createUserWithEmailAndPassword(auth!, e, p);
  await sendEmailVerification(c.user);
}
export const resetPassword = (e: string) => sendPasswordResetEmail(auth!, e);
export const logout = () => signOut(auth!);
