/**
 * Manual vault backup/export and import.
 * Exports encrypted vault as a JSON bundle that can be shared or restored.
 */
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { getAllDocuments, getAllReminders, insertDocument, insertReminder } from './db/queries';
import { encryptString, decryptString } from './crypto/encrypt';

export interface VaultBundle {
  version: number;
  exportedAt: string;
  documents: object[];
  reminders: object[];
}

/**
 * Export the full encrypted vault as a sharable JSON file.
 * The bundle itself is encrypted with the user's key.
 */
export async function exportVault(cryptoKey: CryptoKey): Promise<void> {
  const [documents, reminders] = await Promise.all([
    getAllDocuments(),
    getAllReminders(),
  ]);

  const bundle: VaultBundle = {
    version: 1,
    exportedAt: new Date().toISOString(),
    documents,
    reminders,
  };

  const encrypted = await encryptString(JSON.stringify(bundle), cryptoKey);
  const exportPath = (FileSystem.documentDirectory ?? '') + `docvault_backup_${Date.now()}.dvbak`;

  await FileSystem.writeAsStringAsync(exportPath, encrypted, {
    encoding: FileSystem.EncodingType.UTF8,
  });

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(exportPath, {
      mimeType: 'application/octet-stream',
      dialogTitle: 'Export DocVault Backup',
    });
  }
}

/**
 * Import an encrypted vault bundle.
 */
export async function importVault(
  bundlePath: string,
  cryptoKey: CryptoKey
): Promise<{ docCount: number; reminderCount: number }> {
  const encrypted = await FileSystem.readAsStringAsync(bundlePath, {
    encoding: FileSystem.EncodingType.UTF8,
  });

  const decrypted = await decryptString(encrypted, cryptoKey);
  const bundle: VaultBundle = JSON.parse(decrypted);

  let docCount = 0;
  let reminderCount = 0;

  for (const doc of bundle.documents) {
    try {
      await insertDocument(doc as any);
      docCount++;
    } catch {
      // Skip duplicates
    }
  }

  for (const reminder of bundle.reminders) {
    try {
      await insertReminder(reminder as any);
      reminderCount++;
    } catch {
      // Skip duplicates
    }
  }

  return { docCount, reminderCount };
}

