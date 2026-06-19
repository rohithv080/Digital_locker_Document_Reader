/**
 * Sync store — Google Drive token and per-document sync status.
 */
import { create } from 'zustand';
import type { GoogleUser } from '../lib/googleDrive';

type SyncStatus = 'idle' | 'syncing' | 'success' | 'error';

interface SyncState {
  googleUser: GoogleUser | null;
  syncStatus: SyncStatus;
  lastSyncedAt: Date | null;
  syncError: string | null;
  driveEnabled: boolean;

  setGoogleUser: (user: GoogleUser | null) => void;
  setSyncStatus: (status: SyncStatus) => void;
  setLastSynced: (date: Date) => void;
  setSyncError: (error: string | null) => void;
  setDriveEnabled: (enabled: boolean) => void;
  signOut: () => void;
}

export const useSyncStore = create<SyncState>((set) => ({
  googleUser: null,
  syncStatus: 'idle',
  lastSyncedAt: null,
  syncError: null,
  driveEnabled: false,

  setGoogleUser: (user) => set({ googleUser: user }),
  setSyncStatus: (status) => set({ syncStatus: status }),
  setLastSynced: (date) => set({ lastSyncedAt: date, syncStatus: 'success', syncError: null }),
  setSyncError: (error) => set({ syncError: error, syncStatus: 'error' }),
  setDriveEnabled: (enabled) => set({ driveEnabled: enabled }),
  signOut: () => set({ googleUser: null, driveEnabled: false, syncStatus: 'idle' }),
}));
