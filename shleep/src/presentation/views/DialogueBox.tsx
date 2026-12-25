import { useEffect } from 'react';
import { useEngine } from '../EngineContext';

const NAMES: Record<string, string> = { narrator: '', app: 'shleep', datenkrake: 'Datenkrake' };

export function DialogueBox() {
  const { engine, view } = useEngine();
  const { line, choices, timeout } = view;

  // Silence is a choice too: when the timer runs out the engine picks the default.
  useEffect(() => {
    if (!timeout) return;
    const t = setTimeout(() => engine.dispatch({ type: 'choiceTimedOut' }), timeout.seconds * 1000);
    return () => clearTimeout(t);
  }, [timeout, engine]);

  if (!view.inConversation || (!line && !choices)) return null;
  const name = line ? (NAMES[line.speaker] ?? engine.content.characters.find((c) => c.id === line.speaker)?.name ?? line.speaker) : '';

  return (
    <div className={`dialogue ${line?.addressPlayer ? 'to-player' : ''}`} onClick={(e) => e.stopPropagation()}>
      {line && (
        <div className="line" key={line.key} onClick={() => !choices && engine.dispatch({ type: 'continueDialogue' })}>
          {name && <div className="speaker">{name}{line.addressPlayer && <span className="eyes"> looks at you</span>}</div>}
          <p className="typed">{line.text}</p>
          {!choices && <div className="more">▼</div>}
        </div>
      )}
      {choices && (
        <div className="choices">
          {choices.map((c) => (
            <button key={c.index} onClick={() => engine.dispatch({ type: 'chooseDialogueOption', index: c.index })}>{c.text}</button>
          ))}
          {timeout && <div className="timer" key={timeout.key} style={{ animationDuration: `${timeout.seconds}s` }} title="Saying nothing is also an answer" />}
        </div>
      )}
    </div>
  );
}
