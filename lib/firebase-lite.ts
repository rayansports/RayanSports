import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore as getFirestoreLite } from 'firebase/firestore/lite';
import firebaseConfig from '../firebase-applet-config.json';

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

export const liteDb = getFirestoreLite(app, firebaseConfig.firestoreDatabaseId);
