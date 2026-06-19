/**
 * On-device AES-256-GCM encryption using expo-crypto.
 * expo-crypto exposes CryptoKey via SubtleCrypto — we use the Web Crypto API
 * that Expo bundles with Hermes/JSC.
 */
import * as Crypto from 'expo-crypto';
import * as FileSystem from 'expo-file-system/legacy';

const VAULT_DIR = (FileSystem.documentDirectory ?? '') + 'vault/';

export interface EncryptedPayload {
  iv: string;       // base64
  data: string;     // base64 ciphertext
  tag: string;      // base64 auth tag (last 16 bytes of GCM output)
  version: number;  // encryption version for forward compat
}

// ─── Vault directory setup ────────────────────────────────────────────────────

export async function ensureVaultDir(): Promise<void> {
  const info = await FileSystem.getInfoAsync(VAULT_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(VAULT_DIR, { intermediates: true });
  }
}

export function getEncryptedPath(docId: string): string {
  return VAULT_DIR + docId + '.enc';
}

// ─── Encryption / Decryption ─────────────────────────────────────────────────

/**
 * Encrypt a file URI and save the encrypted blob to the vault.
 * Returns the path of the saved .enc file.
 */
export async function encryptFile(
  sourceUri: string,
  docId: string,
  cryptoKey: CryptoKey
): Promise<string> {
  await ensureVaultDir();

  // Read the file as base64
  const base64 = await FileSystem.readAsStringAsync(sourceUri, {
    encoding: FileSystem.EncodingType.Base64,
  });

  // Convert base64 → Uint8Array
  const binaryStr = atob(base64);
  const bytes = new Uint8Array(binaryStr.length);
  for (let i = 0; i < binaryStr.length; i++) {
    bytes[i] = binaryStr.charCodeAt(i);
  }

  // Generate random 12-byte IV
  const ivRaw = Crypto.getRandomValues(new Uint8Array(12));
  const iv = new Uint8Array(ivRaw.buffer as ArrayBuffer);

  // AES-GCM encrypt
  const cipherBuffer = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    cryptoKey,
    bytes.buffer as ArrayBuffer
  );

  // Payload: { iv: base64, data: base64 }
  const payload: EncryptedPayload = {
    iv: uint8ToBase64(iv),
    data: arrayBufferToBase64(cipherBuffer),
    tag: '',        // GCM auth tag is appended inside cipherBuffer by WebCrypto
    version: 1,
  };

  const encPath = getEncryptedPath(docId);
  await FileSystem.writeAsStringAsync(encPath, JSON.stringify(payload), {
    encoding: FileSystem.EncodingType.UTF8,
  });

  return encPath;
}

/**
 * Decrypt an encrypted file from the vault.
 * Returns a data URI that can be used in Image components.
 */
export async function decryptFile(
  encPath: string,
  mimeType: string,
  cryptoKey: CryptoKey
): Promise<string> {
  const raw = await FileSystem.readAsStringAsync(encPath, {
    encoding: FileSystem.EncodingType.UTF8,
  });
  const payload: EncryptedPayload = JSON.parse(raw);

  const ivRaw = base64ToUint8(payload.iv);
  const iv = new Uint8Array(ivRaw.buffer as ArrayBuffer);
  const cipherBuffer = base64ToArrayBuffer(payload.data);

  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    cryptoKey,
    cipherBuffer
  );

  const base64 = arrayBufferToBase64(decrypted);
  return `data:${mimeType};base64,${base64}`;
}

/**
 * Encrypt a plain text string (for metadata backup).
 */
export async function encryptString(
  plaintext: string,
  cryptoKey: CryptoKey
): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(plaintext);
  const ivRaw = Crypto.getRandomValues(new Uint8Array(12));
  const iv = new Uint8Array(ivRaw.buffer as ArrayBuffer);

  const cipherBuffer = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    cryptoKey,
    data.buffer as ArrayBuffer
  );

  const payload: EncryptedPayload = {
    iv: uint8ToBase64(iv),
    data: arrayBufferToBase64(cipherBuffer),
    tag: '',
    version: 1,
  };
  return btoa(JSON.stringify(payload));
}

export async function decryptString(
  encoded: string,
  cryptoKey: CryptoKey
): Promise<string> {
  const payload: EncryptedPayload = JSON.parse(atob(encoded));
  const ivRaw = base64ToUint8(payload.iv);
  const iv = new Uint8Array(ivRaw.buffer as ArrayBuffer);
  const cipherBuffer = base64ToArrayBuffer(payload.data);

  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    cryptoKey,
    cipherBuffer
  );
  const decoder = new TextDecoder();
  return decoder.decode(decrypted);
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToUint8(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  return uint8ToBase64(bytes);
}

function base64ToArrayBuffer(b64: string): ArrayBuffer {
  return base64ToUint8(b64).buffer as ArrayBuffer;
}
