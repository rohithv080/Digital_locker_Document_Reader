/**
 * Google Drive sync module — cross-device restore via user's own Drive.
 * Uses drive.appdata scope (hidden from Drive UI, free, zero developer cost).
 */
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';

WebBrowser.maybeCompleteAuthSession();

// ─── Constants ────────────────────────────────────────────────────────────────

const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
const DRIVE_API = 'https://www.googleapis.com/drive/v3';
const UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3';

// TODO: Replace with your OAuth 2.0 client ID from console.cloud.google.com
export const GOOGLE_CLIENT_ID =
  process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID ?? 'YOUR_GOOGLE_OAUTH_CLIENT_ID';


export interface GoogleUser {
  accessToken: string;
  email: string;
  name: string;
}

export async function signInWithGoogle(): Promise<GoogleUser> {
  const discoveryDoc = await AuthSession.fetchDiscoveryAsync('https://accounts.google.com');
  const redirectUri = AuthSession.makeRedirectUri({ scheme: 'docvault' });

  const request = new AuthSession.AuthRequest({
    clientId: GOOGLE_CLIENT_ID,
    scopes: [DRIVE_SCOPE, 'profile', 'email', 'openid'],
    redirectUri,
    responseType: AuthSession.ResponseType.Token,
  });

  const result = await request.promptAsync(discoveryDoc);

  if (result.type !== 'success' || !result.authentication?.accessToken) {
    throw new Error('Google sign-in was cancelled or failed');
  }

  const { accessToken } = result.authentication;

  // Fetch user info
  const userRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const userInfo = await userRes.json();

  return {
    accessToken,
    email: userInfo.email ?? '',
    name: userInfo.name ?? '',
  };
}

// ─── Drive operations ─────────────────────────────────────────────────────────

export interface DriveFile {
  id: string;
  name: string;
  modifiedTime: string;
}

export async function listDriveFiles(accessToken: string): Promise<DriveFile[]> {
  const res = await fetch(
    `${DRIVE_API}/files?spaces=appDataFolder&fields=files(id,name,modifiedTime)&pageSize=1000`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!res.ok) throw new Error(`Drive list failed: ${res.status}`);
  const json = await res.json();
  return json.files ?? [];
}

export async function uploadToDrive(
  accessToken: string,
  fileName: string,
  content: string,
  existingFileId?: string
): Promise<string> {
  const metadata = { name: fileName, parents: existingFileId ? undefined : ['appDataFolder'] };

  const blob = new Blob([content], { type: 'application/octet-stream' });
  const metaBlob = new Blob([JSON.stringify(metadata)], { type: 'application/json' });

  const form = new FormData();
  form.append('metadata', metaBlob as unknown as File);
  form.append('file', blob as unknown as File);

  const url = existingFileId
    ? `${UPLOAD_API}/files/${existingFileId}?uploadType=multipart`
    : `${UPLOAD_API}/files?uploadType=multipart`;

  const method = existingFileId ? 'PATCH' : 'POST';

  const res = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${accessToken}` },
    body: form,
  });

  if (!res.ok) throw new Error(`Drive upload failed: ${res.status}`);
  const json = await res.json();
  return json.id;
}

export async function downloadFromDrive(
  accessToken: string,
  fileId: string
): Promise<string> {
  const res = await fetch(`${DRIVE_API}/files/${fileId}?alt=media`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error(`Drive download failed: ${res.status}`);
  return res.text();
}

export async function deleteFromDrive(
  accessToken: string,
  fileId: string
): Promise<void> {
  await fetch(`${DRIVE_API}/files/${fileId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${accessToken}` },
  });
}

// ─── Sync helpers ─────────────────────────────────────────────────────────────

export async function getDriveFileByName(
  accessToken: string,
  fileName: string
): Promise<DriveFile | null> {
  const files = await listDriveFiles(accessToken);
  return files.find((f) => f.name === fileName) ?? null;
}
