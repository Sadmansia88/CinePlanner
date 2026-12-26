import { Aperture, CalendarDays, Clapperboard, Film, Wallet } from 'lucide-react';
import Quote from '../components/Quote';

const WHY = [
  [Clapperboard, 'Script to shot list', 'Upload your script and break every scene into shots and storyboards.'],
  [CalendarDays, 'Plan the shoot', 'Shoot days, crew, equipment and a ready call sheet.'],
  [Wallet, 'Control the money', 'See what you spent and what is left, in taka.'],
  [Film, 'Keep it together', 'Team, behind-the-scenes, videos and progress in one place.'],
] as const;

export default function Landing({ onTry, onSignIn }: { onTry(): void; onSignIn(): void }) {
  const cta = (
    <div className="flex flex-wrap gap-3">
      <button onClick={onTry} className="rounded-md bg-accent px-5 py-3 font-semibold text-on-accent">Try without account</button>
      <button onClick={onSignIn} className="rounded-md border border-line px-5 py-3 font-semibold hover:bg-raised">Sign in / Sign up</button>
    </div>
  );
  return (
    <div className="dark cinema min-h-screen bg-bg text-fg">
      <header className="mx-auto flex max-w-6xl items-center gap-2 p-5">
        <Aperture className="text-accent" /><span className="font-display text-lg font-bold tracking-[0.08em]">CINEPLANNER</span>
        <button onClick={onSignIn} className="ml-auto text-sm font-semibold underline">Sign in</button>
      </header>
      <main className="mx-auto max-w-6xl space-y-16 px-5 pb-16">
        <section className="grid items-center gap-10 pt-6 lg:grid-cols-2">
          <div className="space-y-6">
            <h1 className="text-4xl font-semibold leading-tight sm:text-6xl">Make your film.<br /><span className="text-accent">Not a mess of notes.</span></h1>
            <p className="max-w-md text-lg text-muted">Free film planning for students and small crews: script, shots, schedule and budget. বাংলাতেও কাজ করে।</p>
            {cta}
            <p className="text-sm text-muted">Trying needs no sign-up. Your trial stays in this browser.</p>
          </div>
          <div aria-hidden="true" className="lift -rotate-2 overflow-hidden rounded-xl border border-line bg-card shadow-2xl">
            <div className="slate-stripes h-10" />
            <div className="slate-stripes h-6 -scale-x-100" />
            <div className="grid grid-cols-3 gap-px bg-line font-display">
              {[['PROD.', 'YOUR FILM'], ['SCENE', '1'], ['TAKE', '1']].map(([k, v]) => <div key={k} className="bg-card p-4"><p className="text-xs text-muted">{k}</p><p className="text-2xl font-bold">{v}</p></div>)}
            </div>
            <div className="border-t border-line p-5"><Quote /></div>
          </div>
        </section>
        <section>
          <h2 className="mb-5 text-2xl font-semibold">Why sign up?</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {WHY.map(([Icon, title, text]) => <li key={title} className="panel lift p-5"><Icon className="mb-3 text-accent" /><h3 className="font-semibold">{title}</h3><p className="mt-1 text-sm text-muted">{text}</p></li>)}
          </ul>
          <p className="mt-4 text-muted">With a free account your projects are saved online, open on any device, and your team can work with you.</p>
        </section>
        <section>
          <h2 className="mb-5 text-2xl font-semibold">Three steps to your shoot</h2>
          <ol className="grid gap-4 sm:grid-cols-3">
            {['Write or upload your scenes', 'Get a shot list and storyboard', 'Schedule the shoot and track progress'].map((s, i) => <li key={s} className="border-t-4 border-accent pt-3"><span className="font-display text-3xl text-muted">0{i + 1}</span><p className="font-semibold">{s}</p></li>)}
          </ol>
        </section>
        {cta}
      </main>
    </div>
  );
}
