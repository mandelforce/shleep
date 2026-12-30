// The dev menu: go to any evening, scene or line; read the script as ink and as a tree, and change it right here; copy the state of the game;
// and take the changes to Claude. hold.js opens it. Lines are changed in edits.js, the checks and the ink compiler are in ink.js (made from
// shleep/src/level/dev.ts), and jump.js finds the way to a line.
import { now } from '../story.js';
import { keep } from '../keep.js';
import * as edits from './edits.js';
import { parseInk, writeLine, rewrite, MOODS, POSES, readTerms, writeTerms, negate, readThen, writeThen, readPath } from './ink.js';
import { starts, way, writeWhat } from './jump.js';
import { script } from '../deep/story.js';

const REPO = 'mandelforce/shleep';
const CSS = `
#dev{position:fixed;inset:0;z-index:50;display:flex;flex-direction:column;background:#0a1638;color:#e6ecff;font:500 15px/1.4 var(--round);padding-top:env(safe-area-inset-top);-webkit-tap-highlight-color:transparent;--mono:ui-monospace,Menlo,Consolas,monospace}
#dev[hidden]{display:none}@media (min-width:900px){#dev{left:auto;width:480px;box-shadow:-12px 0 50px rgba(0,0,0,.5)}}
#dev *{box-sizing:border-box}#dev button{font:inherit;color:inherit;cursor:pointer;border:0;background:none;padding:0;text-align:left}
#dev :is(button,input,textarea,select,summary):focus-visible{outline:2px solid #fde14a;outline-offset:2px}
#dev header{display:flex;align-items:center;padding:8px 6px 4px 16px;gap:8px}#dev h2{margin:0;font:600 18px/1.2 var(--round);flex:none}#dev .here{flex:1;min-width:0;text-align:right;font-size:13px;color:#9fb2e4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#dev .x{width:44px;height:44px;text-align:center;font-size:24px;line-height:1}
#dev nav{display:flex;border-bottom:1px solid #2a3c72;padding:0 8px}#dev nav button{flex:1;min-height:44px;text-align:center;color:#9fb2e4;border-bottom:3px solid transparent}#dev nav button[aria-selected=true]{color:#fff;border-color:#fde14a}#dev nav i{font:600 12px/1 var(--round);background:#fde14a;color:#1a1836;border-radius:9px;padding:2px 6px;margin-left:5px}
#dev main{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;padding:12px 14px calc(28px + env(safe-area-inset-bottom));position:relative}
#dev .days{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin:0 -14px 12px;padding:2px 14px}#dev .days button{flex:none;min-height:38px;padding:0 14px;border-radius:19px;background:#18295c}#dev .days button.on{background:#fde14a;color:#1a1836;font-weight:600}
#dev .hint{margin:0 0 12px;font-size:13.5px;color:#9fb2e4}#dev h3{margin:20px 0 6px;font:600 16px/1.3 var(--round);color:#fff6dc}
#dev .big{display:inline-flex;align-items:center;justify-content:center;min-height:46px;padding:0 18px;border-radius:23px;background:#22366f;font-weight:600;text-align:center;text-decoration:none;color:inherit}#dev .big.go{background:#fde14a;color:#1a1836}#dev .big.bad{color:#ffb4a8}#dev .big:disabled{opacity:.45}#dev .acts{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}
#dev .row{position:relative;display:block;width:100%;overflow-wrap:anywhere;-webkit-touch-callout:none;touch-action:pan-y;background:linear-gradient(#5a5130,#5a5130) no-repeat 0/0 100%}
#dev .row.press{background-size:100% 100%;transition:background-size .55s linear .12s}
#dev .scene{padding:10px 12px;border-bottom:1px solid #1d2d60;min-height:44px}#dev .scene small{display:block;font:12px/1.4 var(--mono);color:#8fc0ff}
#dev .now{box-shadow:inset 4px 0 #fde14a}#dev .new::after{content:'';position:absolute;right:6px;top:10px;width:8px;height:8px;border-radius:50%;background:#7fe0a0}
#dev .knot>summary{list-style:none;position:sticky;top:-12px;z-index:2;background:#0a1638;padding:10px 0 8px;font:600 16px/1.3 var(--round);color:#fff6dc;cursor:pointer}#dev summary::-webkit-details-marker{display:none}#dev .knot>summary::before,#dev .pick>summary::before{content:'▾';display:inline-block;width:18px;color:#8295cc}#dev details:not([open])>summary::before{transform:rotate(-90deg)}
#dev .say{padding:7px 22px 7px 10px;border-radius:8px}#dev .say b{display:block;font-size:12.5px;font-weight:600}#dev .say .tags{font:12px/1.4 var(--mono);color:#8fa3da}#dev .stage{color:#9fb2e4;font-size:14px;font-style:italic}#dev .stage .tags{font-style:normal;color:#8fc0ff;display:block}
#dev .pick{margin:6px 0 6px 4px}#dev .pick>summary{list-style:none;display:flex;align-items:flex-start;cursor:pointer}#dev .pick>summary::before{padding:9px 0 9px 2px;height:36px;line-height:18px;width:22px;flex:none;text-align:center}#dev .ans{width:auto;padding:7px 22px 7px 14px;border-radius:18px;background-color:#26407f;font-weight:600}#dev .kids{margin-left:12px;padding-left:8px;border-left:2px solid #2f4a8f}
#dev .to{display:inline-block;margin:2px 0 4px 10px;min-height:32px;padding:0 12px;border-radius:16px;border:1px dashed #51679f;font-size:14px;color:#c9d6f8}
#dev .code{display:flex;font:12.5px/1.55 var(--mono);padding:2px 0;white-space:pre-wrap;min-height:22px}#dev .code>i{flex:none;width:38px;padding-right:8px;text-align:right;color:#5a6fa8;font-style:normal}#dev .code>span{flex:1;min-width:0}
#dev .kc{color:#7387c0}#dev .kk{color:#fde14a;font-weight:700}#dev .kw{color:#ffb7d5}#dev .kt{color:#8fc0ff}#dev .ka{color:#ffd9a0}#dev .kd{color:#8fe0b0}
#dev :is(input,textarea,select){width:100%;font:500 16px/1.4 var(--round);color:#fff;background:#13224f;border:1px solid #3a5096;border-radius:12px;padding:10px 12px;-webkit-user-select:text;user-select:text}#dev textarea{resize:vertical;display:block}#dev .mono{font:13px/1.5 var(--mono)}
#dev pre{margin:0 0 8px;padding:10px 12px;border-radius:10px;background:#0f1c45;font:12.5px/1.5 var(--mono);white-space:pre-wrap;overflow-wrap:anywhere;-webkit-user-select:text;user-select:text}#dev del{display:block;text-decoration:none;color:#ffb4a8}#dev ins{display:block;text-decoration:none;color:#9ff0b8}
#dev .sheet{position:absolute;inset:auto 0 0;z-index:5;max-height:92%;overflow:auto;background:#101f4d;border-radius:20px 20px 0 0;border-top:1px solid #3a5096;padding:14px 16px calc(16px + env(safe-area-inset-bottom));box-shadow:0 -16px 60px rgba(0,0,0,.6)}
#dev .sheet:focus{outline:none}#dev .sheet label{display:block;margin:10px 0 0;font-size:13px;color:#b9c8f0}#dev .sheet label>*{margin-top:4px}#dev .two{display:grid;grid-template-columns:1fr 1fr;gap:10px}#dev .sheet .bar{display:flex;align-items:center;justify-content:space-between;font-size:13px;color:#9fb2e4}#dev .sheet details{margin-top:12px}#dev .sheet summary{min-height:32px;cursor:pointer;color:#b9c8f0;font-size:14px}
#dev nav{padding:0 4px;overflow-x:auto;scrollbar-width:none}#dev nav button{flex:1 0 auto;padding:0 7px;font-size:14px;white-space:nowrap}#dev nav i{padding:2px 5px;margin-left:3px;font-size:11px}#dev.solo{background:rgba(6,14,40,.45)}#dev.solo>:not(.sheet){visibility:hidden}@media (min-width:900px){#dev.solo{background:none;box-shadow:none}}
#dev .if{font:12px/1.4 var(--mono);color:#ffd9a0}#dev .if::before{content:'if '}#dev .memo{display:block;margin:3px 0 0;padding:4px 8px;border-left:3px solid #fde14a;background:#1b2c62;font:500 13px/1.4 var(--round);font-style:normal;color:#fff0b8}
#dev .keep{position:sticky;bottom:calc(-16px - env(safe-area-inset-bottom));z-index:2;margin:12px -16px 0;padding:10px 16px calc(10px + env(safe-area-inset-bottom));background:#101f4d;border-top:1px solid #2a3c72}#dev fieldset{border:1px solid #2f4688;border-radius:14px;margin:14px 0 0;padding:4px 12px 12px;min-width:0}#dev legend{padding:0 6px;font-size:13px;color:#b9c8f0}#dev .term{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:8px}#dev .term select{flex:1 1 150px;min-width:0}#dev .term .op{flex:none;width:104px}#dev .term input{flex:none;width:64px;padding:10px 8px}#dev .term code{flex:1;min-width:0;overflow-wrap:anywhere;font:13px/1.4 var(--mono);color:#8fe0b0}#dev .term .x{flex:none;width:36px}
#dev main>details:not(.knot)>summary{padding:12px 0;color:#9fb2e4;cursor:pointer}#dev .link{min-height:40px;margin-right:16px;color:#fde14a;font-size:14px}#dev .fresh{display:flex;gap:8px;margin-top:8px}#dev .fresh .big{flex:none}
#dev .sw{display:flex;gap:10px;align-items:center;padding:9px 0;border-bottom:1px solid #1d2d60}#dev .sw>span{flex:1;min-width:0}#dev .sw small{display:block;font:12px/1.4 var(--mono);color:#8fa3da;overflow-wrap:anywhere}#dev .seg{flex:none;display:flex;background:#13224f;border-radius:20px;padding:3px}#dev .seg button{min-height:36px;min-width:42px;padding:0 10px;border-radius:18px;text-align:center;font-size:13.5px;color:#9fb2e4}#dev .seg [aria-pressed=true]{background:#33508f;color:#fff}#dev .seg [aria-pressed=true].set{background:#fde14a;color:#1a1836;font-weight:600}#dev .sw input{flex:none;width:84px}
#dev .err{color:#ffb4a8;white-space:pre-wrap;margin:10px 0 0;font-size:14px}#dev .err:empty{display:none}
#devsay{pointer-events:none;position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:61;font:600 15px/1.4 var(--round);box-sizing:border-box;width:max-content;max-width:88%;padding:11px 18px;border-radius:20px;background:#fff6dc;color:#14265f;font-weight:600;text-align:center;box-shadow:0 8px 30px rgba(0,0,0,.5)}
@media (prefers-reduced-motion:reduce){#dev .row.press{transition-duration:.01s;transition-delay:.5s}}`;

const COLOUR = {
  App: '#c9d6f8',
  News: '#ffd04a',
  Nightcap: '#7fb4ff',
  Colleague: '#9fe0a8',
  Wooly: '#ffb7d5',
  Dolly: '#e0b0ff',
  Mary: '#b9a8ff',
  Merchant: '#ffab7a',
  Sheep: '#e6ecff',
  Helpy: '#8fe6ea',
  Datenkrake: '#ff9d9d',
};
const TITLE = { first: 'First visit', deep_wood: 'Deep wood' };
const WORDS = ['choice', 'line', 'stage'];

// a small helper: h('button.big', { onclick }, 'words', child ...)
const h = (what, props, ...kids) => {
  const [tag, ...cls] = what.split('.'),
    e = document.createElement(tag);
  if (cls.length) e.className = cls.join(' ');
  for (const [k, v] of Object.entries(props || {})) k in e ? (e[k] = v) : e.setAttribute(k, v);
  e.append(...kids.flat(9).filter((k) => k != null && k !== false));
  return e;
};

let M = null,
  root = null,
  body = null,
  sheet = null,
  tab = 'scenes',
  part = null, // the evening that is shown
  find = '',
  timer = 0;
let solo = false; // only the sheet for one line, over the game
const BASE = edits.bases(script.content),
  base = (file) => BASE[file],
  source = (file) => edits.text(file, base(file)),
  mine = () => rewrite(script, edits.changed());

// ---- the script in parts: an evening begins with the knot its event names, and goes on until the next one begins
let cache = {};
const outline = (file) => {
  const s = source(file);
  if (cache[file]?.s !== s) cache[file] = { s, lines: parseInk(s) };
  return cache[file].lines;
};
function parts() {
  const out = [];
  for (const file of ['fence', 'deepwood']) {
    const S = new Map(starts(script.content, file).map((s) => [s.knot, s.start]));
    let p = null;
    for (const l of outline(file)) {
      if (l.kind === 'knot' && S.has(l.text)) {
        const id = S.get(l.text),
          [, day, n] = /^(day_)?(\d+)$/.exec(id) || [];
        p = { file, id, knot: l.text, from: l.n, lines: [], title: TITLE[id] || (day ? `Day ${n}` : `Evening ${n}`) };
        out.push(p);
      }
      if (p) p.lines.push(l);
    }
  }
  // the first visit, the evenings and their days in the order they are played
  const rank = (p) => (p.file === 'deepwood' ? 99 : p.id === 'first' ? 0 : p.id.startsWith('day_') ? +p.id.slice(4) + 0.5 : +p.id);
  return out.sort((a, b) => rank(a) - rank(b));
}
const partAt = (file, n) => parts().find((p) => p.file === file && n >= p.from && n <= p.lines.at(-1).n);
// the line the game is at, in the script as it is now
const current = () => now.ln && now.script && edits.follow(now.script.content.ink[now.file], source(now.file), now.ln);

// ---- what the story can remember: { path, name, about, number }
const say = (v) => (v === true ? 'on' : v === false ? 'off' : String(v)),
  short = (p) => p.replace(/^(flags|counters)\./, '').replace(/^characters\.(\w+)\.relationship$/, 'likes you: $1'),
  world = (file) => JSON.parse(source(file));
function facts(file) {
  return [
    ...world('world/flags').map((f) => ({ path: 'flags.' + f.key, about: f.description, group: 'Happened' })),
    ...world('world/counters').map((f) => ({ path: 'counters.' + f.key, about: f.description, group: 'Counted', number: true })),
    ...[...source(file).matchAll(/^\s*VAR\s+(\w+)\s*=\s*(\S+)/gm)].map((m) => ({
      path: m[1],
      about: m[1].replaceAll('_', ' '),
      group: 'Only this evening',
      number: !/^(true|false)$/.test(m[2]),
    })),
    ...script.content.characters.map((c) => ({
      path: `characters.${c.id}.relationship`,
      about: `How much ${c.name} likes the player`,
      group: 'Friendship',
      number: true,
    })),
  ];
}
const reads = (l, path) =>
    path.includes('.')
      ? l.raw.includes(`get("${path}")`)
      : l.kind !== 'comment' && new RegExp(`[{( !]${path}\\b`).test(l.raw) && !writes(l, path),
  writes = (l, path) => {
    const t = l.raw.trim()[0] === '~' && readThen(l.raw);
    return (
      !!t &&
      { flag: 'flags.', count: 'counters.', like: 'characters.', var: '' }[t.kind] + t.key + (t.kind === 'like' ? '.relationship' : '') ===
        path
    );
  };
// a condition and a consequence in a few words
const termText = (t) => (t.op === 'on' ? short(t.path) : t.op === 'off' ? 'not ' + short(t.path) : `${short(t.path)} ${t.op} ${t.value}`),
  condText = (c) => {
    const t = readTerms(c);
    return t ? t.terms.map(termText).join(` ${t.mode} `) : c;
  },
  thenText = (raw) => {
    const t = readThen(raw);
    if (!t) return raw.trim();
    const by = (t.value > 0 ? '+' : '') + t.value;
    return {
      flag: `→ ${t.key} ${say(t.value)}`,
      count: `→ ${t.key} ${by}`,
      like: `→ ${t.key} likes you ${by}`,
      var: `→ ${t.key} ${say(t.value)}`,
    }[t.kind];
  };
const keyFrom = (words) => {
  const k = words
      .normalize('NFD')
      .toLowerCase()
      .replace(/[’'\u0300-\u036f]/g, '')
      .split(/[^a-z0-9]+/)
      .filter((w) => w && !['the', 'a', 'an', 'to', 'of', 'player', 'has', 'have'].includes(w))
      .slice(0, 5)
      .join('_')
      .replace(/^(?=\d)/, 'n'),
    had = new Set([...world('world/flags'), ...world('world/counters')].map((f) => f.key));
  let key = k || 'something';
  for (let i = 2; had.has(key); i++) key = `${k}_${i}`;
  return key;
};

// ---- small things
function toast(text) {
  document.getElementById('devsay')?.remove();
  const t = h('div', { id: 'devsay', role: 'status' }, text);
  if (root.hidden) Object.assign(t.style, { bottom: 'auto', top: 'calc(20px + env(safe-area-inset-top))' }); // the answers are below
  document.body.append(t);
  clearTimeout(timer);
  timer = setTimeout(() => t.remove(), 3200);
}
async function copy(text, done) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const t = h('textarea', { value: text });
    root.append(t);
    t.select();
    const ok = document.execCommand('copy');
    t.remove();
    if (!ok) return toast('This browser does not let me copy.');
  }
  toast(done);
}
function jump(file, ln) {
  const r = mine();
  if (r.problems.length) return toast('The script has a mistake. Mend it first, under Edits.');
  const what = edits.what(),
    w = way(r, file, ln, { what, state: now.engine?.state, guess: true });
  if (!w) return toast('No way leads to this line.');
  const more = Object.keys(w.what).filter((p) => !(p in what) || what[p] !== w.what[p]);
  toast(more.length ? `On the way, as if: ${more.map((p) => `${short(p)} ${say(w.what[p])}`).join(', ')}` : 'On the way …');
  now.engine?.keep(); // the page opens anew
  const u = new URL(location);
  for (const k of ['day', 'round', 'view', 'x', 'vh', 'world', 'dream', 'cy', 'open', 'still', 'if']) u.searchParams.delete(k);
  u.searchParams.set('at', `${file}:${w.ln}`);
  if (Object.keys(w.what).length) u.searchParams.set('if', writeWhat(w.what));
  location.assign(u);
}
// tap(…) at once, hold() after a while. With the keyboard: Enter, and Shift+Enter
function press(e, tap, hold) {
  let t = 0,
    at = null,
    held = false;
  const off = () => {
    clearTimeout(t);
    e.classList.remove('press');
  };
  e.addEventListener('pointerdown', (ev) => {
    if (ev.button) return;
    held = false;
    at = [ev.clientX, ev.clientY];
    e.classList.add('press');
    t = setTimeout(() => {
      held = true;
      off();
      hold();
    }, 650);
  });
  e.addEventListener('pointermove', (ev) => at && Math.hypot(ev.clientX - at[0], ev.clientY - at[1]) > 10 && off());
  for (const n of ['pointerup', 'pointercancel', 'pointerleave']) e.addEventListener(n, off);
  e.addEventListener('contextmenu', (ev) => ev.preventDefault());
  e.addEventListener('click', (ev) => {
    ev.preventDefault(); // an answer sits in a <summary>, which would fold
    ev.stopPropagation();
    if (held) held = false;
    else if (ev.shiftKey) hold();
    else tap();
  });
  return e;
}
const isNew = (file) => {
  const s = new Set();
  for (const c of edits.list()) if (c.file === file) for (let i = 0; i < Math.max(1, c.now.length); i++) s.add(c.b + 1 + i);
  return s;
};
const marks = (e, file, l, fresh) => {
  if (now.file === file && l.n === current()) e.classList.add('now');
  if (fresh.has(l.n)) e.classList.add('new');
  e.dataset.n = l.n;
  return e;
};

const memo = (file, l) => {
  const t = edits.remark(file, l.n);
  return t && h('span.memo', null, '✎ ' + t);
};

// ---- the tabs
const days = (P) =>
  h(
    'div.days',
    { role: 'group', 'aria-label': 'Which evening' },
    P.map((p) =>
      h('button' + (p.id === part.id ? '.on' : ''), { 'aria-pressed': p.id === part.id, onclick: () => ((part = p), draw(true)) }, p.title),
    ),
  );
const about = (p) => script.content.events.find((e) => e.content.knot === `${p.file}#${p.knot}`)?.description ?? '';

const TABS = {
  scenes: [
    'Scenes',
    (P) => {
      const first = part.lines.find((l) => WORDS.includes(l.kind)),
        fresh = isNew(part.file),
        rows = part.lines.filter((l) => l.kind !== 'choice' && WORDS.includes(l.kind) && l.tags.some((t) => t.startsWith('fx:')));
      return [
        days(P),
        h('p.hint', null, about(part)),
        h('div.acts', null, h('button.big.go', { onclick: () => jump(part.file, first.n) }, `Play ${part.title.toLowerCase()}`)),
        rows.length ? [h('h3', null, 'Scenes'), h('p.hint', null, 'Tap one to go straight there.')] : null,
        rows.map((l) =>
          marks(
            h(
              'button.row.scene',
              { onclick: () => jump(part.file, l.n) },
              l.who ? `${l.who}: ${l.text}` : l.text,
              h(
                'small',
                null,
                l.tags
                  .filter((t) => t.startsWith('fx:'))
                  .map((t) => t.slice(3).trim())
                  .join(', '),
              ),
            ),
            part.file,
            l,
            fresh,
          ),
        ),
        h('h3', null, 'Without the story'),
        h(
          'div.acts',
          null,
          h('button.big', { onclick: () => location.assign(location.pathname + '?world=1') }, 'Walk about in the whole world'),
        ),
      ];
    },
  ],
  tree: [
    'Tree',
    (P) => {
      const fresh = isNew(part.file),
        out = [days(P), h('p.hint', null, 'Tap a line to change it. Hold it to play from there.')];
      let stack = [];
      const add = (e) => stack.at(-1).box.append(e);
      for (const l of part.lines) {
        if (l.kind === 'knot') {
          const box = h('details.knot', { open: true, id: 'knot-' + l.text }, h('summary', null, l.text.replaceAll('_', ' ')));
          out.push(box);
          stack = [{ box, depth: -1 }];
          continue;
        }
        if (['blank', 'comment'].includes(l.kind)) continue;
        while (stack.length > 1 && stack.at(-1).depth >= l.depth) stack.pop();
        const edit = () => editor(part.file, l),
          play = () => jump(part.file, l.n),
          tags = l.tags.length ? h('span.tags', null, l.tags.join('  ')) : null,
          only = l.cond ? [h('span.if', null, condText(l.cond)), ' '] : null;
        if (l.kind === 'choice') {
          const kids = h('div.kids'),
            a = marks(
              press(h('button.row.ans', null, only, l.text, tags && ' ', tags, memo(part.file, l)), edit, play),
              part.file,
              l,
              fresh,
            );
          add(h('details.pick', { open: true }, h('summary', null, a), kids));
          stack.push({ box: kids, depth: l.depth });
        } else if (l.kind === 'line') {
          const b = h('b', null, l.who, only && ' ', only, tags && ' ', tags);
          b.style.color = COLOUR[l.who] || '#e6ecff';
          add(marks(press(h('button.row.say', null, b, l.text, memo(part.file, l)), edit, play), part.file, l, fresh));
        } else if (l.kind === 'stage')
          add(marks(press(h('button.row.say.stage', null, only, l.text, tags, memo(part.file, l)), edit, play), part.file, l, fresh));
        else if (l.kind === 'code')
          add(
            marks(
              press(
                h('button.row.say.stage', null, h('span.tags', null, l.raw.trim()[0] === '~' ? thenText(l.raw) : l.raw.trim())),
                edit,
                play,
              ),
              part.file,
              l,
              fresh,
            ),
          );
        if (l.to && l.to !== 'END') {
          const to = l.to;
          add(
            h(
              'button.to',
              {
                onclick: () => {
                  const n = outline(part.file).find((q) => q.kind === 'knot' && q.text === to)?.n;
                  part = partAt(part.file, n) || part;
                  draw(true);
                  body.querySelector('#knot-' + to)?.scrollIntoView();
                },
              },
              `→ ${to.replaceAll('_', ' ')}`,
            ),
          );
        }
      }
      return out;
    },
  ],
  script: [
    'Script',
    (P) => {
      const { file } = part,
        fresh = isNew(file),
        box = h('div'),
        fill = () => {
          const f = find.toLowerCase();
          box.replaceChildren(
            ...(f ? outline(file).filter((l) => l.raw.toLowerCase().includes(f)) : part.lines).map((l) =>
              marks(
                press(
                  h('button.row.code', null, h('i', null, String(l.n)), h('span', null, paint(l))),
                  () => editor(file, l),
                  () => jump(file, l.n),
                ),
                file,
                l,
                fresh,
              ),
            ),
          );
        },
        q = h('input', {
          type: 'search',
          placeholder: `Find in ${file}.ink`,
          value: find,
          'aria-label': 'Find',
          oninput: () => ((find = q.value), fill()),
        });
      fill();
      return [
        days(P),
        h('p.hint', null, q),
        h('p.hint', null, 'Tap a line to change it. Hold it to play from there.'),
        box,
        h('div.acts', null, h('button.big', { onclick: () => copy(source(file), `${file}.ink copied.`) }, `Copy all of ${file}.ink`)),
      ];
    },
  ],
  what: [
    'What if',
    (P) => {
      const what = edits.what(),
        S = now.engine?.state,
        { file } = part,
        L = outline(file),
        set = (p, v) => {
          const w = { ...what };
          if (v == null) delete w[p];
          else w[p] = v;
          edits.what(w);
          draw();
        };
      let vars = {};
      try {
        vars = JSON.parse(now.engine.debug.save().state.ink[file]).variablesState;
      } catch {
        /* it has not begun */
      }
      const now1 = (f) => (f.path.includes('.') ? (S && readPath(S, f.path)) || (f.number ? 0 : false) : (vars[f.path] ?? false)),
        all = facts(file).filter(
          (f) =>
            f.path in what ||
            (f.group === 'Friendship' ? L.some((l) => reads(l, f.path)) : f.path.includes('.') || part.lines.some((l) => reads(l, f.path))),
        ),
        used = (f) => ({
          r: L.filter((l) => l.kind !== 'comment' && reads(l, f.path)).length,
          w: L.filter((l) => writes(l, f.path)).length,
        }),
        // what this script neither sets nor asks for comes last
        idle = (f) => !(f.path in what) && !used(f).r && !used(f).w,
        row = (f) => {
          const on = f.path in what,
            { r, w } = used(f);
          return h(
            'div.sw',
            null,
            h('span', null, f.about, h('small', null, `${short(f.path)} · set ${w}× · asked for ${r}×`)),
            f.number
              ? h('input', {
                  type: 'number',
                  value: on ? what[f.path] : '',
                  placeholder: `is ${now1(f)}`,
                  'aria-label': f.about,
                  onchange: (e) => set(f.path, e.target.value === '' ? null : Math.round(+e.target.value)),
                })
              : h(
                  'div.seg',
                  { role: 'group', 'aria-label': f.about },
                  [
                    [null, `is ${say(!!now1(f))}`],
                    [false, 'off'],
                    [true, 'on'],
                  ].map(([v, t]) =>
                    h(
                      'button' + (v == null ? '' : '.set'),
                      { 'aria-pressed': String(v == null ? !on : on && what[f.path] === v), onclick: () => set(f.path, v) },
                      t,
                    ),
                  ),
                ),
          );
        },
        n = current(),
        first = part.lines.find((l) => WORDS.includes(l.kind));
      return [
        days(P),
        h(
          'p.hint',
          null,
          'Pretend that something happened, then play. The switches count for every jump until you take them back. Nothing of it is saved in your own game.',
        ),
        ['Only this evening', 'Happened', 'Counted', 'Friendship'].map((g) => {
          const F = all.filter((f) => f.group === g && !idle(f));
          return F.length ? [h('h3', null, g), F.map(row)] : null;
        }),
        fresh(({ path }) => set(path, true)),
        all.some(idle)
          ? h('details', null, h('summary', null, `Not used in ${file}.ink (${all.filter(idle).length})`), all.filter(idle).map(row))
          : null,
        h(
          'div.acts',
          null,
          h('button.big.go', { onclick: () => jump(file, first.n) }, `Play ${part.title.toLowerCase()}`),
          n ? h('button.big', { onclick: () => jump(now.file, n) }, 'This line once more') : null,
          Object.keys(what).length ? h('button.big', { onclick: () => (edits.what({}), draw()) }, 'As it really is') : null,
        ),
      ];
    },
  ],
  state: [
    'State',
    () => {
      const s = state();
      return [
        h('p.hint', null, 'Everything Claude needs to know where you are and what happened. It contains the name you play with.'),
        h(
          'div.acts',
          null,
          h('button.big.go', { onclick: () => copy(stateText(s), 'State copied.') }, 'Copy the state'),
          now.ln ? h('button.big', { onclick: () => copy(s.link, 'Link copied.') }, 'Copy a link to this line') : null,
        ),
        h('h3', null, 'Said last'),
        h('pre', null, s.said.slice(-8).join('\n') || 'Nothing yet.'),
        h('h3', null, 'State'),
        h('pre', null, JSON.stringify({ ...s, said: undefined }, null, 2)),
      ];
    },
  ],
  edits: [
    'Edits',
    () => {
      const L = edits.list(),
        lost = edits.lost(),
        text = h('textarea', {
          rows: 3,
          value: edits.note(),
          placeholder: 'For example: make the merchant pushier',
          oninput: () => (edits.note(text.value), ready()),
        }),
        N = edits.notes(),
        problems = L.length ? mine().problems : [],
        acts = h('div.acts'),
        ready = () => {
          const on = L.length || lost.length || N.length || text.value.trim(),
            msg = on ? message(problems) : '';
          acts.replaceChildren(
            h(
              'button.big.go',
              { disabled: !on, onclick: () => copy(msg, 'Copied. Paste it into your Claude session.') },
              'Copy for Claude',
            ),
            navigator.share
              ? h('button.big', { disabled: !on, onclick: () => navigator.share({ text: msg }).catch(() => {}) }, 'Share')
              : '',
            // a very long address is cut off on the way
            on && encodeURIComponent(msg).length < 7000
              ? h(
                  'a.big',
                  {
                    href: `https://claude.ai/code?repositories=${encodeURIComponent(REPO)}&prompt=${encodeURIComponent(msg)}`,
                    target: '_blank',
                    rel: 'noopener',
                  },
                  'New Claude session',
                )
              : '',
          );
        },
        diff = (old, fresh) =>
          h(
            'pre',
            null,
            old.map((l) => h('del', null, '− ' + l.trim())),
            fresh.map((l) => h('ins', null, '+ ' + l.trim())),
          );
      ready();
      return [
        h(
          'p.hint',
          null,
          'Changes stay in this browser and are played from the next jump on. Once they are in the published game, they disappear from here.',
        ),
        problems.length ? h('p.err', null, 'The game does not play these changes yet:\n' + problems.join('\n')) : null,
        L.length || N.length ? null : h('p', null, 'Nothing changed yet. Tap a line in the Tree, or hold what somebody says in the game.'),
        N.length ? h('h3', null, 'Notes on lines') : null,
        N.map((q) => {
          const l = outline(q.file)[q.n - 1];
          return h(
            'div.sw',
            null,
            h(
              'button.row',
              { onclick: () => editor(q.file, l) },
              l.who ? `${l.who}: ${l.text}` : l.text || l.raw.trim(),
              h('span.memo', null, '✎ ' + q.text),
            ),
            h('button.x', { 'aria-label': 'Drop this note', onclick: () => (edits.remark(q.file, q.n, '', ''), draw()) }, '×'),
          );
        }),
        L.map((c) => [
          h('h3', null, c.file.includes('/') ? `${c.file}.json` : `${c.file}.ink, line ${c.b + 1}`),
          diff(c.old, c.now),
          h(
            'div.acts',
            null,
            c.file.includes('/') ? null : h('button.big', { onclick: () => jump(c.file, c.b + 1) }, 'Play from here'),
            h('button.big.bad', { onclick: () => (edits.undo(c), draw()) }, 'Undo'),
          ),
        ]),
        lost.map((c) => [
          h('h3', null, `${c.name}.ink, no place found`),
          h('p.hint', null, 'The published script has changed here. Claude gets this one as a note.'),
          diff(c.old, c.now),
          h('button.big.bad', { onclick: () => (edits.undo(c), draw()) }, 'Drop it'),
        ]),
        h('h3', null, 'Something else for Claude'),
        text,
        acts,
        L.length > 1
          ? h('button.big.bad', { onclick: () => confirm(`Undo all ${L.length} changes?`) && (edits.undo(), draw()) }, 'Undo all')
          : null,
      ];
    },
  ],
};

// colours for ink
function paint(l) {
  const s = (c, t) => h('span.' + c, null, t);
  if (l.kind === 'knot') return s('kk', l.raw);
  if (l.kind === 'comment') return s('kc', l.raw);
  if (l.kind === 'code' || l.kind === 'blank') return s('kd', l.raw || ' ');
  if (l.kind === 'flow') return s('kd', l.raw);
  const who = l.who ? s('kw', l.who + ': ') : null;
  if (who) who.style.color = COLOUR[l.who] || '';
  return [
    s('kd', l.pre + (l.kind === 'choice' ? (l.cond ? `{${l.cond}} [` : '[') : l.cond ? `{${l.cond}: ` : '')),
    who,
    h('span', { className: l.kind === 'choice' ? 'ka' : l.who ? '' : 'kc' }, l.text),
    l.tags.length ? s('kt', ' ' + l.tags.map((t) => '# ' + t).join(' ')) : null,
    s('kd', l.post),
  ];
}

// ---- changing a line
const tagOf = (l, k) => l.tags.find((t) => t === k || t.startsWith(k + ':'));
// one more thing to remember. done({ path, declare }) gets it once it has a name; the editor declares it when it saves, the switches at once
function fresh(done, label = '+ Something new to remember', later = false) {
  const box = h('div'),
    ask = () => {
      const words = h('input', { placeholder: 'The player promised to help', 'aria-label': 'What happened?' }),
        add = () => {
          const about = words.value.trim();
          if (!about) return words.focus();
          const one = { key: keyFrom(about), description: about };
          if (!later) edits.put('world/flags', base('world/flags'), edits.declare(source('world/flags'), one));
          done({ path: 'flags.' + one.key, one });
        };
      words.onkeydown = (e) => e.key === 'Enter' && (e.preventDefault(), add());
      box.replaceChildren(h('div.fresh', null, words, h('button.big', { onclick: add }, 'Add')));
      words.focus();
    };
  box.append(h('button.link', { onclick: ask }, label));
  return box;
}

function editor(file, l, below = false) {
  // what follows from a line hangs on it: the ~ lines right below
  const L = outline(file),
    indent = l.raw.match(/^\s*/)[0];
  let k = 0;
  if (!below && WORDS.includes(l.kind)) while (L[l.n + k]?.raw.trim()[0] === '~') k++;
  let raw = [l.raw, ...L.slice(l.n, l.n + k).map((x) => x.raw)].join('\n');
  const flags = []; // new ones, declared when the line is saved
  const error = h('p.err', { role: 'alert' }),
    ink = h('textarea.mono', { rows: 4, spellcheck: false, value: raw, 'aria-label': 'Ink' }),
    fields = h('div');
  ink.oninput = () => {
    raw = ink.value;
    form(raw);
  };
  // the fields and the ink are two views of the same line
  const form = (text) => {
    const [head, ...rest] = text.split('\n'),
      q = parseInk(head)[0];
    if (!WORDS.includes(q.kind) || rest.some((x) => x.trim()[0] !== '~')) return fields.replaceChildren();
    const then = rest.map((x) => x.trim()),
      known = () => [...facts(file), ...flags.map((f) => ({ path: 'flags.' + f.key, about: f.description, group: 'Happened' }))];
    const write = () => {
        // whoever is sent on right behind an answer would not get to what follows from it
        const on = then.length && q.kind === 'choice' && q.post.match(/^\]\s*(->\s*[\w.]+)\s*$/),
          deep = q.kind === 'choice' ? indent + '    ' : indent;
        raw = ink.value = [writeLine(on ? { ...q, post: ']' } : q), ...then.map((t) => deep + t), ...(on ? [deep + on[1]] : [])].join('\n');
      },
      again = () => {
        write();
        sections.replaceChildren(...[conditions(), scenes(), follows()].filter(Boolean));
      },
      tag = (k, v) => {
        const i = q.tags.indexOf(tagOf(q, k)),
          t = v == null ? [] : [v ? `${k}: ${v}` : k];
        if (i >= 0) q.tags.splice(i, 1, ...t);
        else q.tags.push(...t);
        write();
      },
      choose = (name, options, value, change) => {
        const s = h(
          'select',
          { onchange: () => change(s.value) },
          options.map(([v, t]) => h('option', { value: v, selected: v === value }, t)),
        );
        return h('label', null, name, s);
      },
      words = h('textarea', { rows: Math.max(2, Math.ceil(q.text.length / 34)), value: q.text.replaceAll('\\#', '#'), spellcheck: true });
    words.oninput = () => {
      // the script is set with real apostrophes and dots; a # would begin a tag
      q.text = words.value
        .replace(/\s*\n\s*/g, ' ')
        .replace(/(?<!\\)#/g, '\\#')
        .replaceAll("'", '’')
        .replaceAll('...', '…');
      write();
    };
    // ---- everything that can be asked for, in groups
    const pick = (path, change, ok = () => true) => {
        const F = known().filter(ok),
          s = h(
            'select',
            { 'aria-label': 'What', onchange: () => change(s.value) },
            path ? null : h('option', { value: '' }, 'choose …'),
            [...new Set(F.map((f) => f.group))].map((g) =>
              h(
                'optgroup',
                { label: g },
                F.filter((f) => f.group === g).map((f) => h('option', { value: f.path, selected: f.path === path }, f.about)),
              ),
            ),
          );
        return s;
      },
      small = (options, value, change, label) => {
        const s = h(
          'select.op',
          { 'aria-label': label, onchange: () => change(s.value) },
          options.map(([v, t]) => h('option', { value: v, selected: v === value }, t)),
        );
        return s;
      },
      number = (value, change, label) =>
        h('input', { type: 'number', value, 'aria-label': label, onchange: (e) => (change(Math.round(+e.target.value) || 0), again()) }),
      gone = (f) => h('button.x', { 'aria-label': 'Take away', onclick: () => (f(), again()) }, '×'),
      isNumber = (p) => !!known().find((f) => f.path === p)?.number;
    // said or offered only if …
    const conditions = () => {
      const c = readTerms(q.cond),
        put = () => ((q.cond = writeTerms(c)), again()),
        start = (path) => ({ path, op: isNumber(path) ? '>=' : 'on', value: 1 }),
        box = h('fieldset', null, h('legend', null, q.kind === 'choice' ? 'This answer is only there if' : 'Only if'));
      if (!c)
        box.append(
          h(
            'div.term',
            null,
            h('code', null, q.cond),
            gone(() => (q.cond = '')),
          ),
        );
      else {
        c.terms.forEach((t, i) =>
          box.append(
            h(
              'div.term',
              null,
              pick(t.path, (p) => ((c.terms[i] = start(p)), put())),
              isNumber(t.path)
                ? [
                    small(
                      [
                        ['>=', 'at least'],
                        ['<', 'less than'],
                        ['==', 'exactly'],
                        ...(t.op === 'on' || t.op === 'off' ? [[t.op, t.op === 'on' ? 'not 0' : 'is 0']] : []),
                      ],
                      t.op,
                      (v) => (Object.assign(t, { op: v, value: t.value ?? 1 }), put()),
                      'How much',
                    ),
                    t.op === 'on' || t.op === 'off' ? null : number(t.value, (v) => ((t.value = v), (q.cond = writeTerms(c))), 'Number'),
                  ]
                : small(
                    [
                      ['on', 'yes'],
                      ['off', 'no'],
                    ],
                    t.op,
                    (v) => ((t.op = v), put()),
                    'Yes or no',
                  ),
              h('button.x', { 'aria-label': 'Take away', onclick: () => (c.terms.splice(i, 1), put()) }, '×'),
            ),
          ),
        );
        if (c.terms.length > 1)
          box.append(
            choose(
              'How many of them',
              [
                ['and', 'all of these'],
                ['or', 'one of these is enough'],
              ],
              c.mode,
              (v) => ((c.mode = v), put()),
            ),
          );
        const more = h(
          'button.link',
          {
            onclick: () =>
              more.replaceWith(
                h(
                  'div.term',
                  null,
                  pick('', (p) => p && (c.terms.push(start(p)), put())),
                ),
              ),
          },
          '+ Condition',
        );
        box.append(
          more,
          fresh(
            ({ path, one }) => {
              flags.push(one);
              c.terms.push(start(path));
              put();
            },
            '+ Condition that is new',
            true,
          ),
        );
      }
      return box;
    };
    // the picture first: # fx
    const scenes = () => {
      if (q.kind === 'choice') return null;
      const all = [...new Set(L.flatMap((x) => x.tags.filter((t) => t.startsWith('fx:')).map((t) => t.slice(3).trim())))].sort(),
        box = h('fieldset', null, h('legend', null, 'The picture plays first'));
      for (const t of q.tags.filter((t) => t.startsWith('fx:')))
        box.append(
          h(
            'div.term',
            null,
            h('code', null, t.slice(3).trim()),
            gone(() => q.tags.splice(q.tags.indexOf(t), 1)),
          ),
        );
      const add = h(
        'button.link',
        {
          onclick: () => {
            const s = h(
              'select',
              { 'aria-label': 'Scene', onchange: () => s.value && (q.tags.push('fx: ' + s.value), again()) },
              h('option', { value: '' }, 'choose …'),
              all.map((v) => h('option', { value: v }, v)),
            );
            add.replaceWith(h('div.term', null, s));
          },
        },
        '+ Scene',
      );
      box.append(add);
      return box;
    };
    // what the game remembers from here on
    const follows = () => {
      if (/->/.test(q.text)) return null; // it is somewhere else already
      const box = h('fieldset', null, h('legend', null, q.kind === 'choice' ? 'If the player says this' : 'After that')),
        PATH = { flag: 'flags.', count: 'counters.', like: 'characters.', var: '' },
        start = (path) => {
          const [root, id] = path.split('.');
          return root === 'flags'
            ? { kind: 'flag', key: id, value: true }
            : root === 'counters'
              ? { kind: 'count', key: id, value: 1 }
              : root === 'characters'
                ? { kind: 'like', key: id, value: 1 }
                : { kind: 'var', key: path, value: isNumber(path) ? 1 : true };
        };
      then.forEach((raw, i) => {
        const t = readThen(raw),
          put = (v) => ((then[i] = writeThen({ ...t, value: v })), again());
        box.append(
          h(
            'div.term',
            null,
            t
              ? [
                  pick(
                    PATH[t.kind] + t.key + (t.kind === 'like' ? '.relationship' : ''),
                    (p) => ((then[i] = writeThen(start(p))), again()),
                  ),
                  typeof t.value === 'boolean'
                    ? small(
                        [
                          ['true', 'yes'],
                          ['false', 'no'],
                        ],
                        String(t.value),
                        (v) => put(v === 'true'),
                        'Yes or no',
                      )
                    : [t.kind === 'var' ? '=' : 'by', number(t.value, (v) => (then[i] = writeThen({ ...t, value: v })), 'By how much')],
                ]
              : h('code', null, raw),
            gone(() => then.splice(i, 1)),
          ),
        );
      });
      const more = h(
          'button.link',
          {
            onclick: () =>
              more.replaceWith(
                h(
                  'div.term',
                  null,
                  pick('', (p) => p && (then.push(writeThen(start(p))), again())),
                ),
              ),
          },
          '+ Remember, count or like',
        ),
        add = (one) => {
          flags.push(one);
          then.push(`~ set_flag("${one.key}", true)`);
          again();
        };
      box.append(more);
      if (q.kind === 'choice' && !then.some((t) => t.startsWith('~ set_flag')))
        box.append(
          h(
            'button.link',
            { onclick: () => add({ key: keyFrom('said ' + q.text), description: `The player said “${q.text.replaceAll('\\#', '#')}”` }) },
            '+ Remember this answer',
          ),
        );
      box.append(fresh(({ one }) => add(one), '+ Remember something new', true));
      return box;
    };
    const sections = h('div', null, conditions(), scenes(), follows());

    const name = q.kind === 'choice' ? 'Answer' : q.kind === 'stage' && !q.who ? 'Stage direction' : 'Words',
      pair = (k) => (tagOf(q, k)?.split(':')[1] ?? '').trim();
    fields.replaceChildren(h('label', null, name, words), below ? '' : h('label', null, 'Note for Claude', note));
    if (q.kind === 'line') {
      const who = [...new Set([...L.map((x) => x.who).filter(Boolean), q.who])];
      fields.append(
        h(
          'div.two',
          null,
          choose(
            'Speaker',
            who.map((w) => [w, w]),
            q.who,
            (v) => ((q.who = v), write()),
          ),
          choose(
            'Voice',
            [
              ['', 'normal'],
              ['whisper', 'whisper'],
              ['shout', 'shout'],
            ],
            tagOf(q, 'shout') ? 'shout' : tagOf(q, 'whisper') ? 'whisper' : '',
            (v) => {
              q.tags = q.tags.filter((t) => t !== 'whisper' && t !== 'shout');
              if (v) q.tags.unshift(v);
              write();
            },
          ),
          choose('Mood', [['', 'follows the words'], ...[...MOODS].map((m) => [m, m])], pair('mood'), (v) => tag('mood', v || null)),
          choose('Pose', [['', 'as it is'], ...[...POSES].map((m) => [m, m])], pair('pose'), (v) => tag('pose', v || null)),
        ),
      );
    }
    fields.append(sections);
  };
  // null = there is a mistake in it, and nothing was kept
  const save = (lines) => {
    const text = source(file).split('\n'),
      had = text.join('\n');
    text.splice(below ? l.n : l.n - 1, below ? 0 : 1 + k, ...lines);
    const to = text.join('\n');
    if (to === had) return l.n;
    error.textContent = '';
    // new flags that the line still asks for
    const used = flags.filter((f) => lines.some((x) => x.includes(`"${f.key}"`) || x.includes(`"flags.${f.key}"`))),
      W = 'world/flags',
      world = used.reduce((t, f) => edits.declare(t, f), source(W));
    const { problems } = rewrite(script, { ...edits.changed(), [file]: to, [W]: world }),
      bad = problems.concat(strange(file, to));
    if (bad.length) return void (error.textContent = 'Not kept yet:\n' + bad.join('\n'));
    if ((used.length && !edits.put(W, base(W), world)) || !edits.put(file, base(file), to))
      return void (error.textContent = 'This browser keeps nothing (a private window?), so the change would be lost.');
    return below ? l.n + 1 : l.n;
  };
  const shut = () => (solo ? back() : (close(), draw())),
    done = (words) => {
      shut();
      toast(words);
    },
    before = source(file),
    last = () => outline(file)[(below ? l.n + 1 : l.n) - 1 + raw.split('\n').length - 1], // the last of these lines, once they are saved
    next = (raw) => {
      draw();
      const at = last();
      editor(file, { ...at, raw }, true);
    },
    deep = (at) => '    '.repeat(at.kind === 'choice' ? at.depth + 1 : at.depth),
    note = h('textarea', {
      rows: 2,
      value: below ? '' : edits.remark(file, l.n),
      placeholder: 'For example: funnier, and shorter',
      oninput: () => edits.remark(file, l.n, l.raw, note.value), // kept at once
    });
  close();
  sheet = h(
    'div.sheet',
    { role: 'dialog', tabIndex: -1, 'aria-label': below ? 'New line' : 'Change a line' },
    h(
      'div.bar',
      null,
      below ? `New line after ${l.n}` : `${file}.ink, line ${l.n}`,
      solo
        ? h(
            'button.link',
            {
              onclick: () => {
                solo = false;
                root.classList.remove('solo');
                close();
                draw();
                body.querySelector(`[data-n="${l.n}"]`)?.scrollIntoView({ block: 'center' });
              },
            },
            'Whole menu',
          )
        : null,
      h('button.x', { 'aria-label': 'Close', onclick: shut }, '×'),
    ),
    fields,
    h('details', { open: !WORDS.includes(l.kind) }, h('summary', null, 'As ink (more than one line is fine)'), ink),
    error,
    h(
      'div.acts.keep',
      null,
      h(
        'button.big.go',
        {
          onclick: () =>
            save(raw.split('\n')) &&
            done(
              source(file) !== before
                ? 'Kept. It is played from the next jump on.'
                : note.value.trim()
                  ? 'The note is kept for Claude.'
                  : 'Nothing changed.',
            ),
        },
        'Save',
      ),
      h(
        'button.big',
        {
          onclick: () => {
            const n = save(raw.split('\n'));
            if (n) jump(file, n);
          },
        },
        'Save and play',
      ),
    ),
    below
      ? null
      : h(
          'div.acts',
          null,
          h(
            'button.big',
            {
              onclick: () => {
                if (!save(raw.split('\n'))) return;
                // the same speaker, as deep as this line; what follows an answer hangs under it
                const at = last(),
                  who =
                    outline(file)
                      .slice(0, at.n)
                      .reverse()
                      .find((x) => x.who)?.who || 'News';
                next(`${deep(at)}${who}: …`);
              },
            },
            'Add a line below',
          ),
          l.kind === 'line' || l.kind === 'stage'
            ? h(
                'button.big',
                {
                  onclick: () => {
                    const { cond, who } = parseInk(raw.split('\n')[0])[0];
                    if (!cond)
                      return void (error.textContent = 'Give this line a condition first. Then it can have words for the other case.');
                    if (save(raw.split('\n'))) next(`${deep(last())}{${negate(cond)}: ${who ? who + ': ' : ''}…}`);
                  },
                },
                'Otherwise …',
              )
            : null,
          WORDS.includes(l.kind)
            ? h('button.big.bad', { onclick: () => save([]) && done('Line taken out. Undo it under Edits.') }, 'Delete')
            : null,
        ),
  );
  form(raw);
  root.append(sheet);
  // a phone would cover half of the game with its keyboard
  (solo ? sheet : sheet.querySelector('textarea'))?.focus({ preventScroll: true });
}
// what the compiler does not know: scenes that nobody plays, and speakers that nobody knows (they would become stage directions)
function strange(file, text) {
  const out = [],
    fx = (src) =>
      new Set(parseInk(src).flatMap((l) => l.tags.filter((t) => t.startsWith('fx:')).map((t) => t.slice(3).trim().split(' ')[0]))),
    known = fx(base(file)),
    names = new Set([...script.content.characters.map((c) => c.name.toLowerCase()), 'app', 'narrator', 'datenkrake']);
  for (const f of fx(text)) if (!known.has(f) && !(file === 'fence' && M.story.plays(f))) out.push(`There is no scene called “${f}”.`);
  // a question whose answers all have a condition may have none left, and the evening stands still
  const bare = (src) => {
    const S = new Set(),
      L = parseInk(src);
    L.forEach((l, i) => {
      if (l.kind !== 'choice') return;
      let all = true,
        first = l;
      const go = (d) => {
        for (
          let k = i + d;
          L[k] && L[k].kind !== 'knot' && !(L[k].kind === 'choice' && L[k].depth < l.depth) && !(L[k].gather && L[k].depth <= l.depth);
          k += d
        )
          if (L[k].kind === 'choice' && L[k].depth === l.depth) {
            all &&= !!L[k].cond;
            if (d < 0) first = L[k];
          }
      };
      go(1);
      go(-1);
      if (all && l.cond) S.add(first.text);
    });
    return S;
  };
  const had = bare(base(file));
  for (const t of bare(text)) if (!had.has(t)) out.push(`At “${t}” every answer has a condition. One must always be there.`);
  for (const l of parseInk(text)) if (l.who && !names.has(l.who.toLowerCase())) out.push(`Line ${l.n}: nobody is called “${l.who}”.`);
  return out;
}
const close = () => {
  sheet?.remove();
  sheet = null;
};

// ---- for Claude
function state() {
  const s = now.engine?.state,
    n = current(),
    Z = M.sleep,
    r = (x) => Math.round(x * 100) / 100,
    u = new URL(location.pathname, location.origin);
  if (n) u.search = `at=${now.file}:${n}`;
  let vars = {};
  try {
    vars = JSON.parse(now.engine.debug.save().state.ink[now.file]).variablesState;
  } catch {
    /* it has not begun */
  }
  return {
    link: decodeURIComponent(u.href),
    line: n ? `shleep/content/dialogue/${now.file}.ink:${n}` : null,
    script: n ? outline(now.file)[n - 1]?.raw.trim() : null,
    scene: now.scene || null,
    evening: M.story.round,
    saved: keep,
    sheep: { counted: Z.n, needed: Z.need, asleep: Z.asleep, sleepiness: r(Z.s) },
    playing: M.dream ? 'a dream' : M.day ? 'the day between two evenings' : M.room ? 'inside a place' : 'the meadow',
    view: { x: r(M.cx), y: r(M.cy), height: r(M.vh), screen: `${innerWidth}×${innerHeight}@${devicePixelRatio}` },
    pretended: edits.what(),
    flags: s?.progression.flags,
    counters: s?.progression.counters,
    ink: vars,
    changedLines: edits.list().length,
    warnings: now.engine?.debug.warnings().slice(-10),
    browser: navigator.userAgent,
    said: [...now.said],
  };
}
const stateText = ({ said, ...s }) =>
  `State of shleep:\n\`\`\`json\n${JSON.stringify(s, null, 2)}\n\`\`\`\nSaid last:\n${said.map((l) => '- ' + l).join('\n')}\n`;
// the way of the changed lines into the repository
function message(problems) {
  const p = edits.patch(),
    lost = edits.lost(),
    out = [];
  if (p)
    out.push(
      'I changed dialogue in the dev menu of shleep. Apply this patch to the repository exactly as it is (`git apply`; if it does not fit any more, make the same changes by hand), run `npm run level` in `shleep/`, which tests the script and builds it into the game, then commit and push. If a test fails because it quotes a line I changed, change the test.',
      '```diff\n' + p + '```',
    );
  if (edits.notes().length)
    out.push(
      `Notes on single lines of the dialogue${p ? ' (the numbers count once the patch is in)' : ''}. Do what they ask for in the voice of whoever speaks, keep the rest of the scene as it is, and show me old and new words side by side${p ? '' : '. Then run `npm run level` in `shleep/`, commit and push'}:`,
      edits
        .notes()
        .map((q) => `- \`shleep/content/dialogue/${q.file}.ink:${q.n}\`: \`${q.raw.trim()}\`\n  ${q.text.trim().replace(/\s*\n\s*/g, ' ')}`)
        .join('\n'),
    );
  if (lost.length)
    out.push(
      'These changes no longer fit the script. Find where they belong:',
      ...lost.map((l) => '```diff\n' + [...l.old.map((x) => '-' + x), ...l.now.map((x) => '+' + x)].join('\n') + '\n```'),
    );
  if (problems.length) out.push('Known mistakes in it, mend them:\n' + problems.map((x) => '- ' + x).join('\n'));
  if (edits.note().trim())
    out.push((out.length ? 'Also: ' : 'About the dialogue of shleep (shleep/content/dialogue/): ') + edits.note().trim());
  return out.join('\n\n') + '\n';
}

// ---- the whole
function draw(top = false) {
  const P = parts(),
    y = body?.scrollTop ?? 0,
    x = root.querySelector('.days')?.scrollLeft ?? 0,
    n = edits.list().length + edits.lost().length + edits.notes().length,
    w = Object.keys(edits.what()).length,
    n0 = current();
  part = P.find((p) => p.id === part?.id) || partAt(now.file, n0) || P.find((p) => p.id === String(keep.round)) || P[0];
  body = h('main', { role: 'tabpanel' }, TABS[tab][1](P).flat(3).filter(Boolean));
  root.replaceChildren(
    h(
      'header',
      null,
      h('h2', null, 'Dev menu'),
      h('span.here', null, n0 ? `now: ${now.file} ${n0}` : ''),
      h('button.x', { 'aria-label': 'Close', onclick: back }, '×'),
    ),
    h(
      'nav',
      { role: 'tablist' },
      Object.entries(TABS).map(([k, [name]]) =>
        h(
          'button',
          { role: 'tab', 'aria-selected': String(k === tab), onclick: () => ((tab = k), draw(true), seek()) },
          name,
          k === 'edits' && n ? h('i', null, String(n)) : null,
          k === 'what' && w ? h('i', null, String(w)) : null,
        ),
      ),
    ),
    body,
  );
  body.scrollTop = top ? 0 : y;
  const chips = root.querySelector('.days'),
    on = chips?.querySelector('.on');
  if (chips) chips.scrollLeft = x;
  if (on && (on.offsetLeft < x || on.offsetLeft + on.offsetWidth > x + chips.clientWidth)) chips.scrollLeft = on.offsetLeft - 60;
}
// to the line the game is at
const seek = () => body.querySelector('.now')?.scrollIntoView({ block: 'center' });

// line = [file, number in the script that is played]: only this line, over the game
export function open(level, line) {
  M = level;
  if (!root) {
    document.head.append(h('style', null, CSS));
    root = h('div', { id: 'dev', role: 'dialog', 'aria-label': 'Dev menu', hidden: true });
    document.body.append(root);
    // a phone's keyboard covers the lower half: the menu keeps to the rest
    const v = window.visualViewport,
      fit = () => {
        root.style.height = v.height < innerHeight - 80 ? v.height + 'px' : '';
        root.style.top = v.height < innerHeight - 80 ? v.offsetTop + 'px' : '';
        root.style.bottom = root.style.height && 'auto';
      };
    v?.addEventListener('resize', fit);
    v?.addEventListener('scroll', fit);
  }
  if (!root.hidden) return;
  M.halt = true; // the game waits
  root.hidden = false;
  part = null;
  close();
  solo = !!line;
  root.classList.toggle('solo', solo);
  if (line) {
    const [file, n] = line,
      at = edits.follow(now.script.content.ink[file], source(file), n);
    part = partAt(file, at);
    tab = 'tree';
    draw(true);
    return editor(file, outline(file)[at - 1]);
  }
  draw(true);
  seek();
  root.querySelector('nav [aria-selected=true]').focus({ preventScroll: true });
}
// Escape and ×: first the sheet, then the menu
export function back() {
  if (sheet && !solo) return close();
  close();
  root.hidden = true;
  M.halt = false;
}
