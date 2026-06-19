/**
 * useDocuments hook — SQLite-backed document CRUD with Zustand cache.
 */
import { useCallback, useEffect } from 'react';
import * as FileSystem from 'expo-file-system/legacy';
import { useDocumentsStore } from '../stores/documentsStore';
import { useAuthStore } from '../stores/authStore';
import {
  getAllDocuments,
  getDocumentsByCategory,
  insertDocument,
  updateDocument as dbUpdate,
  deleteDocument as dbDelete,
  getExpiringDocuments,
  insertDocumentVersion,
  type DocumentRecord,
  getDocumentById,
} from '../lib/db/queries';
import { encryptFile, getEncryptedPath } from '../lib/crypto/encrypt';
import { categoriseDocument } from '../lib/ocr/categorise';
import { extractExpiryDate, extractIssuedBy, extractDocNumber } from '../lib/ocr/extractExpiry';
import { extractTextFromImage } from '../lib/ocr/textRecognition';
import { useSyncStore } from '../stores/syncStore';
import { uploadToDrive, getDriveFileByName } from '../lib/googleDrive';
import * as Crypto from 'expo-crypto';

export function useDocuments(category?: string) {
  const { documents, isLoading, setDocuments, addDocument, updateDocument, removeDocument, setLoading } =
    useDocumentsStore();
  const { cryptoKey } = useAuthStore();
  const { googleUser, driveEnabled } = useSyncStore();

  const loadDocuments = useCallback(async () => {
    setLoading(true);
    try {
      const docs = category
        ? await getDocumentsByCategory(category)
        : await getAllDocuments();
      setDocuments(docs);
    } finally {
      setLoading(false);
    }
  }, [category]);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  const saveDocument = useCallback(
    async (params: {
      name: string;
      docType: string;
      imageUri: string;
      mimeType?: string;
      note?: string;
    }) => {
      if (!cryptoKey) throw new Error('App is locked');

      const { name, docType, imageUri, mimeType = 'image/jpeg', note } = params;
      const id = Crypto.randomUUID();
      const now = new Date().toISOString();

      // Run OCR
      const ocrText = await extractTextFromImage(imageUri);
      const category = categoriseDocument(ocrText);
      const expiryDate = extractExpiryDate(ocrText);
      const issuedBy = extractIssuedBy(ocrText);
      const docNumber = extractDocNumber(ocrText);

      // Encrypt the file
      const encPath = await encryptFile(imageUri, id, cryptoKey);

      const doc: DocumentRecord = {
        id,
        name,
        doc_type: docType,
        category,
        mime_type: mimeType,
        file_path: encPath,
        thumbnail_path: null,
        expiry_date: expiryDate?.toISOString().split('T')[0] ?? null,
        issue_date: null,
        issued_by: issuedBy,
        doc_number: docNumber,
        extracted: ocrText ? JSON.stringify({ raw: ocrText }) : null,
        drive_file_id: null,
        synced: 0,
        last_synced_at: null,
        created_at: now,
        updated_at: now,
      };

      // Optimistic update
      addDocument(doc);

      // Persist to SQLite
      await insertDocument(doc);

      // Save version record
      await insertDocumentVersion({
        id: Crypto.randomUUID(),
        document_id: id,
        file_path: encPath,
        created_at: now,
        note: note ?? 'Initial upload',
      });

      // Background Drive sync
      if (driveEnabled && googleUser?.accessToken) {
        try {
          const encContent = await FileSystem.readAsStringAsync(encPath);
          const driveId = await uploadToDrive(
            googleUser.accessToken,
            `${id}.enc`,
            encContent
          );
          await dbUpdate(id, { drive_file_id: driveId, synced: 1, last_synced_at: new Date().toISOString() });
          updateDocument(id, { drive_file_id: driveId, synced: 1 });
        } catch (e) {
          console.warn('Drive sync failed silently:', e);
        }
      }

      return doc;
    },
    [cryptoKey, driveEnabled, googleUser]
  );

  const deleteDoc = useCallback(
    async (id: string) => {
      const doc = await getDocumentById(id);
      if (doc) {
        // Remove encrypted file from filesystem
        try {
          const exists = await FileSystem.getInfoAsync(doc.file_path);
          if (exists.exists) await FileSystem.deleteAsync(doc.file_path);
        } catch {}
      }
      await dbDelete(id);
      removeDocument(id);
    },
    []
  );

  const getExpiringDocs = useCallback(
    async (withinDays = 30) => getExpiringDocuments(withinDays),
    []
  );

  return {
    documents,
    isLoading,
    loadDocuments,
    saveDocument,
    deleteDoc,
    getExpiringDocs,
  };
}

