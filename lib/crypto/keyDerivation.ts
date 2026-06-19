/**
 * PIN-to-key derivation using PBKDF2 via WebCrypto.
 * Produces an AES-256-GCM CryptoKey from the user's PIN.
 */
import * as Crypto from 'expo-crypto';
import { getSetting, setSetting } from '../db/queries';

const PBKDF2_ITERATIONS = 100_000;
const KEY_LENGTH = 256; // bits
const SALT_KEY = 'pbkdf2_salt';
const PIN_HASH_KEY = 'pin_hash';

/**
 * Get or generate a persistent PBKDF2 salt stored in app_settings.
 */
async function getSalt(): Promise<Uint8Array> {
  const storedSalt = await getSetting(SALT_KEY);
  if (storedSalt) {
    const binary = atob(storedSalt);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }
  // Generate new 32-byte salt
  const salt = Crypto.getRandomValues(new Uint8Array(32));
  let binary = '';
  for (let i = 0; i < salt.length; i++) binary += String.fromCharCode(salt[i]);
  await setSetting(SALT_KEY, btoa(binary));
  return salt;
}

/**
 * Derive an AES-256-GCM CryptoKey from a PIN string using PBKDF2.
 */
export async function deriveKeyFromPIN(pin: string): Promise<CryptoKey> {
  const salt = await getSalt();
  const encoder = new TextEncoder();
  const pinBuffer = encoder.encode(pin);

  // Import raw PIN bytes as a PBKDF2 key
  const baseKey = await crypto.subtle.importKey(
    'raw',
    pinBuffer,
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  // Derive AES-GCM key
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt.buffer as ArrayBuffer,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: KEY_LENGTH },
    false,    // not extractable — stays in memory only
    ['encrypt', 'decrypt']
  );
}

/**
 * Store a SHA-256 hash of the PIN (for verification without the key).
 */
export async function storePINHash(pin: string): Promise<void> {
  const salt = await getSalt();
  const hash = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    pin + btoa(String.fromCharCode(...salt))
  );
  await setSetting(PIN_HASH_KEY, hash);
}

/**
 * Verify a PIN against the stored hash.
 */
export async function verifyPIN(pin: string): Promise<boolean> {
  const storedHash = await getSetting(PIN_HASH_KEY);
  if (!storedHash) return false;
  const salt = await getSalt();
  const hash = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    pin + btoa(String.fromCharCode(...salt))
  );
  return hash === storedHash;
}

/**
 * Check if a PIN has been set up.
 */
export async function hasPINBeenSet(): Promise<boolean> {
  const hash = await getSetting(PIN_HASH_KEY);
  return hash !== null;
}

/**
 * Reset all PIN data (danger — vault becomes inaccessible).
 */
export async function resetPINData(): Promise<void> {
  await setSetting(PIN_HASH_KEY, '');
  await setSetting(SALT_KEY, '');
}
