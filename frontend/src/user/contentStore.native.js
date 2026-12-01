// Cache gói nội dung offline bằng SQLite trên iOS/Android.
// Metro tự chọn file .native.js này; bản web dùng contentStore.js (AsyncStorage).
import * as SQLite from 'expo-sqlite';

const DB_NAME = 'linhung-content.db';
const K_BUNDLE = 'bundle';
const K_BUNDLE_AT = 'bundle_at';

let dbPromise = null;

const open = () => {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync(DB_NAME).then(async (db) => {
      await db.execAsync(`
        PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS content_cache (
          key        TEXT PRIMARY KEY NOT NULL,
          value      TEXT NOT NULL,
          updated_at INTEGER NOT NULL
        );
      `);
      return db;
    });
  }
  return dbPromise;
};

const readJSON = async (key) => {
  try {
    const db = await open();
    const row = await db.getFirstAsync('SELECT value FROM content_cache WHERE key = ?', [key]);
    return row?.value ? JSON.parse(row.value) : null;
  } catch {
    return null;
  }
};

const writeJSON = async (key, value) => {
  const db = await open();
  await db.runAsync(
    `INSERT INTO content_cache (key, value, updated_at) VALUES (?, ?, ?)
     ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    [key, JSON.stringify(value), Date.now()],
  );
};

export const getBundle = () => readJSON(K_BUNDLE);

export const getBundleAt = () => readJSON(K_BUNDLE_AT);

export const saveBundle = async (bundle) => {
  try {
    await writeJSON(K_BUNDLE, bundle);
    await writeJSON(K_BUNDLE_AT, { at: Date.now(), version: bundle?.version || null });
  } catch { }
};

export const clearBundle = async () => {
  try {
    const db = await open();
    await db.runAsync('DELETE FROM content_cache WHERE key IN (?, ?)', [K_BUNDLE, K_BUNDLE_AT]);
  } catch { }
};

export default { K_BUNDLE, K_BUNDLE_AT, getBundle, getBundleAt, saveBundle, clearBundle };
