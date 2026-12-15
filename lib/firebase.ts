import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, doc, getDocFromServer, type Firestore } from 'firebase/firestore';
import { getFirestore as getFirestoreLite } from 'firebase/firestore/lite';
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth';
import { getStorage, type FirebaseStorage } from 'firebase/storage';
import firebaseConfig from '../firebase-applet-config.json';

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

const isBrowser = typeof window !== 'undefined';

const db: Firestore = isBrowser
  ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
  : (null as unknown as Firestore);

const liteDb = getFirestoreLite(app, firebaseConfig.firestoreDatabaseId);

const auth: Auth = isBrowser ? getAuth(app) : (null as unknown as Auth);
const storage: FirebaseStorage = isBrowser ? getStorage(app) : (null as unknown as FirebaseStorage);
const googleProvider = isBrowser ? new GoogleAuthProvider() : (null as unknown as GoogleAuthProvider);

if (isBrowser) {
  async function testConnection() {
    try {
      await getDocFromServer(doc(db, 'test', 'connection'));
    } catch (error) {
      if (error instanceof Error && error.message.includes('the client is offline')) {
        console.error('Please check your Firebase configuration.');
      }
    }
  }
  testConnection();
}

export { app, db, liteDb, auth, storage, googleProvider };
