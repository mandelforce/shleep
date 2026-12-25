import { useState } from 'react';
import { useEngine, useWorldState } from '../EngineContext';

type Tab = 'state' | 'events' | 'history' | 'director';

/** Developer tools. Only mounted in dev builds or with ?dev in the URL. */
export function DevPanel({ onReset }: { onReset: () => void }) {
  const { engine } = useEngine();
  const s = useWorldState();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>('events');
  if (!open) return <button className="dev-toggle" onClick={() => setOpen(true)}>dev</button>;

  const events = engine.debug.events();
  return (
    <aside className="dev" onClick={(e) => e.stopPropagation()}>
      <header>
        {(['events', 'state', 'history', 'director'] as Tab[]).map((t) => (
          <button key={t} className={t === tab ? 'on' : ''} onClick={() => setTab(t)}>{t}</button>
        ))}
        <button onClick={onReset} title="Delete the save and start over">reset</button>
        <button onClick={() => setOpen(false)}>×</button>
      </header>
      <div className="dev-body">
        {tab === 'state' && (
          <>
            <p>Day {s.progression.day} · {s.progression.phase} · seed {s.seed} · intrusion {s.octopus.intrusionLevel}</p>
            <h4>Flags</h4>
            {Object.entries(s.progression.flags).map(([k, v]) => (
              <label key={k} className="row"><input type="checkbox" checked={v === true} onChange={(e) => engine.debug.setFlag(k, e.target.checked)} /> {k}</label>
            ))}
            <h4>Counters</h4>
            {Object.entries(s.progression.counters).map(([k, v]) => <div key={k} className="row">{k}: {v}</div>)}
            <h4>Sheep</h4>
            {Object.entries(s.characters).map(([id, c]) => (
              <div key={id} className="row">{id}: relationship {c.relationship}, {c.memories.length} memories{c.memories.length ? ` (${c.memories.map((m) => m.about).join(', ')})` : ''}</div>
            ))}
            <h4>Counting</h4>
            <div className="row">{s.counting.counted}/{s.counting.target} · refusing: {s.counting.refusing.join(', ') || 'nobody'} · next: {s.counting.line.slice(0, 4).join(', ')}</div>
            <h4>Player choices</h4>
            {s.player.choices.map((c) => <div key={c.id} className="row">{c.context}: “{c.option}”{c.silent ? ' (silence)' : ''}</div>)}
          </>
        )}
        {tab === 'events' && events.map((e) => (
          <div key={e.event} className={`ev ${e.eligible ? 'ok' : ''} ${e.timesFired ? 'done' : ''}`}>
            <div><b>{e.event}</b> <span className="quiet">{e.type} · p{e.priority}{e.essential ? ' · essential' : ''} · on {e.triggers.join('/')}{e.timesFired ? ` · fired ${e.timesFired}×` : ''}</span></div>
            <div className="quiet">{e.description}</div>
            {!e.eligible && <div className="why">{e.blockedBy.join(' · ')}</div>}
            <button onClick={() => engine.debug.triggerEvent(e.event)}>trigger</button>
          </div>
        ))}
        {tab === 'history' && [...s.history.effectLog].reverse().slice(0, 60).map((l) => (
          <div key={l.id} className="row"><span className="quiet">#{l.id} d{l.at.day} {l.at.phase} · {l.cause.kind}:{l.cause.ref}</span><br />{l.diff.map((d) => `${d.path}: ${JSON.stringify(d.before)} → ${JSON.stringify(d.after)}`).join('; ') || l.effect.type}</div>
        ))}
        {tab === 'director' && [...engine.debug.lastSelections()].reverse().slice(0, 15).map((sel, i) => (
          <div key={i} className="ev">
            <div><b>{sel.trigger}</b> → {sel.picked ?? 'nothing'}</div>
            {sel.candidates.map((c) => <div key={c.event} className={c.eligible ? '' : 'quiet'}>{c.eligible ? '✓' : '✗'} {c.event}{c.eligible ? '' : `: ${c.blockedBy[0]}`}</div>)}
          </div>
        ))}
      </div>
    </aside>
  );
}
