// Reads an ink file line by line, the way a writer sees it: who speaks, which answers hang under which question, where a divert leads.
// It is not a compiler (inkCompiler.ts is); the dev menu of the meadow draws its script and its tree from it, and puts edited lines back together.

export type InkLineKind =
  | 'blank' | 'comment' | 'knot' | 'code'
  /** `+ [answer]` */
  | 'choice'
  /** A gather or divert with no words of its own */
  | 'flow'
  /** Spoken: `Name: text` */
  | 'line'
  /** Words without a name: a stage direction, or a caption */
  | 'stage';

export interface InkLine {
  /** Line number in the file, from 1 */
  n: number;
  raw: string;
  kind: InkLineKind;
  /** How many answers this line hangs under. An answer itself counts the ones above it */
  depth: number;
  /** raw = pre + (who + ': ') + text + tags + post, and cond in its braces where ink wants it */
  pre: string;
  /** Only said or offered if this is true: `+ {cond} [answer]`, `{cond: Name: text}` */
  cond: string;
  who: string;
  text: string;
  tags: string[];
  post: string;
  /** Where a trailing divert leads, or the name of the knot */
  to: string;
  /** Goes on after the answers above it came together again */
  gather: boolean;
}

export const LINE_TAG = 'ln';

/** Splits at every # that is not escaped. */
const cutTags = (s: string): [string, string[]] => {
  const [text, ...tags] = s.split(/(?<!\\)#/);
  return [text.trimEnd(), tags.map((t) => t.trim()).filter(Boolean)];
};
const divertIn = (s: string) => [...s.matchAll(/->\s*([A-Za-z_][\w.]*)/g)].at(-1)?.[1] ?? '';

/** `{cond: words}` that belongs to one line: no other case after a |, and not just a divert. */
function conditional(body: string): { cond: string; body: string; post: string } | null {
  const m = body.match(/^\{\s*([^{}:|~&!\s](?:[^{}:|]|\|\|)*?)\s*:\s*(.*)\}(\s*(?:\/\/.*)?)$/) ?? body.match(/^\{\s*(!\s*[A-Za-z_(](?:[^{}:|]|\|\|)*?)\s*:\s*(.*)\}(\s*(?:\/\/.*)?)$/);
  if (!m || !m[2].trim() || /^(->|<-|~)/.test(m[2])) return null;
  let deep = 0;
  for (const c of m[2]) {
    if (c === '{') deep++;
    if (c === '}' && --deep < 0) return null;
    if (c === '|' && !deep) return null;
  }
  return deep ? null : { cond: m[1], body: m[2].trimEnd(), post: `}${m[3]}` };
}

export function parseInk(source: string): InkLine[] {
  let depth = 0;
  return source.split('\n').map((raw, i) => {
    const l: InkLine = { n: i + 1, raw, kind: 'code', depth, pre: '', cond: '', who: '', text: '', tags: [], post: '', to: '', gather: false };
    const t = raw.trim();
    if (!t) return { ...l, kind: 'blank' };
    if (t.startsWith('//')) return { ...l, kind: 'comment', text: t.replace(/^\/\/\s?/, '') };
    const knot = t.match(/^={2,}\s*(?:function\s+)?(\w+)/);
    if (knot) {
      depth = 0;
      return { ...l, kind: 'knot', depth: 0, text: knot[1], to: knot[1] };
    }
    if (/^(~|VAR\b|CONST\b|LIST\b|EXTERNAL\b|INCLUDE\b|=)/.test(t)) return l;

    const choice = raw.match(/^(\s*(?:[*+]\s*)+(?:\(\w+\)\s*)?)((?:\{[^}]*\}\s*)*)\[([^\]]*)(\].*)$/);
    if (choice) {
      const bullets = choice[1].replace(/[({].*/, '').replace(/[^*+]/g, '').length;
      depth = bullets;
      const [text, tags] = cutTags(choice[3]);
      const conds = [...choice[2].matchAll(/\{([^}]*)\}/g)].map((m) => m[1].trim());
      return { ...l, kind: 'choice', depth: bullets - 1, pre: choice[1], cond: conds.length > 1 ? conds.map((c) => `(${c})`).join(' and ') : (conds[0] ?? ''), text, tags, post: choice[4], to: divertIn(choice[4]) };
    }
    if (/^[*+]/.test(t)) return l; // an answer without brackets: left to the compiler

    const [, gather] = raw.match(/^(\s*(?:-(?!>)\s*)*)/)!;
    const dashes = gather.replace(/[^-]/g, '').length;
    if (dashes && /^\s*else\s*:/.test(raw.slice(gather.length))) return l;
    if (dashes) l.depth = depth = dashes - 1;
    l.gather = dashes > 0;
    const label = raw.slice(gather.length).match(/^\(\w+\)\s*/)?.[0] ?? '';
    l.pre = gather + label;
    let body = raw.slice(l.pre.length);
    if (!body || /^(->|<-)/.test(body)) return { ...l, kind: 'flow', post: body, to: divertIn(body) };
    const only = conditional(body);
    if (only) {
      l.cond = only.cond;
      body = only.body;
    }
    if (/^[{}]/.test(body)) return { ...l, to: divertIn(body) };
    const [, said, post] = body.match(/^(.*?)(\s*(?:\s\/\/.*)?)$/)!;
    const [words, tags] = cutTags(said);
    const spoken = words.match(/^([A-Z][\w-]{0,20}):\s+(.*)$/); // one word, so that "The second dream: clouds" stays a stage direction
    return { ...l, kind: spoken ? 'line' : 'stage', who: spoken?.[1] ?? '', text: spoken?.[2] ?? words, tags, post: only?.post ?? post };
  });
}

/** Puts a line back together after its parts were changed. */
export function writeLine(l: Pick<InkLine, 'kind' | 'pre' | 'cond' | 'who' | 'text' | 'tags' | 'post'>): string {
  const tags = l.tags.map((t) => `# ${t}`).join(' ');
  const choice = l.kind === 'choice';
  const open = choice ? `${l.cond ? `{${l.cond}} ` : ''}[` : l.cond ? `{${l.cond}: ` : '';
  const post = choice ? l.post : l.cond ? (l.post.startsWith('}') ? l.post : `}${l.post}`) : l.post.replace(/^\}/, '');
  return l.pre + open + [(l.who ? `${l.who}: ` : '') + l.text, tags].filter(Boolean).join(' ') + post;
}

/** The same script with the number of its line on everything that is said or asked: `# ln: 42`. So the game always knows where in the file it is. */
export function tagLines(source: string): string {
  return parseInk(source)
    .map((l) => (['choice', 'line', 'stage'].includes(l.kind) && !/->/.test(l.text) ? writeLine({ ...l, tags: [...l.tags, `${LINE_TAG}: ${l.n}`] }) : l.raw))
    .join('\n');
}
