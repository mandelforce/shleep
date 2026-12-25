import { createContext, useContext, useEffect, useReducer, useState, type ReactNode } from 'react';
import type { Engine, WorldState } from '../engine';
import { initialView, reduceView, type ViewAction, type ViewModel } from './viewModel';

interface Ctx {
  engine: Engine;
  view: ViewModel;
  local: (a: ViewAction) => void;
}

const EngineCtx = createContext<Ctx | null>(null);

export function EngineProvider({ engine, children }: { engine: Engine; children: ReactNode }) {
  const [view, dispatchView] = useReducer(reduceView, initialView);
  useEffect(() => {
    const off = engine.subscribe((c) => dispatchView(c));
    engine.dispatch({ type: 'start' });
    return () => { off(); };
  }, [engine]);
  return <EngineCtx.Provider value={{ engine, view, local: dispatchView }}>{children}</EngineCtx.Provider>;
}

export function useEngine() {
  const c = useContext(EngineCtx);
  if (!c) throw new Error('useEngine outside EngineProvider');
  return c;
}

/** Read engine state for display (dev panel, labels). Re-renders on every state change. */
export function useWorldState(): WorldState {
  const { engine } = useEngine();
  const [s, set] = useState(engine.state);
  useEffect(() => engine.onState(set), [engine]);
  return s;
}
