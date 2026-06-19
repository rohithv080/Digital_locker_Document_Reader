/**
 * SQLite schema and migrations for DocVault.
 * All encrypted metadata — never stores plaintext content.
 */
import * as SQLite from 'expo-sqlite';

let _db: SQLite.SQLiteDatabase | null = null;

export async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (_db) return _db;
  _db = await SQLite.openDatabaseAsync('docvault.db');
  await initSchema(_db);
  return _db;
}

async function initSchema(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS documents (
      id              TEXT PRIMARY KEY,
      name            TEXT NOT NULL,
      doc_type        TEXT NOT NULL DEFAULT 'Other',
      category        TEXT NOT NULL DEFAULT 'other',
      mime_type       TEXT NOT NULL DEFAULT 'image/jpeg',
      file_path       TEXT NOT NULL,
      thumbnail_path  TEXT,
      expiry_date     TEXT,
      issue_date      TEXT,
      issued_by       TEXT,
      doc_number      TEXT,
      extracted       TEXT,
      drive_file_id   TEXT,
      synced          INTEGER NOT NULL DEFAULT 0,
      last_synced_at  TEXT,
      created_at      TEXT NOT NULL,
      updated_at      TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS document_versions (
      id          TEXT PRIMARY KEY,
      document_id TEXT NOT NULL,
      file_path   TEXT NOT NULL,
      created_at  TEXT NOT NULL,
      note        TEXT,
      FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS reminders (
      id              TEXT PRIMARY KEY,
      document_id     TEXT NOT NULL,
      remind_at       TEXT NOT NULL,
      days_before     INTEGER NOT NULL DEFAULT 30,
      notification_id TEXT,
      sent            INTEGER NOT NULL DEFAULT 0,
      created_at      TEXT NOT NULL,
      FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_docs_category ON documents(category);
    CREATE INDEX IF NOT EXISTS idx_docs_expiry   ON documents(expiry_date);
    CREATE INDEX IF NOT EXISTS idx_reminders_doc ON reminders(document_id);
  `);
}

export async function closeDb(): Promise<void> {
  if (_db) {
    await _db.closeAsync();
    _db = null;
  }
}
