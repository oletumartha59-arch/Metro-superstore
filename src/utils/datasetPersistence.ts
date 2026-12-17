import { PersistedDatasetRecord } from '../types/sales';

const DB_NAME = 'metro_superstore_site_db';
const STORE_NAME = 'datasets';
const ACTIVE_KEY = 'active_dataset';

function openDatabase(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      if (typeof window === 'undefined' || !window.indexedDB) {
        resolve(null);
        return;
      }
      const req = window.indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadPersistedDatasetFromIndexedDb(): Promise<PersistedDatasetRecord | null> {
  const db = await openDatabase();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(ACTIVE_KEY);
      req.onsuccess = () => {
        const val = req.result as PersistedDatasetRecord | undefined;
        db.close();
        if (val && typeof val === 'object' && (val.csvText || val.payload)) {
          resolve(val);
        } else {
          resolve(null);
        }
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

export async function savePersistedDatasetToIndexedDb(
  record: PersistedDatasetRecord
): Promise<void> {
  const db = await openDatabase();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(record, ACTIVE_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export async function loadPersistedDatasetFromServer(): Promise<PersistedDatasetRecord | null> {
  try {
    const res = await fetch('/api/dataset', { method: 'GET' });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      ok?: boolean;
      exists?: boolean;
      dataset?: PersistedDatasetRecord;
    };
    if (!data.ok || !data.exists || !data.dataset) {
      return null;
    }
    return data.dataset;
  } catch {
    return null;
  }
}

export async function savePersistedDatasetToServer(
  record: PersistedDatasetRecord
): Promise<boolean> {
  try {
    const res = await fetch('/api/dataset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(record),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function persistDatasetEverywhere(
  record: PersistedDatasetRecord
): Promise<boolean> {
  const [serverSaved] = await Promise.all([
    savePersistedDatasetToServer(record),
    savePersistedDatasetToIndexedDb(record),
  ]);
  return serverSaved;
}
