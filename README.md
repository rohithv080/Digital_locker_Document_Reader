# 🔐 DocVault — Digital Document Locker

A **premium mobile-first digital document locker** built with React Native + Expo SDK 56. Store, scan, and get expiry reminders for Aadhaar, PAN, passport, insurance, RC book, and every document that matters — fully encrypted on your device.

> **Architecture: On-device first, Google Drive for cross-device sync — zero backend, zero paid services.**

---

## ✨ Features

| Feature | Implementation |
|---|---|
| **AES-256-GCM Encryption** | PIN → PBKDF2 (100k iterations) → in-memory key only |
| **On-device OCR** | Google ML Kit (`@react-native-ml-kit/text-recognition`) |
| **Rule-based Categorisation** | Keyword matching — no LLM, no API calls |
| **Expiry Reminders** | `expo-notifications` local scheduled — no FCM server |
| **Biometric Unlock** | `expo-local-authentication` (Face ID / Fingerprint) |
| **Google Drive Sync** | `drive.appdata` scope — hidden folder, user's own storage |
| **Cross-device Restore** | Sign in with Google on new phone → vault restored |
| **Offline-first** | All core features work without internet |
| **Zero developer cost** | No paid APIs, no server, no database, no Cloudinary |

---

## 🏗️ Tech Stack

```
React Native 0.85.3 + Expo SDK 56
Expo Router (file-based navigation)
Zustand (state management)
expo-sqlite (local metadata store)
expo-file-system/legacy (encrypted vault files)
expo-crypto + WebCrypto (AES-256-GCM)
react-native-reanimated v4 (animations)
react-native-gesture-handler (swipe gestures)
@expo-google-fonts/dm-sans + syne (typography)
@expo/vector-icons / Ionicons (icons)
```

---

## 📁 Project Structure

```
DigitalLocker/
├── app/
│   ├── (auth)/              # Onboarding + PIN screens
│   │   ├── onboarding.tsx   # 3-slide illustrated intro
│   │   └── pin.tsx          # PIN setup/unlock + biometric
│   ├── (tabs)/              # Main tab screens
│   │   ├── index.tsx        # Home dashboard
│   │   ├── vault.tsx        # Document vault with filters
│   │   ├── scan.tsx         # Camera scan + upload
│   │   ├── reminders.tsx    # Expiry reminder timeline
│   │   └── profile.tsx      # Settings + Drive sync
│   ├── document/[id].tsx    # Document detail modal
│   └── _layout.tsx          # Root layout (fonts, DB, auto-lock)
├── components/
│   ├── ui/                  # Card, Pill, DocCard, PinPad, AnimatedTabBar
│   └── scan/                # CameraOverlay, ProcessingSteps
├── lib/
│   ├── crypto/              # AES-256-GCM encrypt + PBKDF2 key derivation
│   ├── db/                  # SQLite schema + CRUD queries
│   ├── ocr/                 # ML Kit wrapper + categoriser + expiry extractor
│   ├── reminders.ts         # Local notification scheduling
│   ├── googleDrive.ts       # Google Drive OAuth + sync
│   └── backup.ts            # Encrypted vault export/import
├── stores/                  # Zustand: auth, documents, settings, sync
├── hooks/                   # useDocuments, useReminders, useBiometrics
├── constants/               # theme.ts, categories.ts
└── types/                   # mlkit.d.ts type declarations
```

---

## 🚀 Getting Started

### 1. Install dependencies

```bash
cd DigitalLocker
npm install
```

### 2. Configure Google OAuth (optional — for Drive sync)

1. Go to [https://console.cloud.google.com](https://console.cloud.google.com)
2. Create a project → Enable **Google Drive API**
3. Create OAuth 2.0 credentials (type: Android + iOS)
4. Copy your Client ID:

```bash
cp .env.example .env
# Edit .env and set EXPO_PUBLIC_GOOGLE_CLIENT_ID=your_client_id
```

> **Without this step, the app works fully** — Google Drive sync is optional. All local features work without any credentials.

### 3. Run on device

```bash
# Start Metro bundler
npx expo start

# Connect with Expo Go or run on simulator:
npm run android
npm run ios
```

> ⚠️ **OCR (ML Kit) and camera features require a development build** — they don't work in Expo Go. Use `npx expo run:android` or `npx expo run:ios` for full functionality.

### 4. Build for production

```bash
npx eas build --platform android --profile preview
npx eas build --platform ios --profile preview
```

---

## 🔐 Encryption Architecture

```
User PIN
  ↓ PBKDF2 (100,000 iterations, SHA-256, 32-byte output)
  ↓ AES-256-GCM CryptoKey (held in memory only)
  ↓ Encrypt file buffer → { iv, ciphertext } 
  ↓ Write JSON blob → FileSystem.documentDirectory/vault/<docId>.enc
  ↓ Store metadata → expo-sqlite (path, expiry, category...)

On retrieval:
  ↓ Read .enc blob from filesystem
  ↓ Re-derive key from PIN (in memory)
  ↓ AES-GCM decrypt → render in-app only

On lock:
  ↓ Key wiped from Zustand authStore memory
  ↓ PIN/biometric required to re-derive key
```

**The plaintext of a document is NEVER written to disk.** Even Google Drive only receives encrypted ciphertext.

---

## ☁️ Google Drive Sync

Uses `drive.appdata` scope — a **hidden folder** in the user's Google Drive:
- Invisible in Drive UI
- Only this app can read it
- Still encrypted (Google never sees plaintext)
- User's own free 15GB — developer pays nothing

**Cross-device restore flow:**
1. Install app on new phone
2. Sign in with Google in Profile → Backup & Sync
3. Tap "Restore from Drive"
4. Enter your PIN to decrypt
5. Vault restored ✓

---

## 📱 Screens

| Screen | Description |
|---|---|
| **Onboarding** | 3 illustrated slides explaining the app |
| **PIN Setup/Unlock** | 6-digit PIN with biometric option |
| **Home** | Stats, expiring docs carousel, recent docs grid |
| **Vault** | Category-filtered document grid with FAB |
| **Scan** | Camera + gallery with animated corner guides |
| **Reminders** | Timeline of upcoming expiry alerts |
| **Profile** | Security, Drive sync, storage stats, export |
| **Document Detail** | Metadata cards + version history + reminder toggle |

---

## ⚠️ Important Notes

### PIN Reset Warning
There is **no server-side PIN reset**. If a user forgets their PIN, their encrypted vault data becomes inaccessible. This is by design — the security model requires no server to store keys. Users are warned about this during setup.

### ML Kit OCR
- Requires a **native build** (not Expo Go)
- Works completely **offline** — no internet required
- Install via EAS Build or `expo run:android`

### Google Drive Sync
- Requires a Google OAuth Client ID (free, one-time setup)
- The `drive.appdata` scope only requires enabling Drive API — no billing needed
- Works silently in background after first sign-in

---

## 🎨 Design System

| Token | Value |
|---|---|
| Background | `#0D0F14` |
| Card surface | `#141820` |
| Primary accent | `#6C63FF` (Electric Indigo) |
| Success | `#00C896` (Soft Emerald) |
| Warning | `#FFB347` |
| Danger | `#FF6B6B` |
| UI font | DM Sans |
| Display font | Syne |

---

## 📜 License

MIT — free to use, modify, and distribute.
