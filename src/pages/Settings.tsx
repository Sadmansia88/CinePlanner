import { useState } from 'react';
import { useStore } from '../lib/store';
import { useProfile } from '../lib/profile';
import { firebaseEnabled } from '../lib/firebase';
import { COLLECTIONS, emptyWorkspace, type Workspace } from '../lib/types';
import { seedWorkspace } from '../lib/seed';
import { downloadFile } from '../lib/utils';
import ThemeSwitch from '../components/theme';
import { Button, Page } from '../components/ui';

export default function Settings() {
  const { data, health, update, toast } = useStore();
  const [confirm, setConfirm] = useState(false);
  const account = useProfile();
  async function restore(file: File) {
    try {
      const j = JSON.parse(await file.text()) as Workspace;
      if (!COLLECTIONS.every((c) => Array.isArray(j[c]) && j[c].every((x) => typeof x?.id === 'string'))) throw new Error();
      update(() => ({ ...emptyWorkspace(), ...j }));
      toast('Backup restored');
    } catch { toast('That is not a valid CinePlanner backup.', true); }
  }
  const row = (k: string, v: string, on: boolean) => (
    <div className="flex justify-between border-b border-line py-2"><dt>{k}</dt><dd className={on ? 'text-ok-text' : 'text-accent-text'}>{v}</dd></div>
  );
  return (
    <Page title="Settings">
      <div className="max-w-xl space-y-8">
        {account && (
          <section><h2 className="mb-2 text-xl font-semibold">Your profile</h2>
            <p className="mb-3 text-sm">{account.profile.name} · “{account.profile.nickname}” · {account.profile.age} years</p>
            <Button onClick={account.edit}>Edit profile</Button>
          </section>
        )}
        <section><h2 className="mb-3 text-xl font-semibold">Appearance</h2><div className="flex items-center gap-3 text-sm"><ThemeSwitch />Light, dark or follow your system.</div></section>
        <section><h2 className="mb-2 text-xl font-semibold">Connections</h2>
          <dl className="text-sm">
            {row('Scene analysis', health.ai ? 'LLM API connected' : 'Demo engine', health.ai)}
            {row('Image generation', health.images ? 'Connected' : 'Not configured', health.images)}
            {row('Accounts and database', firebaseEnabled ? 'Firebase' : 'This browser only', firebaseEnabled)}
          </dl>
          <p className="mt-2 text-xs text-muted">API keys live only on the server. See README for setup.</p>
        </section>
        {!firebaseEnabled && (
          <section><h2 className="mb-3 text-xl font-semibold">Your data</h2>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => downloadFile('cineplanner-backup.json', JSON.stringify(data), 'application/json')}>Download backup</Button>
              <label className="cursor-pointer rounded-md border border-line px-3 py-1.5 text-sm font-semibold focus-within:outline-2">Restore backup<input type="file" accept="application/json" className="sr-only" onChange={(e) => e.target.files?.[0] && restore(e.target.files[0])} /></label>
              <Button variant="danger" onClick={() => { if (!confirm) return setConfirm(true); update(() => seedWorkspace()); setConfirm(false); toast('Sample data restored'); }}>{confirm ? 'Confirm: replace everything' : 'Reset to sample data'}</Button>
            </div>
          </section>
        )}
      </div>
    </Page>
  );
}
