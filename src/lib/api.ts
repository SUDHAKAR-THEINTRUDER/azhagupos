import { getFirestoreDoc, setFirestoreDoc, subscribeFirestoreDoc, resetFirestoreDatabaseToFresh } from './firebase';
import { Unsubscribe } from 'firebase/firestore';

export function subscribeCollectionState<T>(
  collectionName: string,
  onData: (data: T | null, exists: boolean) => void
): Unsubscribe {
  return subscribeFirestoreDoc<T>(collectionName, (data, exists) => {
    onData(data, exists);
  });
}

export async function fetchCollectionState<T>(collectionName: string, fallback: T): Promise<T> {
  try {
    // 1. Primary Source of Truth: Firebase Firestore (azhagupos)
    const firestoreData = await getFirestoreDoc<T>(collectionName);
    if (firestoreData !== null && firestoreData !== undefined) {
      return firestoreData;
    }

    // 2. Fallback to server API endpoint
    const res = await fetch(`/api/db/${collectionName}`);
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data !== null && json.data !== undefined) {
        if (typeof json.data === 'object' && json.data !== null && 'value' in json.data && Object.keys(json.data).length === 1) {
          return json.data.value as T;
        }
        return json.data as T;
      }
    }
  } catch (err) {
    console.error(`Failed to fetch collection ${collectionName}:`, err);
  }
  return fallback;
}

export async function saveCollectionState<T>(collectionName: string, data: T): Promise<void> {
  try {
    // 1. Sync directly to Firebase Firestore (azhagupos)
    await setFirestoreDoc(collectionName, data);

    // 2. Also update server endpoint in background if server is present
    try {
      const cleanData = JSON.parse(JSON.stringify(data !== undefined ? data : null));
      const payload = (typeof cleanData === 'object' && cleanData !== null) ? cleanData : { value: cleanData };
      await fetch(`/api/db/${collectionName}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      }).catch(() => {});
    } catch {
      // Ignored for serverless / static frontend environments
    }
  } catch (err) {
    console.error(`Failed to save collection ${collectionName}:`, err);
  }
}

export async function resetAllStoreDataToFresh(): Promise<boolean> {
  return await resetFirestoreDatabaseToFresh();
}


