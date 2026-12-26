import type { Project } from '../lib/types';

/** Uploaded cover, or a generated title-card in the project's own hue. */
export default function Cover({ project: p, className = '' }: { project: Project; className?: string }) {
  if (p.cover) return <img src={p.cover} alt={`${p.title} cover`} className={`w-full object-cover ${className}`} />;
  return (
    <svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" className={`block ${className || 'w-full'}`} style={{ width: className.includes('w-') ? undefined : '100%' }} role="img" aria-label={`${p.title} placeholder cover`}>
      <rect width="400" height="200" fill={`hsl(${p.hue} 28% 20%)`} />
      <circle cx="292" cy="78" r="46" fill={`hsl(${(p.hue + 180) % 360} 55% 62%)`} />
      <path d="M0 150 L90 128 L170 146 L260 118 L400 140 V200 H0Z" fill={`hsl(${p.hue} 30% 12%)`} />
      <rect x="112" y="98" width="10" height="42" rx="4" fill="#0e1014" /><circle cx="117" cy="90" r="8" fill="#0e1014" />
    </svg>
  );
}
