import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, registerEmail, resetPassword, signInEmail, signInGoogle } from './lib/firebase';
import { firestoreRepo } from './lib/repo';
import { StoreProvider } from './lib/store';
import Layout from './components/Layout';
import { Button } from './components/ui';
import Quote from './components/Quote';
import { ProfileGate } from './lib/profile';
import Dashboard from './pages/Dashboard';
import { Projects, ProjectWorkspace } from './pages/Projects';
import Generator from './pages/Generator';
import Scenes from './pages/Scenes';
import ShotList from './pages/ShotList';
import Storyboards from './pages/Storyboards';
import Schedule from './pages/Schedule';
import Equipment from './pages/Equipment';
import Budget from './pages/Budget';
import Team from './pages/Team';
import Reports from './pages/Reports';
import Settings from './pages/Settings';

function SignIn() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [register, setRegister] = useState(false);
  const [msg, setMsg] = useState('');
  const run = (p: Promise<unknown>, ok = '') => p.then(() => setMsg(ok)).catch((e) => setMsg(e.message));
  const submit = (e: FormEvent) => { e.preventDefault(); run(register ? registerEmail(email, password) : signInEmail(email, password), register ? 'Check your email to verify your address.' : ''); };
  return (
    <main className="grid min-h-screen place-items-center p-6">
      <div className="w-full max-w-sm">
        <h1 className="text-3xl font-bold tracking-[0.08em]">CINEPLANNER</h1>
        <p className="mb-4 text-muted">From Imagination to Cinematic Reality.</p>
        <Quote className="mb-6" />
        <form onSubmit={submit} className="space-y-3">
          <label className="label block">Email<input type="email" required autoComplete="email" className="field mt-1" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <label className="label block">Password<input type="password" required minLength={8} autoComplete={register ? 'new-password' : 'current-password'} className="field mt-1" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
          <Button variant="primary" type="submit" className="w-full">{register ? 'Create account' : 'Sign in'}</Button>
        </form>
        <Button className="mt-2 w-full" onClick={() => run(signInGoogle())}>Continue with Google</Button>
        <div className="mt-3 flex justify-between text-sm">
          <button className="underline" onClick={() => setRegister(!register)}>{register ? 'I have an account' : 'Create account'}</button>
          <button className="underline" type="button" onClick={() => (email ? run(resetPassword(email), `If an account exists for ${email}, a password reset link is on its way. Check your Inbox and Spam folder.`) : setMsg('Type your email above first, then press Forgot password.'))}>Forgot password</button>
        </div>
        <p role="status" className="mt-3 text-sm text-warn-text">{msg}</p>
      </div>
    </main>
  );
}

const routes = (
  <HashRouter>
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/projects/:id" element={<ProjectWorkspace />} />
        <Route path="/generator" element={<Generator />} />
        <Route path="/scenes" element={<Scenes />} />
        <Route path="/shots" element={<ShotList />} />
        <Route path="/storyboards" element={<Storyboards />} />
        <Route path="/schedule" element={<Schedule />} />
        <Route path="/equipment" element={<Equipment />} />
        <Route path="/budget" element={<Budget />} />
        <Route path="/team" element={<Team />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Layout>
  </HashRouter>
);

function CloudApp() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  useEffect(() => onAuthStateChanged(auth!, setUser), []);
  const repo = useMemo(() => (user ? firestoreRepo(user) : null), [user]);
  if (user === undefined) return <p className="p-10 text-muted" role="status">Checking your session…</p>;
  if (!user) return <SignIn />;
  return (
    <ProfileGate key={user.uid} user={user}>
      {(profile) => <StoreProvider repo={repo!} userName={profile.nickname} userEmail={user.email ?? ''}>{routes}</StoreProvider>}
    </ProfileGate>
  );
}

export default function App() {
  return auth ? <CloudApp /> : <StoreProvider>{routes}</StoreProvider>;
}
