/** Resumable upload of a video to the user's own Google Drive (scope drive.file: only files this app creates). */
export const MAX_VIDEO_BYTES = 5 * 1024 ** 3;
const CHUNK = 8 * 1024 * 1024; // must be a multiple of 256 KiB
export const driveClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;

export interface Uploaded { id: string; name: string; url: string; size: number }
export interface Job { file: File; sent: number; running: boolean; error?: string; done?: Uploaded; session?: string; abort?: AbortController }

// Jobs live outside React so that changing page does not lose an upload.
const jobs = new Map<string, Job>();
const listeners = new Set<() => void>();
export const getJob = (key: string) => jobs.get(key);
export const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
function set(key: string, patch: Partial<Job> | null) {
  if (patch === null) jobs.delete(key);
  else jobs.set(key, { ...jobs.get(key)!, ...patch });
  listeners.forEach((fn) => fn());
}
export const clearJob = (key: string) => { jobs.get(key)?.abort?.abort(); set(key, null); };

window.addEventListener('beforeunload', (e) => { if ([...jobs.values()].some((j) => j.running)) e.preventDefault(); });

let gis: Promise<void> | undefined;
export function loadGoogle() {
  return (gis ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.onload = () => resolve();
    s.onerror = () => { gis = undefined; s.remove(); reject(new Error('Could not load Google sign-in. Check your internet connection.')); };
    document.head.appendChild(s);
  }));
}

let token: { value: string; expires: number } | undefined;
async function getToken(): Promise<string> {
  if (token && token.expires > Date.now()) return token.value;
  await loadGoogle();
  return new Promise((resolve, reject) => {
    (window as any).google.accounts.oauth2.initTokenClient({
      client_id: driveClientId,
      scope: 'https://www.googleapis.com/auth/drive.file',
      callback: (r: any) => {
        if (!r.access_token) return reject(new Error('Google Drive permission was not given.'));
        token = { value: r.access_token, expires: Date.now() + (Number(r.expires_in) - 60) * 1000 };
        resolve(token.value);
      },
      error_callback: () => reject(new Error('The Google window was closed or blocked. Press Resume to try again.')),
    }).requestAccessToken();
  });
}

async function problem(res: Response) {
  if (res.status === 401) token = undefined;
  const body = await res.json().catch(() => null);
  return new Error(res.status === 401 ? 'Google permission expired. Press Resume.' : body?.error?.message || `Google Drive error ${res.status}`);
}

export function startUpload(key: string, file: File) {
  jobs.set(key, { file, sent: 0, running: false });
  return run(key);
}

export async function run(key: string) {
  const job = jobs.get(key);
  if (!job || job.running) return;
  const abort = new AbortController();
  set(key, { running: true, error: undefined, abort });
  const { file } = job;
  const type = file.type || 'video/mp4';
  try {
    const auth = { Authorization: `Bearer ${await getToken()}` };
    let session = job.session;
    let offset = 0;
    let res: Response | undefined;
    if (session) {
      // Ask Drive how much it already has.
      res = await fetch(session, { method: 'PUT', headers: { ...auth, 'Content-Range': `bytes */${file.size}` }, signal: abort.signal });
      if (res.status === 404) session = undefined;
    }
    if (!session) {
      const start = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,webViewLink', {
        method: 'POST', signal: abort.signal,
        headers: { ...auth, 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': type, 'X-Upload-Content-Length': String(file.size) },
        body: JSON.stringify({ name: file.name, mimeType: type }),
      });
      if (!start.ok) throw await problem(start);
      session = start.headers.get('Location') ?? undefined;
      if (!session) throw new Error('Google Drive did not start the upload.');
      set(key, { session, sent: 0 });
      res = undefined;
    }
    for (;;) {
      if (res) {
        if (res.ok) break;
        if (res.status !== 308) throw await problem(res);
        const range = res.headers.get('Range');
        offset = range ? Number(range.split('-')[1]) + 1 : 0;
        set(key, { sent: offset });
      }
      const end = Math.min(offset + CHUNK, file.size);
      res = await fetch(session, {
        method: 'PUT', signal: abort.signal, body: file.slice(offset, end),
        headers: { Authorization: `Bearer ${await getToken()}`, 'Content-Range': `bytes ${offset}-${end - 1}/${file.size}` },
      });
    }
    const info = await res!.json();
    set(key, { running: false, sent: file.size, done: { id: info.id, name: info.name, url: info.webViewLink, size: file.size } });
  } catch (e) {
    if (abort.signal.aborted) return;
    const message = e instanceof TypeError ? 'The connection dropped. Press Resume to continue.' : (e as Error).message;
    set(key, { running: false, error: message });
  }
}

/** Give each address view access to one uploaded video. Returns the addresses Drive refused. */
export async function shareVideo(fileId: string, emails: string[]) {
  const failed: string[] = [];
  for (const emailAddress of emails) {
    try {
      const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}/permissions?sendNotificationEmail=false`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${await getToken()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'user', role: 'reader', emailAddress }),
      });
      if (!res.ok) { await problem(res); failed.push(emailAddress); }
    } catch { failed.push(emailAddress); }
  }
  return failed;
}
