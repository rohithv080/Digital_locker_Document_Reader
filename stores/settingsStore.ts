/**
 * Settings store — app preferences persisted in SQLite.
 */
import { create } from 'zustand';

interface SettingsState {
  biometricsEnabled: boolean;
  autoLockSeconds: number;
  notificationsEnabled: boolean;
  hasCompletedOnboarding: boolean;

  setBiometrics: (enabled: boolean) => void;
  setAutoLock: (seconds: number) => void;
  setNotifications: (enabled: boolean) => void;
  setOnboardingComplete: (complete: boolean) => void;
}

export const useSettingsStore = create<SettingsState>((set) => ({
  biometricsEnabled: false,
  autoLockSeconds: 60,
  notificationsEnabled: true,
  hasCompletedOnboarding: false,

  setBiometrics: (enabled) => set({ biometricsEnabled: enabled }),
  setAutoLock: (seconds) => set({ autoLockSeconds: seconds }),
  setNotifications: (enabled) => set({ notificationsEnabled: enabled }),
  setOnboardingComplete: (complete) => set({ hasCompletedOnboarding: complete }),
}));
