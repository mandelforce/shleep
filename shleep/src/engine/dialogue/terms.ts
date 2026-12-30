// The conditions and consequences of a script, in the parts a form can show: `{get("flags.promised") and not wooly_met: …}` and
// `~ set_flag("promised", true)`. Whatever is written in another way stays plain ink (null).
import type { Scalar } from '../types';

export interface Term {
  /** `flags.x`, `counters.x`, `characters.id.relationship`, or the name of a VAR */
  path: string;
  op: 'on' | 'off' | '>=' | '<' | '==';
  value?: number;
}
export interface Terms {
  mode: 'and' | 'or';
  terms: Term[];
}

const READ = String.raw`(?:get\(\s*"([\w.]+)"\s*\)|([A-Za-z_]\w*))`;
const BARE = new RegExp(`^(not\\s+|!\\s*)?${READ}$`);
const COMPARED = new RegExp(`^${READ}\\s*(>=|<|==)\\s*(-?\\d+(?:\\.\\d+)?|true|false)$`);

function readTerm(s: string): Term | null {
  const bare = s.match(BARE);
  if (bare) return { path: bare[2] ?? bare[3], op: bare[1] ? 'off' : 'on' };
  const m = s.match(COMPARED);
  if (!m) return null;
  const path = m[1] ?? m[2];
  if (m[4] === 'true' || m[4] === 'false') return m[3] === '==' ? { path, op: m[4] === 'true' ? 'on' : 'off' } : null;
  return { path, op: m[3] as Term['op'], value: Number(m[4]) };
}

export function readTerms(cond: string): Terms | null {
  if (!cond.trim()) return { mode: 'and', terms: [] };
  const and = cond.split(/\s+and\s+|\s*&&\s*/);
  const or = cond.split(/\s+or\s+|\s*\|\|\s*/);
  if (and.length > 1 && or.length > 1) return null;
  const terms = (or.length > 1 ? or : and).map((s) => readTerm(s.trim()));
  return terms.every((t) => t !== null) ? { mode: or.length > 1 ? 'or' : 'and', terms } : null;
}

export function writeTerms({ mode, terms }: Terms): string {
  return terms
    .map(({ path, op, value }) => {
      const read = path.includes('.') ? `get("${path}")` : path;
      return op === 'on' ? read : op === 'off' ? `not ${read}` : `${read} ${op} ${value ?? 1}`;
    })
    .join(` ${mode} `);
}

/** The opposite, for the line that is said otherwise. */
export function negate(cond: string): string {
  const t = readTerms(cond);
  if (t?.terms.length !== 1) return `not (${cond})`;
  const [one] = t.terms;
  const other = ({ on: 'off', off: 'on', '>=': '<', '<': '>=' } as const)[one.op as 'on'];
  return other ? writeTerms({ mode: 'and', terms: [{ ...one, op: other }] }) : `not (${cond})`;
}

/** Values with which the condition holds. {} if it is not one of ours. */
export function satisfy(cond: string): Record<string, Scalar> {
  const t = readTerms(cond);
  if (!t) return {};
  const number = (p: string) => p.startsWith('counters.') || p.endsWith('.relationship');
  const value = ({ path, op, value: v = 1 }: Term): Scalar => (op === 'on' ? (number(path) ? 1 : true) : op === 'off' ? (number(path) ? 0 : false) : op === '<' ? v - 1 : v);
  return Object.fromEntries((t.mode === 'or' ? t.terms.slice(0, 1) : t.terms).map((x) => [x.path, value(x)]));
}

export type Then =
  | { kind: 'flag'; key: string; value: boolean }
  | { kind: 'count'; key: string; value: number }
  | { kind: 'like'; key: string; value: number }
  | { kind: 'var'; key: string; value: boolean | number };

/** One `~` line. */
export function readThen(raw: string): Then | null {
  const s = raw.trim().replace(/^~\s*/, '');
  let m = s.match(/^set_flag\(\s*"(\w+)"\s*,\s*(true|false)\s*\)$/);
  if (m) return { kind: 'flag', key: m[1], value: m[2] === 'true' };
  m = s.match(/^(inc|change_relationship)\(\s*"(\w+)"\s*,\s*(-?\d+)\s*\)$/);
  if (m) return { kind: m[1] === 'inc' ? 'count' : 'like', key: m[2], value: Number(m[3]) };
  m = s.match(/^([A-Za-z_]\w*)\s*=\s*(true|false|-?\d+)$/);
  if (m) return { kind: 'var', key: m[1], value: m[2] === 'true' ? true : m[2] === 'false' ? false : Number(m[2]) };
  return null;
}

export function writeThen({ kind, key, value }: Then): string {
  const call = { flag: 'set_flag', count: 'inc', like: 'change_relationship', var: '' }[kind];
  return call ? `~ ${call}("${key}", ${value})` : `~ ${key} = ${value}`;
}
