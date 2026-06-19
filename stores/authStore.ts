/**
 * Auth store — PIN state and derived AES key held in memory only.
 * The derived key is NEVER persisted to disk.
 */
import { create } from 'zustand';

interface AuthState {
  isUnlocked: boolean;
  isSetup: boolean;          // Whether PIN has been configured
  cryptoKey: CryptoKey | null;
  lastActivity: number;
  autoLockSeconds: number;

  unlock: (key: CryptoKey) => void;
  lock: () => void;
  setSetup: (setup: boolean) => void;
  recordActivity: () => void;
  setAutoLockSeconds: (seconds: number) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  isUnlocked: false,
  isSetup: false,
  cryptoKey: null,
  lastActivity: Date.now(),
  autoLockSeconds: 60, // Default: 60s

  unlock: (key) =>
    set({ isUnlocked: true, cryptoKey: key, lastActivity: Date.now() }),

  lock: () =>
    set({ isUnlocked: false, cryptoKey: null }),

  setSetup: (setup) => set({ isSetup: setup }),

  recordActivity: () => set({ lastActivity: Date.now() }),

  setAutoLockSeconds: (seconds) => set({ autoLockSeconds: seconds }),
}));
