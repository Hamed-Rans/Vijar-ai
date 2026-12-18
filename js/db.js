/* ============================================================
   db.js — لایه IndexedDB
   ذخیره جزوه‌ها، درس‌ها، هایلایت‌ها و تنظیمات — بدون localStorage
   (قانون پروژه: جزوه‌ها و عکس‌ها فقط در IndexedDB)
   ============================================================ */

const DB_NAME = 'vijar';
const DB_VERSION = 1;

let dbPromise = null;

/** باز کردن/ساخت پایگاه (یک بار، با مراجع بعدی از همان نمونه) */
export function openDb() {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = (event) => {
      const db = req.result;

      if (!db.objectStoreNames.contains('lessons')) {
        db.createObjectStore('lessons', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('notes')) {
        const notes = db.createObjectStore('notes', { keyPath: 'id' });
        notes.createIndex('by_lesson', 'lessonId', { unique: false });
        notes.createIndex('by_updated', 'updatedAt', { unique: false });
      }
      if (!db.objectStoreNames.contains('highlights')) {
        const hl = db.createObjectStore('highlights', { keyPath: 'id' });
        hl.createIndex('by_note', 'noteId', { unique: false });
        hl.createIndex('by_lesson', 'lessonId', { unique: false });
      }
      if (!db.objectStoreNames.contains('settings')) {
        db.createObjectStore('settings', { keyPath: 'key' });
      }

      // در آینده (پله عکس/PDF): store «media» با نسخه ۲ اضافه می‌شود.
      void event;
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    req.onblocked = () =>
      reject(new Error('پایگاه داده توسط تب دیگری قفل شده است.'));
  });

  return dbPromise;
}

/** اجرای یک تراکنش خواندنی/نوشتنی روی store دلخواه */
async function withStore(storeName, mode, fn) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const store = tx.objectStore(storeName);
    let result;

    try {
      result = fn(store);
    } catch (err) {
      reject(err);
      return;
    }

    tx.oncomplete = () => resolve(result && 'result' in result ? result.result : result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('تراکنش لغو شد.'));
  });
}

/** گرفتن یک رکورد با کلید */
export function get(storeName, key) {
  return withStore(storeName, 'readonly', (s) => s.get(key));
}

/** همه رکوردهای یک store */
export function getAll(storeName) {
  return withStore(storeName, 'readonly', (s) => s.getAll());
}

/** ثبت/به‌روزرسانی یک رکورد (keyPath داخلی) */
export function put(storeName, value) {
  return withStore(storeName, 'readwrite', (s) => s.put(value));
}

/** چندین رکورد در یک تراکنش */
export function putMany(storeName, values) {
  return withStore(storeName, 'readwrite', (s) => {
    values.forEach((v) => s.put(v));
  });
}

/** حذف با کلید */
export function del(storeName, key) {
  return withStore(storeName, 'readwrite', (s) => s.delete(key));
}

/** خالی کردن کل store (برای بازیابی بکاپ) */
export function clear(storeName) {
  return withStore(storeName, 'readwrite', (s) => s.clear());
}

/** شمارش رکوردهای یک store */
export function count(storeName) {
  return withStore(storeName, 'readonly', (s) => s.count());
}

/** گرفتن همه رکوردهای یک ایندکس */
export function getAllByIndex(storeName, indexName, query) {
  return withStore(storeName, 'readonly', (s) => s.index(indexName).getAll(query));
}
