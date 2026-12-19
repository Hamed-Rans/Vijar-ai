/* لایه ذخیره‌سازی آفلاین مبتنی بر IndexedDB (جزوه‌ها، هایلایت‌ها، سنجاق‌ها و صف محک) */
const DB_NAME = 'vijar_offline_db';
const DB_VER = 1;
const STORE_NOTES = 'notes_state';
const STORE_QUEUE = 'mahak_queue';

let _dbPromise = null;

function openDB() {
    if (!('indexedDB' in window)) {
        return Promise.resolve(null);
    }
    if (_dbPromise) return _dbPromise;
    _dbPromise = new Promise(resolve => {
        try {
            const req = indexedDB.open(DB_NAME, DB_VER);
            req.onupgradeneeded = e => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains(STORE_NOTES)) {
                    db.createObjectStore(STORE_NOTES, { keyPath: 'id' });
                }
                if (!db.objectStoreNames.contains(STORE_QUEUE)) {
                    db.createObjectStore(STORE_QUEUE, { keyPath: 'id' });
                }
            };
            req.onsuccess = e => resolve(e.target.result);
            req.onerror = () => resolve(null);
        } catch {
            resolve(null);
        }
    });
    return _dbPromise;
}

export async function saveNoteRecord(record) {
    const db = await openDB();
    if (!db) return false;
    return new Promise(resolve => {
        try {
            const tx = db.transaction(STORE_NOTES, 'readwrite');
            tx.objectStore(STORE_NOTES).put({ ...record, updatedAt: Date.now() });
            tx.oncomplete = () => resolve(true);
            tx.onerror = () => resolve(false);
        } catch {
            resolve(false);
        }
    });
}

export async function loadNoteRecord(id) {
    const db = await openDB();
    if (!db) return null;
    return new Promise(resolve => {
        try {
            const tx = db.transaction(STORE_NOTES, 'readonly');
            const req = tx.objectStore(STORE_NOTES).get(id);
            req.onsuccess = () => resolve(req.result || null);
            req.onerror = () => resolve(null);
        } catch {
            resolve(null);
        }
    });
}

export async function addMahakQueueItem(item) {
    const db = await openDB();
    if (!db) return false;
    return new Promise(resolve => {
        try {
            const tx = db.transaction(STORE_QUEUE, 'readwrite');
            tx.objectStore(STORE_QUEUE).put({ ...item, createdAt: Date.now() });
            tx.oncomplete = () => resolve(true);
            tx.onerror = () => resolve(false);
        } catch {
            resolve(false);
        }
    });
}

export async function removeMahakQueueItem(id) {
    const db = await openDB();
    if (!db) return false;
    return new Promise(resolve => {
        try {
            const tx = db.transaction(STORE_QUEUE, 'readwrite');
            tx.objectStore(STORE_QUEUE).delete(id);
            tx.oncomplete = () => resolve(true);
            tx.onerror = () => resolve(false);
        } catch {
            resolve(false);
        }
    });
}

export async function listMahakQueue() {
    const db = await openDB();
    if (!db) return [];
    return new Promise(resolve => {
        try {
            const tx = db.transaction(STORE_QUEUE, 'readonly');
            const req = tx.objectStore(STORE_QUEUE).getAll();
            req.onsuccess = () => resolve(req.result || []);
            req.onerror = () => resolve([]);
        } catch {
            resolve([]);
        }
    });
}
