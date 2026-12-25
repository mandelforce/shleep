import { useEngine, useWorldState } from '../EngineContext';

/** Stage 1 stand-in for the village: talk to the sheep, or go to sleep. */
export function DayView() {
  const { engine, view } = useEngine();
  const s = useWorldState();
  if (view.inConversation) return <div className="day" />;
  return (
    <div className="day">
      <h2>Day {view.day}</h2>
      <p className="quiet">The village itself arrives in stage 2. For now the sheep are here to talk.</p>
      <div className="talk">
        {engine.content.characters.filter((c) => s.characters[c.id]?.location !== null).map((c) => (
          <button key={c.id} onClick={() => engine.dispatch({ type: 'talkTo', character: c.id })}>Talk to the {c.name}</button>
        ))}
      </div>
      <button className="sleep" onClick={() => engine.dispatch({ type: 'goToSleep' })}>Go to sleep and count sheep</button>
    </div>
  );
}

export function DreamView() {
  const { engine, view } = useEngine();
  if (!view.dream) return null;
  return (
    <div className="dream" onClick={() => engine.dispatch({ type: 'dreamComplete', correlationId: view.dream!.correlationId })}>
      <p>{view.dream.text}</p>
      <button>Wake up</button>
    </div>
  );
}
