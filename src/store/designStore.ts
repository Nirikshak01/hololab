import type { ChatMessage } from "../utils/sceneStats";

export interface SavedDesign {
  id: string;
  title: string;
  code: string;
  chatHistory: ChatMessage[];
  partCount: number;
  lineCount: number;
  updatedAt: number;
  thumbnailDataUrl?: string;
}

const DB_NAME = "hololab-designs-db";
const DB_VERSION = 1;
const STORE_NAME = "designs";

const memoryFallback = new Map<string, SavedDesign>();

function hasIndexedDB(): boolean {
  try {
    return typeof window !== "undefined" && typeof window.indexedDB !== "undefined";
  } catch {
    return false;
  }
}

function openDesignsDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: "id" });
        store.createIndex("updatedAt", "updatedAt", { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Failed to open IndexedDB"));
  });
}

export async function listDesigns(): Promise<SavedDesign[]> {
  if (!hasIndexedDB()) {
    return Array.from(memoryFallback.values()).sort(
      (a, b) => b.updatedAt - a.updatedAt
    );
  }
  try {
    const db = await openDesignsDB();
    return await new Promise<SavedDesign[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result as SavedDesign[]) ?? [];
        items.sort((a, b) => b.updatedAt - a.updatedAt);
        resolve(items);
      };
      req.onerror = () => reject(req.error ?? new Error("Failed to read designs"));
      tx.oncomplete = () => db.close();
    });
  } catch {
    return Array.from(memoryFallback.values()).sort(
      (a, b) => b.updatedAt - a.updatedAt
    );
  }
}

export async function getDesign(id: string): Promise<SavedDesign | null> {
  if (!hasIndexedDB()) {
    return memoryFallback.get(id) ?? null;
  }
  try {
    const db = await openDesignsDB();
    return await new Promise<SavedDesign | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(id);
      req.onsuccess = () => resolve((req.result as SavedDesign) ?? null);
      req.onerror = () => reject(req.error ?? new Error("Failed to load design"));
      tx.oncomplete = () => db.close();
    });
  } catch {
    return memoryFallback.get(id) ?? null;
  }
}

export async function saveDesign(design: SavedDesign): Promise<void> {
  memoryFallback.set(design.id, design);
  if (!hasIndexedDB()) return;
  try {
    const db = await openDesignsDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(design);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error ?? new Error("Failed to save design"));
      tx.oncomplete = () => db.close();
    });
  } catch {
    // Keep memory fallback quietly when IndexedDB is restricted
  }
}

export async function deleteDesign(id: string): Promise<void> {
  memoryFallback.delete(id);
  if (!hasIndexedDB()) return;
  try {
    const db = await openDesignsDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error ?? new Error("Failed to delete design"));
      tx.oncomplete = () => db.close();
    });
  } catch {
    // ignore storage errors
  }
}

export function createDesignId(): string {
  return `design-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}
