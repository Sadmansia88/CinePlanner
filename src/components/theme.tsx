import { useEffect, useState } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';

type Pref = 'light' | 'dark' | 'system';

export default function ThemeSwitch() {
  const [pref, setPref] = useState<Pref>(() => { try { return (localStorage.getItem('cp-theme') as Pref) || 'system'; } catch { return 'system'; } });
  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const apply = () => document.documentElement.classList.toggle('dark', pref === 'dark' || (pref === 'system' && mq.matches));
    apply();
    try { localStorage.setItem('cp-theme', pref); } catch { /* private mode */ }
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [pref]);
  return (
    <div role="radiogroup" aria-label="Theme" className="flex rounded-md border border-line p-0.5">
      {([['light', Sun], ['dark', Moon], ['system', Monitor]] as const).map(([p, Icon]) => (
        <button key={p} role="radio" aria-checked={pref === p} aria-label={`${p} theme`} title={`${p} theme`} onClick={() => setPref(p)}
          className={`rounded p-1.5 ${pref === p ? 'bg-accent text-on-accent' : 'text-muted hover:text-fg'}`}>
          <Icon size={15} />
        </button>
      ))}
    </div>
  );
}
