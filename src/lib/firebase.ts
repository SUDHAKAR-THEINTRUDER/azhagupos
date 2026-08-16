import { initializeApp } from 'firebase/app';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  onSnapshot,
  getDocFromServer,
  Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { INITIAL_CATEGORIES } from '../utils/initialData';

const app = initializeApp(firebaseConfig);

// Initialize Firestore with specific database ID if available
export const db = firebaseConfig.firestoreDatabaseId && firebaseConfig.firestoreDatabaseId !== '(default)'
  ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
  : getFirestore(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
  };
  console.error('[Firestore Error]:', JSON.stringify(errInfo));
}

// Test connection to Firestore
export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'store', 'test_connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firestore client is currently working in offline mode.');
    }
    return false;
  }
}
testConnection();

/**
 * Subscribes to real-time updates for a collection document in Firestore.
 */
export function subscribeFirestoreDoc<T>(
  collectionName: string,
  onData: (data: T | null, exists: boolean) => void,
  onError?: (err: any) => void
): Unsubscribe {
  const path = `store/${collectionName}`;
  const docRef = doc(db, 'store', collectionName);
  return onSnapshot(
    docRef,
    (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        if (data && 'value' in data) {
          onData(data.value as T, true);
        } else {
          onData(data as unknown as T, true);
        }
      } else {
        onData(null, false);
      }
    },
    (err) => {
      handleFirestoreError(err, OperationType.GET, path);
      if (onError) onError(err);
    }
  );
}

/**
 * Reads a collection document from Firestore.
 */
export async function getFirestoreDoc<T>(collectionName: string): Promise<T | null> {
  const path = `store/${collectionName}`;
  try {
    const docRef = doc(db, 'store', collectionName);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const data = snap.data();
      if (data && 'value' in data) {
        return data.value as T;
      }
      return data as unknown as T;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
  return null;
}

/**
 * Saves a collection state document directly to Firestore.
 */
export async function setFirestoreDoc<T>(collectionName: string, data: T): Promise<boolean> {
  const path = `store/${collectionName}`;
  try {
    const docRef = doc(db, 'store', collectionName);
    // Sanitize any `undefined` values that Firestore rejects
    const cleanData = JSON.parse(JSON.stringify(data !== undefined ? data : null));
    const payload = { value: cleanData, updatedAt: Date.now() };
    await setDoc(docRef, payload, { merge: true });
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
    return false;
  }
}

/**
 * Resets the entire Firestore database to a clean, fresh state ready for live store deployment.
 */
export async function resetFirestoreDatabaseToFresh(): Promise<boolean> {
  try {
    await Promise.all([
      setFirestoreDoc('products', []),
      setFirestoreDoc('bills', []),
      setFirestoreDoc('suppliers', []),
      setFirestoreDoc('expenses', []),
      setFirestoreDoc('customers', []),
      setFirestoreDoc('categories', INITIAL_CATEGORIES),
      setFirestoreDoc('creditLogs', []),
      setFirestoreDoc('activities', []),
      setFirestoreDoc('nextInvNum', 1),
    ]);
    return true;
  } catch (err) {
    console.error('[Firebase Reset Error]:', err);
    return false;
  }
}


