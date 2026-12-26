import type { Shot } from '../lib/types';

export const ratioCss = (r: string) => (r === '2.39:1' ? '2.39' : r === '1.85:1' ? '1.85' : r === '4:3' ? '1.333' : r === '9:16' ? '0.5625' : '1.778');

/**
 * Storyboard frame. Shows a generated/uploaded image when there is one; otherwise draws a
 * blocking diagram from the shot's size, angle and lighting (no image AI involved).
 */
export default function Frame({ shot, className = '', night }: { shot: Shot; className?: string; night?: boolean }) {
  if (shot.image)
    return <img src={shot.image} alt={shot.description} className={`w-full object-cover ${className}`} style={{ aspectRatio: ratioCss(shot.aspectRatio) }} />;

  const ratio = Number(ratioCss(shot.aspectRatio));
  const W = 320, H = Math.round(W / ratio);
  const sketch = shot.style === 'sketch';
  const dark = night ?? /moon|night|low-key/i.test(shot.lighting);
  const c = sketch
    ? { sky: '#e9e6de', ground: '#cfcbc1', fig: '#3b3b3b', line: '#222', light: '#f8f6f0', far: '#b9b5ab' }
    : dark
      ? { sky: '#1f2a3a', ground: '#2b2a2e', fig: '#0d1016', line: '#647a91', light: '#d99b45', far: '#2c3a4f' }
      : { sky: '#d9b98c', ground: '#8a7560', fig: '#2a2420', line: '#c96f43', light: '#f5e2b8', far: '#a98e73' };

  // Figure scale relative to frame height, and where the head sits.
  const scale: Record<string, number> = { EWS: 0.2, WS: 0.45, FS: 0.82, MWS: 1.1, MS: 1.5, MCU: 2.2, CU: 3.4, ECU: 7, OTS: 1.7, POV: 0.35, INSERT: 0 };
  const s = scale[shot.size] * H;
  const horizon = H * (shot.angle === 'Low angle' || shot.angle === 'Ground level' ? 0.82 : shot.angle === 'High angle' ? 0.28 : shot.angle === 'Overhead' ? 0 : 0.6);
  const x = shot.size === 'ECU' ? W * 0.5 : shot.size === 'OTS' ? W * 0.64 : W * 0.38;
  const top = shot.size === 'EWS' || shot.size === 'POV' ? H * 0.55 : shot.size === 'WS' ? H * 0.42 : shot.size === 'ECU' ? -H * 0.05 * 7 + H * 0.0 : H * 0.14;
  const head = s * 0.11;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={`block w-full ${className}`} style={{ aspectRatio: ratioCss(shot.aspectRatio) }} role="img" aria-label={`${shot.size} previs frame: ${shot.description}`}>
      <rect width={W} height={H} fill={c.sky} />
      <g transform={shot.angle === 'Dutch' ? `rotate(-9 ${W / 2} ${H / 2}) translate(${-W * 0.1} 0) scale(1.2 1.1)` : undefined}>
        {[0, 38, 70, 196, 238, 284].map((bx, i) => (
          <rect key={bx} x={bx} y={horizon - H * [0.18, 0.3, 0.12, 0.24, 0.36, 0.16][i]} width={34} height={H * 0.4} fill={c.far} />
        ))}
        <rect y={horizon} width={W} height={H * 1.2} fill={c.ground} />
        <circle cx={W * 0.82} cy={H * 0.18} r={H * 0.07} fill={c.light} />
        {shot.size === 'INSERT' ? (
          <g>
            <rect x={W * 0.34} y={H * 0.22} width={W * 0.32} height={H * 0.56} rx={8} fill={c.fig} />
            <rect x={W * 0.37} y={H * 0.28} width={W * 0.26} height={H * 0.36} fill={c.light} opacity={0.6} />
          </g>
        ) : shot.size === 'ECU' ? (
          <g>
            <rect width={W} height={H} fill={c.fig} />
            {[0.3, 0.7].map((e) => (
              <g key={e}>
                <ellipse cx={W * e} cy={H * 0.5} rx={W * 0.13} ry={H * 0.17} fill={c.light} />
                <circle cx={W * e} cy={H * 0.5} r={H * 0.12} fill={c.line} />
                <circle cx={W * e} cy={H * 0.5} r={H * 0.055} fill={c.fig} />
              </g>
            ))}
          </g>
        ) : (
          <g fill={c.fig} stroke={c.line} strokeWidth={1.2}>
            <circle cx={x} cy={top + head} r={head} />
            <path d={`M ${x - s * 0.17} ${top + s} L ${x - s * 0.14} ${top + head * 2.5} Q ${x} ${top + head * 1.7} ${x + s * 0.14} ${top + head * 2.5} L ${x + s * 0.17} ${top + s} Z`} />
          </g>
        )}
        {shot.size === 'OTS' && (
          <g fill={c.fig}>
            <circle cx={W * 0.12} cy={H * 0.52} r={H * 0.24} />
            <path d={`M ${-W * 0.1} ${H * 1.2} Q ${W * 0.12} ${H * 0.55} ${W * 0.38} ${H * 1.2} Z`} />
          </g>
        )}
      </g>
      {shot.movement !== 'Static' && (
        <g stroke={sketch ? '#c96f43' : '#f5f1e8'} strokeWidth={2} fill="none" opacity={0.9}>
          {shot.movement === 'Push in' || shot.movement === 'Pull out' ? (
            <rect x={W * 0.12} y={H * 0.12} width={W * 0.76} height={H * 0.76} strokeDasharray="7 6" />
          ) : (
            <path d={`M ${W * 0.62} ${H * 0.88} h ${W * 0.26} m -9 -6 l 9 6 l -9 6`} />
          )}
        </g>
      )}
    </svg>
  );
}
