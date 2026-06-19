/**
 * SQLite CRUD helpers for DocVault.
 */
import { getDb } from './schema';

export interface DocumentRecord {
  id: string;
  name: string;
  doc_type: string;
  category: string;
  mime_type: string;
  file_path: string;
  thumbnail_path: string | null;
  expiry_date: string | null;
  issue_date: string | null;
  issued_by: string | null;
  doc_number: string | null;
  extracted: string | null;
  drive_file_id: string | null;
  synced: number;
  last_synced_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DocumentVersionRecord {
  id: string;
  document_id: string;
  file_path: string;
  created_at: string;
  note: string | null;
}

export interface ReminderRecord {
  id: string;
  document_id: string;
  remind_at: string;
  days_before: number;
  notification_id: string | null;
  sent: number;
  created_at: string;
}

// ─── Documents ───────────────────────────────────────────────────────────────

export async function insertDocument(doc: DocumentRecord): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO documents (id, name, doc_type, category, mime_type, file_path, thumbnail_path,
      expiry_date, issue_date, issued_by, doc_number, extracted, drive_file_id, synced,
      last_synced_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      doc.id, doc.name, doc.doc_type, doc.category, doc.mime_type, doc.file_path,
      doc.thumbnail_path ?? null, doc.expiry_date ?? null, doc.issue_date ?? null,
      doc.issued_by ?? null, doc.doc_number ?? null, doc.extracted ?? null,
      doc.drive_file_id ?? null, doc.synced, doc.last_synced_at ?? null,
      doc.created_at, doc.updated_at,
    ]
  );
}

export async function getAllDocuments(): Promise<DocumentRecord[]> {
  const db = await getDb();
  return db.getAllAsync<DocumentRecord>(
    'SELECT * FROM documents ORDER BY updated_at DESC'
  );
}

export async function getDocumentsByCategory(category: string): Promise<DocumentRecord[]> {
  const db = await getDb();
  return db.getAllAsync<DocumentRecord>(
    'SELECT * FROM documents WHERE category = ? ORDER BY updated_at DESC',
    [category]
  );
}

export async function getDocumentById(id: string): Promise<DocumentRecord | null> {
  const db = await getDb();
  return db.getFirstAsync<DocumentRecord>(
    'SELECT * FROM documents WHERE id = ?',
    [id]
  );
}

export async function updateDocument(
  id: string,
  updates: Partial<Omit<DocumentRecord, 'id' | 'created_at'>>
): Promise<void> {
  const db = await getDb();
  const fields = Object.keys(updates)
    .map((k) => `${k} = ?`)
    .join(', ');
  const values = [...Object.values(updates), id];
  await db.runAsync(`UPDATE documents SET ${fields} WHERE id = ?`, values);
}

export async function deleteDocument(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM documents WHERE id = ?', [id]);
}

export async function getExpiringDocuments(withinDays = 60): Promise<DocumentRecord[]> {
  const db = await getDb();
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() + withinDays);
  return db.getAllAsync<DocumentRecord>(
    `SELECT * FROM documents
     WHERE expiry_date IS NOT NULL
       AND expiry_date <= ?
     ORDER BY expiry_date ASC`,
    [cutoff.toISOString().split('T')[0]]
  );
}

// ─── Document Versions ───────────────────────────────────────────────────────

export async function insertDocumentVersion(version: DocumentVersionRecord): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'INSERT INTO document_versions (id, document_id, file_path, created_at, note) VALUES (?, ?, ?, ?, ?)',
    [version.id, version.document_id, version.file_path, version.created_at, version.note ?? null]
  );
}

export async function getDocumentVersions(documentId: string): Promise<DocumentVersionRecord[]> {
  const db = await getDb();
  return db.getAllAsync<DocumentVersionRecord>(
    'SELECT * FROM document_versions WHERE document_id = ? ORDER BY created_at DESC',
    [documentId]
  );
}

// ─── Reminders ───────────────────────────────────────────────────────────────

export async function insertReminder(reminder: ReminderRecord): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO reminders (id, document_id, remind_at, days_before, notification_id, sent, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      reminder.id, reminder.document_id, reminder.remind_at,
      reminder.days_before, reminder.notification_id ?? null,
      reminder.sent, reminder.created_at,
    ]
  );
}

export async function getAllReminders(): Promise<ReminderRecord[]> {
  const db = await getDb();
  return db.getAllAsync<ReminderRecord>(
    `SELECT r.*, d.name as doc_name
     FROM reminders r
     JOIN documents d ON r.document_id = d.id
     ORDER BY r.remind_at ASC`
  );
}

export async function getRemindersByDocument(documentId: string): Promise<ReminderRecord[]> {
  const db = await getDb();
  return db.getAllAsync<ReminderRecord>(
    'SELECT * FROM reminders WHERE document_id = ?',
    [documentId]
  );
}

export async function updateReminder(
  id: string,
  updates: Partial<ReminderRecord>
): Promise<void> {
  const db = await getDb();
  const fields = Object.keys(updates).map((k) => `${k} = ?`).join(', ');
  await db.runAsync(
    `UPDATE reminders SET ${fields} WHERE id = ?`,
    [...Object.values(updates), id]
  );
}

export async function deleteReminder(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM reminders WHERE id = ?', [id]);
}

// ─── App Settings ────────────────────────────────────────────────────────────

export async function getSetting(key: string): Promise<string | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM app_settings WHERE key = ?',
    [key]
  );
  return row?.value ?? null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)',
    [key, value]
  );
}
