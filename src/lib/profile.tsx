import { createContext, useContext, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, logout } from './firebase';
import { Button } from '../components/ui';

export interface Profile { name: string; nickname: string; age: number }
/** Present only when signed in with an account. */
export const ProfileContext = createContext<{ profile: Profile; edit(): void } | null>(null);
export const useProfile = () => useContext(ProfileContext);

export function ProfileForm({ initial, onSave, onCancel }: { initial: Partial<Profile>; onSave(p: Profile): Promise<void>; onCancel?: () => void }) {
  const [name, setName] = useState(initial.name ?? '');
  const [nickname, setNickname] = useState(initial.nickname ?? '');
  const [age, setAge] = useState(initial.age ? String(initial.age) : '');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const n = Number(age);
    if (!name.trim() || !nickname.trim()) return setMsg('Please fill in your name and nickname.');
    if (!Number.isInteger(n) || n < 5 || n > 120) return setMsg('Please enter a valid age.');
    setBusy(true);
    onSave({ name: name.trim(), nickname: nickname.trim(), age: n }).catch((er) => { setMsg(`Not saved: ${er.message}`); setBusy(false); });
  };
  return (
    <main className="grid min-h-screen place-items-center p-6">
      <form onSubmit={submit} className="w-full max-w-sm space-y-3">
        <h1 className="text-3xl font-semibold">Tell us about you</h1>
        <p className="text-muted">We greet you by your nickname, and it appears next to your comments.</p>
        <label className="label block">Full name<input className="field mt-1" maxLength={80} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label className="label block">Nickname<input className="field mt-1" maxLength={30} autoComplete="nickname" value={nickname} onChange={(e) => setNickname(e.target.value)} /></label>
        <label className="label block">Age<input className="field mt-1" type="number" inputMode="numeric" value={age} onChange={(e) => setAge(e.target.value)} /></label>
        <Button variant="primary" type="submit" className="w-full" disabled={busy}>Save and continue</Button>
        {onCancel && <Button className="w-full" onClick={onCancel}>Cancel</Button>}
        <p role="alert" className="text-sm text-warn-text">{msg}</p>
      </form>
    </main>
  );
}

/** Loads the signed-in person's profile and asks for it the first time. */
export function ProfileGate({ user, children }: { user: User; children: (p: Profile) => ReactNode }) {
  const ref = doc(db!, 'users', user.uid, 'profile', 'main');
  const [profile, setProfile] = useState<Profile | null | undefined>(undefined);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    getDoc(ref).then((s) => setProfile((s.data() as Profile | undefined) ?? null)).catch((e) => setError(e.message));
  }, [user.uid]);
  if (error) return <div className="space-y-3 p-10"><p role="alert" className="text-warn-text">Could not load your profile: {error}</p><Button onClick={() => location.reload()}>Try again</Button> <Button onClick={() => logout()}>Sign out</Button></div>;
  if (profile === undefined) return <p className="p-10 text-muted" role="status">Loading your profile…</p>;
  const save = async (p: Profile) => { await setDoc(ref, p); setProfile(p); setEditing(false); };
  if (!profile) return <ProfileForm initial={{ name: user.displayName ?? '' }} onSave={save} />;
  return (
    <ProfileContext.Provider value={{ profile, edit: () => setEditing(true) }}>
      {editing ? <ProfileForm initial={profile} onSave={save} onCancel={() => setEditing(false)} /> : children(profile)}
    </ProfileContext.Provider>
  );
}
