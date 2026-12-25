import { useEffect } from 'react';
import { useEngine } from '../EngineContext';
import { Sheep } from '../components/Sheep';

const STARS = Array.from({ length: 70 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
  return { x: r(1) * 800, y: r(2) * 230, s: 0.6 + r(3) * 1.4, d: r(4) * 4 };
});

const FENCE_X = 470;
const slotX = (i: number) => FENCE_X - 90 - i * 78;
const GROUND = 352;

export function CountingScene() {
  const { engine, view, local } = useEngine();
  const c = view.counting;

  // grabbed sheep disappear after the tentacle animation; effects clear themselves
  useEffect(() => {
    const grabbed = c.line.filter((s) => s.state === 'grabbed');
    const t = grabbed.map((s) => setTimeout(() => local({ type: '_finishGrab', sheep: s.id }), 1600));
    return () => t.forEach(clearTimeout);
  }, [c.line, local]);
  useEffect(() => {
    const t = view.effects.map((e) => setTimeout(() => local({ type: '_clearEffect', key: e.key }), e.name === 'tentacle_peek' ? 3200 : 1800));
    return () => t.forEach(clearTimeout);
  }, [view.effects, local]);

  const grabbing = view.effects.some((e) => e.name === 'tentacle_grab');
  const peeking = view.effects.some((e) => e.name === 'tentacle_peek');
  const canTap = c.active && !view.inConversation;
  const visible = c.line.slice(0, 6);

  return (
    <div className={`scene ${canTap ? 'tappable' : ''}`} onClick={() => canTap && engine.dispatch({ type: 'countSheep' })} role="button" aria-label="Count the next sheep">
      <svg viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0d1638" />
            <stop offset="0.7" stopColor="#24396e" />
            <stop offset="1" stopColor="#3b5a8c" />
          </linearGradient>
          <radialGradient id="moonGlow">
            <stop offset="0" stopColor="#fff6d8" stopOpacity="0.55" />
            <stop offset="1" stopColor="#fff6d8" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="hill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3f8a5a" />
            <stop offset="1" stopColor="#1d4a35" />
          </linearGradient>
        </defs>
        <rect width="800" height="450" fill="url(#sky)" />
        {STARS.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.s} fill="#fff" className="star" style={{ animationDelay: `${s.d}s` }} />
        ))}
        <circle cx="660" cy="90" r="90" fill="url(#moonGlow)" />
        <circle cx="660" cy="90" r="40" fill="#fbf1cf" />
        <path d="M0 300 Q 200 250 400 285 T 800 270 V450 H0Z" fill="#2c5f4a" />
        {(grabbing || peeking) && (
          <path
            className={grabbing ? 'tentacle grab' : 'tentacle peek'}
            d="M290 345 C 250 260, 330 200, 380 232 C 412 252, 402 292, 384 300"
            fill="none" stroke="#7d3d7a" strokeWidth="22" strokeLinecap="round"
          />
        )}
        <path d={`M0 ${GROUND - 20} Q 300 ${GROUND - 50} 520 ${GROUND - 25} T 800 ${GROUND - 30} V450 H0Z`} fill="url(#hill)" />
        <g transform={`translate(${FENCE_X},${GROUND - 8})`}>
          {[-30, 0, 30].map((x) => <rect key={x} x={x - 4} y={-64} width="8" height="66" rx="2" fill="#b98a57" />)}
          <rect x="-40" y="-54" width="80" height="8" rx="2" fill="#c99a66" />
          <rect x="-40" y="-30" width="80" height="8" rx="2" fill="#c99a66" />
        </g>
        {visible.map((s, i) => (
          <g key={s.id} transform={`translate(${slotX(i)},${GROUND})`} className={`sheep-slot ${s.state}`}>
            <Sheep asset={s.asset} refusing={s.state === 'refusing'} sign={c.strike ? 'STRIKE' : i === 0 ? 'NO!' : undefined} showLabel={s.asset !== 'sheep_flock'} />
          </g>
        ))}
        {c.jumping && (
          <g key={c.jumping.key} className="jumper" style={{ ['--x0' as string]: `${slotX(0)}px`, ['--x1' as string]: `${FENCE_X + 140}px`, ['--y' as string]: `${GROUND}px` }}>
            <Sheep asset={c.jumping.asset} />
          </g>
        )}
      </svg>
      <div className="counter" aria-live="polite">
        <span className="n">{c.counted}</span>
        <span className="of"> / {c.target}</span>
      </div>
      {canTap && <div className="hint">{c.strike ? 'The sheep are on strike.' : 'Tap to count'}</div>}
    </div>
  );
}
