import type { Phase, PresentationCommand, Speaker } from '../engine';

// Turns the engine's command stream into what the screen shows. No story decisions here:
// this only remembers the latest thing the engine said to display.

export interface SheepView {
  id: string;
  asset: string;
  state: 'waiting' | 'refusing' | 'grabbed';
}

export interface ViewModel {
  skin: string;
  phase: Phase;
  day: number;
  counting: { active: boolean; counted: number; target: number; line: SheepView[]; jumping: { id: string; asset: string; key: number } | null; strike: boolean };
  line: { speaker: Speaker; text: string; addressPlayer: boolean; key: number } | null;
  choices: { index: number; text: string }[] | null;
  timeout: { seconds: number; key: number } | null;
  inConversation: boolean;
  effects: { name: string; key: number }[];
  glitch: number;
  toast: { text: string; key: number } | null;
  dream: { text: string; correlationId: string } | null;
  rejected: string | null;
}

export const initialView: ViewModel = {
  skin: 'sleep_app', phase: 'COUNT', day: 0,
  counting: { active: false, counted: 0, target: 0, line: [], jumping: null, strike: false },
  line: null, choices: null, timeout: null, inConversation: false, effects: [], glitch: 0, toast: null, dream: null, rejected: null,
};

let k = 0;
const key = () => ++k;

export type ViewAction = PresentationCommand | { type: '_finishGrab'; sheep: string } | { type: '_clearEffect'; key: number };

export function reduceView(v: ViewModel, c: ViewAction): ViewModel {
  switch (c.type) {
    case 'setSkin': return { ...v, skin: c.skin };
    case 'setPhase': return { ...v, phase: c.phase, day: c.day, dream: c.phase === 'DREAM' ? v.dream : null, counting: c.phase === 'COUNT' ? v.counting : { ...v.counting, active: false } };
    case 'startCountingSequence':
      return { ...v, counting: { active: true, counted: c.counted, target: c.target, line: c.line.map((s) => ({ ...s, state: 'waiting' })), jumping: null, strike: false } };
    case 'sheepJumped': {
      const [front, ...rest] = v.counting.line;
      return { ...v, rejected: null, counting: { ...v.counting, counted: c.counted, target: c.target, line: rest, jumping: front ? { id: front.id, asset: front.asset, key: key() } : null } };
    }
    case 'sheepRefused':
      return { ...v, counting: { ...v.counting, strike: c.strike, line: v.counting.line.map((s, i) => (i === 0 || c.strike ? { ...s, state: s.state === 'grabbed' ? s.state : 'refusing' } : s)) } };
    case 'sheepRemoved':
      return { ...v, counting: { ...v.counting, line: v.counting.line.map((s) => (s.id === c.sheep ? { ...s, state: 'grabbed' } : s)) } };
    case '_finishGrab':
      return { ...v, counting: { ...v.counting, line: v.counting.line.filter((s) => s.id !== c.sheep) } };
    case 'startConversation': return { ...v, inConversation: true, choices: null, line: null };
    case 'showDialogueLine': return { ...v, line: { speaker: c.speaker, text: c.text, addressPlayer: c.addressPlayer, key: key() }, choices: null, timeout: null };
    case 'showChoices': return { ...v, choices: c.choices, timeout: c.timeoutSeconds ? { seconds: c.timeoutSeconds, key: key() } : null };
    case 'endConversation': {
      // after a conversation, sheep that no longer refuse go back to waiting
      return { ...v, inConversation: false, line: null, choices: null, timeout: null, counting: { ...v.counting, line: v.counting.line.map((s) => (s.state === 'refusing' ? { ...s, state: 'waiting' } : s)) } };
    }
    case 'playEffect': return { ...v, effects: [...v.effects, { name: c.effect, key: key() }] };
    case '_clearEffect': return { ...v, effects: v.effects.filter((e) => e.key !== c.key) };
    case 'glitchUi': return { ...v, glitch: c.intensity };
    case 'toast': return { ...v, toast: { text: c.text, key: key() } };
    case 'enterDream': return { ...v, dream: { text: c.text, correlationId: c.correlationId } };
    case 'countingComplete': return { ...v, counting: { ...v.counting, active: false } };
    case 'actionRejected': return { ...v, rejected: c.reason };
    default: return v;
  }
}
