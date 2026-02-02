import { initializeApp, getApps, cert, App } from 'firebase-admin/app';
import { getFirestore, Firestore } from 'firebase-admin/firestore';
import { getStorage, Storage } from 'firebase-admin/storage';

let app: App;
let db: Firestore;
let storage: Storage;

try {
    if (!getApps().length) {
        if (process.env.FIREBASE_PRIVATE_KEY) {
            app = initializeApp({
                credential: cert({
                    projectId: process.env.FIREBASE_PROJECT_ID,
                    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
                    privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
                }),
                storageBucket: process.env.FIREBASE_STORAGE_BUCKET || `${process.env.FIREBASE_PROJECT_ID}.appspot.com`,
            });
        } else {
            console.warn("FIREBASE_PRIVATE_KEY not found. Firebase Admin not initialized.");
            // Prevent crash by not assigning potentially undefined app; handle accordingly or throw
        }
    } else {
        app = getApps()[0];
    }

    // Lazy init or just init if app exists
    if (getApps().length) {
        db = getFirestore(app!);
        storage = getStorage(app!);
    }
} catch (error) {
    console.error("Firebase Admin Initialization Error:", error);
}

// We need to export them, but they might be undefined if init failed.
// Consumers should check or we rely on the fact that server will fail fast if key is missing.
export { db, storage };
