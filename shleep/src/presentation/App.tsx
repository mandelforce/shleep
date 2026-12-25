import { useEffect, useState } from 'react';
import { useEngine } from './EngineContext';
import { CountingScene } from './views/CountingScene';
import { DialogueBox } from './views/DialogueBox';
import { DayView, DreamView } from './views/DayView';
import { DevPanel } from './views/DevPanel';

export function App({ dev, onReset }: { dev: boolean; onReset: () => void }) {
  const { view } = useEngine();
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!view.toast) return;
    setToast(view.toast.text);
    const t = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(t);
  }, [view.toast]);

  const night = view.phase === 'COUNT' || view.phase === 'SLEEP';
  return (
    <div className={`app skin-${view.skin} ${view.glitch ? 'glitch' : ''}`}>
      {view.skin === 'sleep_app' && (
        <header className="sleep-bar">
          <span>shleep</span>
          <span className="quiet">sleep aid · night mode</span>
        </header>
      )}
      {view.skin !== 'sleep_app' && (
        <header className="game-bar">
          <span>shleep</span>
          <span className="quiet">Day {view.day} · {view.phase.toLowerCase()}</span>
        </header>
      )}
      <main>
        {night && <CountingScene />}
        {view.phase === 'DREAM' && <DreamView />}
        {(view.phase === 'WAKE' || view.phase === 'EXPLORE' || view.phase === 'INTERACT' || view.phase === 'ACTIVITIES') && <DayView />}
        <DialogueBox />
        {toast && <div className="toast">{toast}</div>}
        {view.rejected && view.phase !== 'COUNT' && <div className="toast warn">{view.rejected}</div>}
      </main>
      {dev && <DevPanel onReset={onReset} />}
    </div>
  );
}
