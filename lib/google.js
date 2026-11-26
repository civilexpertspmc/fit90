// Saves to the signed-in person's own Google Drive and Sheets.
// The drive.file permission only reaches files this app created, never the rest of the Drive.
import { merge, sheetTabs } from './data.js';

const SCOPE = 'https://www.googleapis.com/auth/drive.file';
const DRIVE = 'https://www.googleapis.com/drive/v3';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';
const SHEETS = 'https://sheets.googleapis.com/v4/spreadsheets';
const TOKEN_KEY = 'fit90-token';

let token = null;
try { token = JSON.parse(sessionStorage.getItem(TOKEN_KEY)); } catch { /* signed out */ }

export const signedIn = () => Boolean(token && token.expires > Date.now() + 60000);

let library;
export function loadLibrary() {
  library ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.onload = resolve;
    script.onerror = () => { library = null; reject(new Error('Could not reach Google. Check your internet.')); };
    document.head.append(script);
  });
  return library;
}

// Call straight from a tap, otherwise the browser blocks Google's window.
export function signIn(clientId) {
  if (!window.google?.accounts?.oauth2) {
    loadLibrary().catch(() => {});
    return Promise.reject(new Error('Google is still loading. Tap again in a moment.'));
  }
  return new Promise((resolve, reject) => {
    window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: SCOPE,
      callback: (response) => {
        if (response.error || !window.google.accounts.oauth2.hasGrantedAllScopes(response, SCOPE)) {
          return reject(new Error('Drive permission was not given.'));
        }
        token = { value: response.access_token, expires: Date.now() + Number(response.expires_in) * 1000 };
        sessionStorage.setItem(TOKEN_KEY, JSON.stringify(token));
        resolve();
      },
      error_callback: () => reject(new Error('Google sign-in was closed.')),
    }).requestAccessToken();
  });
}

export function signOut() {
  token = null;
  sessionStorage.removeItem(TOKEN_KEY);
}

async function call(url, options = {}) {
  if (!signedIn()) throw new Error('Tap “Sync now” to sign in to Google again.');
  const response = await fetch(url, { ...options, headers: { ...options.headers, Authorization: `Bearer ${token.value}` } });
  if (response.status === 401) {
    signOut();
    throw new Error('Google sign-in expired. Tap “Sync now”.');
  }
  if (!response.ok) {
    const detail = await response.json().then((b) => b.error?.message, () => '');
    throw new Error(`Google refused the request (${response.status}). ${detail ?? ''}`);
  }
  return response;
}

const json = (method, body) => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

// Finds a file this app made earlier, by the tag it was given.
async function find(tag) {
  const q = encodeURIComponent(`appProperties has { key='fit90' and value='${tag}' } and trashed=false`);
  const { files } = await (await call(`${DRIVE}/files?q=${q}&orderBy=createdTime&fields=files(id)`)).json();
  return files[0]?.id ?? null;
}

async function create(name, tag, mimeType, parent) {
  const body = { name, mimeType, appProperties: { fit90: tag }, ...(parent && { parents: [parent] }) };
  return (await (await call(`${DRIVE}/files?fields=id`, json('POST', body))).json()).id;
}

const ensure = async (name, tag, mimeType, parent) => (await find(tag)) ?? create(name, tag, mimeType, parent);

const put = (id, type, body) => call(`${UPLOAD}/${id}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': type }, body });

async function writeSheet(id, tabs) {
  const info = await (await call(`${SHEETS}/${id}?fields=sheets.properties.title`)).json();
  const have = new Set(info.sheets.map((s) => s.properties.title));
  const missing = Object.keys(tabs).filter((title) => !have.has(title));
  if (missing.length) {
    await call(`${SHEETS}/${id}:batchUpdate`, json('POST', { requests: missing.map((title) => ({ addSheet: { properties: { title } } })) }));
  }
  const ranges = Object.keys(tabs).map((title) => `'${title}'`);
  await call(`${SHEETS}/${id}/values:batchClear`, json('POST', { ranges }));
  // RAW stops typed notes from being read as spreadsheet formulas.
  await call(`${SHEETS}/${id}/values:batchUpdate`, json('POST', {
    valueInputOption: 'RAW',
    data: Object.entries(tabs).map(([title, values]) => ({ range: `'${title}'!A1`, values })),
  }));
}

// Two-way sync. `photos` reads and writes the pictures kept on the phone.
// Returns the combined state and a link to the sheet.
export async function sync(local, photos) {
  const { user } = await (await call(`${DRIVE}/about?fields=user(permissionId)`)).json();
  if (local.account && local.account !== user.permissionId) {
    signOut();
    throw new Error('This phone holds data from a different Google account. Remove the phone data first.');
  }

  const folder = await ensure('Fit90', 'folder', 'application/vnd.google-apps.folder');
  const stateId = await find('state');
  const remote = stateId ? await (await call(`${DRIVE}/files/${stateId}?alt=media`)).json() : null;
  const state = { ...merge(local, remote), account: user.permissionId };
  state.photos = state.photos.map((p) => ({ ...p }));

  for (const photo of state.photos) {
    if (photo.deleted) {
      if (photo.driveId && !photo.trashed) {
        await call(`${DRIVE}/files/${photo.driveId}`, json('PATCH', { trashed: true }));
        photo.trashed = true;
      }
      await photos.remove(photo.id);
      continue;
    }
    const blob = await photos.get(photo.id);
    if (!photo.driveId && blob) {
      const id = await ensure(`${photo.date}-${photo.kind}-${photo.id}.jpg`, `photo-${photo.id}`, 'image/jpeg', folder);
      await put(id, 'image/jpeg', blob);
      photo.driveId = id;
    } else if (photo.driveId && !blob) {
      await photos.set(photo.id, await (await call(`${DRIVE}/files/${photo.driveId}?alt=media`)).blob());
    }
  }

  const target = stateId ?? await create('fit90-backup.json', 'state', 'application/json', folder);
  await put(target, 'application/json', JSON.stringify(state));
  const sheet = await ensure('Fit90 data', 'sheet', 'application/vnd.google-apps.spreadsheet', folder);
  await writeSheet(sheet, sheetTabs(state));

  return { state, sheetUrl: `https://docs.google.com/spreadsheets/d/${sheet}/edit` };
}
