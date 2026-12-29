// How a mouth moves to words. speech(text) works out from the spelling which sounds are spoken, how long each lasts, which words carry
// weight and how the speaker feels about it. at(t) gives the mouth t seconds after the first sound; sheepmouth.js draws it.
//   sounds    English letters to mouth shapes: lips shut for m b p, on the teeth for f v, round for o w, spread for ee ...
//   words     small ones (the, of, is) are quick and hardly open the mouth, the others are stressed on one syllable, CAPITALS strongly;
//             "Oh", "Shhh" and "Baa" are held
//   feeling   each sentence has its own, from its words and marks, from how the sheep is, or from the script (# mood: worried)
// Nothing here knows about sound. A recording needs only two things: speech(text, { within: its length, fill: true }), and at() asked with
// the place where it plays instead of a clock.
import { clamp, lerp, smooth } from './util.js';

// a mouth: how far open 0..1, wide -1 (round) .. 1 (spread), teeth and tongue 0..1; and how long the sound lasts, in seconds
const SOUNDS = {
  '-': [0, 0, 0, 0, 0.075], // m b p
  f: [0.13, 0.1, 1, 0, 0.075], // f v
  l: [0.32, 0.1, 0, 1, 0.06], // l th
  t: [0.17, 0.2, 0.7, 0.5, 0.05], // t d n
  s: [0.13, 0.4, 1, 0, 0.075], // s z
  c: [0.24, -0.6, 0.9, 0, 0.085], // sh ch j
  k: [0.28, 0.05, 0, 0, 0.055], // k g h y
  r: [0.24, -0.5, 0, 0.3, 0.06],
  w: [0.16, -0.95, 0, 0, 0.07],
  a: [1, 0.1, 0, 0.3, 0.12], // father
  A: [0.78, 0.5, 0.4, 0.3, 0.11], // cat
  e: [0.55, 0.4, 0.4, 0.3, 0.095], // bed
  i: [0.34, 0.6, 0.6, 0.3, 0.08], // sit
  E: [0.27, 1, 0.9, 0.2, 0.11], // see
  o: [0.85, -0.6, 0, 0.2, 0.12], // dog
  u: [0.5, 0, 0, 0.3, 0.08], // but
  U: [0.3, -1, 0, 0, 0.11], // moon
};
const VOWEL = /[aAeiEouU]/;
// letters to sounds; the first one that fits is taken. "$" is the end of the word
const LETTERS = [
  [/tch|ch|sh|ti(?=on)|ci(?=ou|a)|j|dge?/y, 'c', (m) => m !== 'd' && m !== 'dg'],
  [/th/y, 'l'],
  [/ph|ff?|vv?/y, 'f'],
  [/igh|eigh/y, 'ai'],
  [/ough/y, 'o'],
  [/augh/y, 'o'],
  [/gh|h(?=$)/y, ''],
  [/^kn|^gn|nn?|dd?|tt?/y, 't'],
  [/^wr|rr?/y, 'r'],
  [/^wh|w(?=[aeiou])/y, 'w'],
  [/bb?|mm?|pp?/y, '-'],
  [/ll?/y, 'l'],
  [/qu/y, 'kw'],
  [/x/y, 'ks'],
  [/c(?=[eiy])|ss?|zz?/y, 's'],
  [/ck|cc?|kk?|gg?|h|^y/y, 'k'],
  [/e[ea]r?|ie(?=[^$])|ey(?=$)/y, 'E'],
  [/oo|ew|ue(?=$)|ui/y, 'U'],
  [/ou|ow(?=n|d|l)/y, 'aw'],
  [/oa|ow|o(?=$|[^aeiouy]es?$)|oe(?=$)/y, 'ow'],
  [/oi|oy/y, 'oi'],
  [/au|aw|al(?=[lk])/y, 'o'],
  [/ai|ay|a(?=[^aeiouywx]e[sd]?$)/y, 'ei'],
  [/ar/y, 'ar'],
  [/aa+/y, 'aa'],
  [/i(?=[^aeiouy]e[sd]?$)|i(?=nd$)|y(?=$)|ie(?=$)/y, 'ai', (m, s, i) => m !== 'y' || !/[aeiou]/.test(s.slice(0, i))],
  [/y(?=$)/y, 'E'],
  [/u(?=[^aeiouy]e[sd]?$)/y, 'U'],
  [/e(?=s?$)/y, '', (m, s, i) => /[aeiouy]/.test(s.slice(0, i))],
  [/e(?=d$)/y, '', (m, s, i) => /[aeiouy]/.test(s.slice(0, i)) && !/[td]/.test(s[i - 1])],
  [/e(?=$)/y, 'E'],
  [/[ei]r|ur/y, 'ur'],
  [/a/y, 'A'],
  [/e/y, 'e'],
  [/[iy]/y, 'i'],
  [/o/y, 'o'],
  [/u/y, 'u'],
  [/w/y, 'w'],
];
// spelled one way, spoken another
const ODD = {
  the: 'lu', a: 'u', i: 'ai', im: 'ai-', ill: 'ail', id: 'ait', you: 'kU', your: 'kor', youre: 'kor', youll: 'kUl', who: 'kU', what: 'wut', whats: 'wuts', one: 'wut',
  ones: 'wuts', once: 'wuts', of: 'uf', was: 'wus', are: 'ar', were: 'wEr', well: 'wel', have: 'kAf', said: 'set', says: 'ses', they: 'lei', there: 'ler',
  their: 'ler', where: 'wer', our: 'awr', to: 'tU', do: 'tU', dont: 'towt', two: 'tU', some: 'su-', something: 'su-lik', come: 'ku-', gone: 'kot',
  is: 'is', his: 'kis', he: 'kE', she: 'cE', we: 'wE', me: '-E', be: '-E', very: 'ferE', any: 'etE', anyone: 'etEwut', many: '-etE', everybody: 'efrE-otE',
  everyone: 'efrEwut', nobody: 'tow-otE', somebody: 'su-otE', again: 'uket', people: 'pE-l', know: 'tow', eye: 'ai', give: 'kif', live: 'lif', love: 'luf',
  lost: 'lost', lead: 'lEt', always: 'olweis', never: 'tefur', over: 'owfur', only: 'owtlE', client: 'klaiut', isnt: 'isut', wont: 'wowt', hello: 'kelow',
  newton: 'tUtut', benjamin: '-etcu-it', wooly: 'wUlE', tomorrow: 'tu-orow', promise: 'pro-is', arrive: 'uraif', listen: 'lisut', fence: 'fets', bigger: '-ikur',
  meadow: '-etow', sorry: 'sorE', worried: 'wurEt', carry: 'kArE', bells: '-els', fishing: 'ficik', busy: '-isE', idea: 'aitEu', oh: 'ow', wow: 'waw', ow: 'aw', hey: 'kei',
  yes: 'kes', would: 'wut', could: 'kut', should: 'cut', course: 'kors', nothing: 'tulik', away: 'uwei', break: '-reik', half: 'kaf', no: 'tow', so: 'sow', go: 'kow', off: 'of', both: '-owl', most: '-owst', nose: 'tows', sees: 'sEs', now: 'taw', how: 'kaw', down: 'tawt', cant: 'kAt',
};
for (const k in ODD) ODD[k] = ODD[k].replaceAll('p', '-');
const DIGITS = 'zero one two three four five six seven eight nine'.split(' ');
// words that nobody stresses
const SMALL = new Set(
  ('a an the of to in on at by for from with as and or but if so than that this these those it its i im id ill you your youre youll he him his she her we us our well they ' +
    'them their me my is isnt are arent was were be been am do does did have has had can could will would shall should may might must just there what who').split(' '),
);
const HELD = /^(sh+|ba+|m+h*|h+m+|oh+|ah+|o+w|wow|hey|psst)$/;
// how a word feels, -1 .. 1
const FEEL = new Map(
  Object.entries({
    0.9: 'thank thanks wonderful wow love great hooray happy found fishing',
    0.6: 'good hello hey soft promise friend friends snacks came sleep together',
    '-0.5': 'shh quiet damp wet late busy never nobody only nothing scare hard yesterday strange clone wrong sick alone',
    '-0.9': 'missing gone lost sorry worried problem sad afraid cry bad hurt dark',
  }).flatMap(([v, w]) => w.split(' ').map((k) => [k, +v])),
);
// # mood in the script: the whole face. feel: the mouth, -1 .. 1; ears: how much lower they hang; wide: how much larger the eyes are;
// lids: how far they hang, 0 .. 1, also one by one [left, right]; cock: the head leans to the side; slant: so does the mouth; shiver: it
// trembles; pose: what the front legs do meanwhile, if the sheep stands on its hind feet (POSES); lively: how much further than usual the mouth opens and the head nods. The names are also in shleep/src/engine/validation/validateContent.ts, which finds misspelled ones
export const MOODS = {
  happy: { feel: 0.9, ears: -0.3, wide: 0.06, lids: 0 },
  excited: { feel: 1, ears: -0.5, wide: 0.2, lids: 0, lively: 1.35, pose: 'up' },
  calm: { feel: 0.15, ears: 0, wide: 0, lids: 0 },
  worried: { feel: -0.6, ears: 0.22, wide: 0.17, lids: 0 },
  sad: { feel: -0.9, ears: 0.5, wide: 0, lids: 0.6, pose: 'down' },
  cross: { feel: -0.75, ears: -0.15, wide: 0, lids: 0.6, pose: 'hips' },
  skeptical: { feel: -0.45, ears: 0.05, wide: 0.05, lids: [0.6, 0], cock: 0.09, slant: 0.2, pose: 'crossed' },
  afraid: { feel: -1, ears: 0.62, wide: 0.24, lids: 0, shiver: 1, lively: 0.85, pose: 'together' },
};
// # pose in the script: the front legs of a sheep that stands on its hind feet (StandingSheep in sheepround.js), as [left, right] on the
// screen. Each is the elbow and the hoof, [outward, up, toward us] in units of the sheep; the shoulder stays where it is. The coat reaches
// 160 to the side and 180 forward at the height of 246, the chin is at 250. On an upright phone the right one is often outside the picture:
// whatever only one leg does is done by the left. sway: it swings [how far, how fast]
const GLASS = { elbow: [158, 212, 190], hoof: [160, 318, 285] }, // both hooves on the screen, as it has come
  HANGS = { elbow: [215, 175, 110], hoof: [142, 92, 125] },
  HIP = { elbow: [282, 208, 60], hoof: [140, 134, 122] };
export const POSES = {
  glass: [GLASS, GLASS],
  down: [HANGS, HANGS],
  crossed: [
    { elbow: [205, 142, 250], hoof: [-78, 216, 244] },
    { elbow: [205, 150, 220], hoof: [-70, 188, 212] },
  ],
  hip: [HIP, HANGS],
  hips: [HIP, HIP],
  together: [
    { elbow: [205, 115, 235], hoof: [19, 226, 275] },
    { elbow: [205, 115, 235], hoof: [19, 226, 275] },
  ],
  up: [
    { elbow: [218, 200, 150], hoof: [176, 392, 200] },
    { elbow: [218, 200, 150], hoof: [176, 392, 200] },
  ],
  shrug: [
    { elbow: [195, 90, 200], hoof: [218, 212, 235] },
    { elbow: [195, 90, 200], hoof: [218, 212, 235] },
  ],
  think: [
    { elbow: [195, 70, 270], hoof: [30, 248, 300] },
    { elbow: [205, 132, 220], hoof: [-70, 166, 208] },
  ],
  wave: [{ elbow: [212, 200, 170], hoof: [176, 345, 235], sway: [22, 10] }, GLASS],
};
const NOT = /^(not|no|never|nobody|nothing|isnt|dont|wont|cant)$/;

export function sounds(word) {
  if (word in ODD) return ODD[word];
  if (/^sh+$/.test(word)) return 'c';
  if (/^(m+h*|h+m+)$/.test(word)) return '-';
  let s = '';
  for (let i = 0; i < word.length; ) {
    let n = 0;
    for (const [re, out, ok] of LETTERS) {
      re.lastIndex = i;
      const m = re.exec(word);
      if (!m || (ok && !ok(m[0], word, i))) continue;
      s += out;
      n = m[0].length;
      break;
    }
    if (!n) s += i & 1 ? 'a' : 't'; // a letter we don't know, as in a name: something is spoken all the same
    i += n || 1;
  }
  return s;
}
// which vowel of a word is stressed
const stressed = (word, n) => (n > 1 && /^(a(?=[bglrsw][a-z]{3})|be(?=[a-mo-z])|re(?=[a-z]{4})|to(?=[dmn][a-z]{2})|hel|ex|un)/.test(word) ? 1 : 0);

// within: seconds there are for it. fill: it must last as long as that, not only fit in. mood: a word of MOODS, or a number (only for the mouth), when it is
// known better than the words can tell. base: how the sheep feels anyway, -1 .. 1
export function speech(text, { whisper = false, shout = false, within = Infinity, fill = false, mood = null, base = 0 } = {}) {
  const told = typeof mood === 'number' ? mood : MOODS[mood]?.feel,
    keys = [], // { t, m: [open, wide, teeth, tongue], smile }
    nods = [], // [t, how strong]
    volume = (whisper ? 0.62 : shout ? 1.3 : 1) * (MOODS[mood]?.lively ?? 1);
  let t = 0.06,
    last = base; // a feeling goes on a little into the next sentence
  const plain = (w) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  // too quiet for us, but somebody mumbles
  const sentences = (text || 'wum lumo bum').normalize('NFD').replace(/\p{M}/gu, '').match(/[^.!?…]*[.!?…]*/gu).filter(Boolean);
  for (const sentence of sentences) {
    const words = sentence.match(/[\p{L}\p{N}’']+|[,;:–—…]|[.!?]+/gu) || [],
      end = /[.!?…]*$/.exec(sentence.trim())[0],
      asks = end.includes('?'),
      cries = end.includes('!');
    let feel = 0,
      flip = false;
    for (const w of words) {
      const p = plain(w).replace(/^sh+$/, 'shh'),
        f = FEEL.get(p) || 0;
      feel += flip ? -f * (f > 0 ? 1 : 0.3) : f; // "not good", "not lost"
      flip = NOT.test(p) || (flip && SMALL.has(p));
    }
    feel = told ?? clamp(feel + last * 0.5, -1, 1);
    last = feel;
    // neither glad nor sad, a speaking mouth is nearly level. Fright and joy open it further, sorrow less
    const smile = clamp(0.5 + 0.8 * feel + (asks ? 0.12 : 0), -0.6, 1.25),
      force = volume * (1 + (cries ? 0.15 * (1 + Math.abs(feel)) : feel < 0 ? 0.15 * feel : 0.1 * feel)),
      spoken = words.map(plain),
      main = spoken.findLastIndex((w) => w && !SMALL.has(w)); // the word the sentence leads to
    let heavy = 0;
    words.forEach((raw, i) => {
      if (/^[,;:–—…]$/.test(raw) || /^[.!?]/.test(raw)) {
        if (/[.!?…]/.test(raw[0]) && !keys.length && raw !== '…') return;
        const rest = raw === '…' ? 0.45 : raw === ',' ? 0.15 : /[.!?]/.test(raw[0]) ? 0.3 : 0.2;
        keys.push({ t: t + 0.05, m: [0.02, 0, 0, 0], smile }, { t: t + rest - 0.04, m: [0.02, 0, 0, 0], smile });
        t += rest;
        return;
      }
      const w = spoken[i],
        held = HELD.test(w),
        loud = raw.length > 1 && /\p{Lu}{2}/u.test(raw),
        small = SMALL.has(w) && !loud,
        weight = loud ? 1.3 : held ? 1.1 : small ? 0.6 : i === main ? 1.12 : NOT.test(w) ? 1.08 : 1,
        s = /^\p{N}+$/u.test(w) ? [...w].map((d) => sounds(DIGITS[+d] || 'one')).join('') : sounds(w),
        vowels = [...s].filter((c) => VOWEL.test(c)).length,
        on = small ? -1 : stressed(w, vowels);
      let v = -1,
        inside = false;
      for (let j = 0; j < s.length; j++) {
        const [open, wide, teeth, tongue, time] = SOUNDS[s[j]],
          vowel = VOWEL.test(s[j]);
        if (vowel && !inside) v++;
        inside = vowel;
        const beat = vowel && v === on,
          k = vowel ? weight * (beat || small ? 1 : 0.72) : 1;
        let d = time * (vowel ? 0.6 + 0.5 * k : small ? 0.85 : 1);
        if (held) d = Math.max(d, (vowel ? 0.2 : s.length > 1 ? 0.07 : 0.5) * (0.7 + 0.15 * w.length)) * (shout ? 1.25 : 1);
        if (i === main && j >= s.length - 2) d *= 1.3; // the end of a sentence is drawn out
        const m = [clamp(open * (vowel ? k : 1) * (open ? force : 0), 0, 1.35), wide * (whisper ? 0.8 : 1), teeth, tongue];
        if (d > 0.17) keys.push({ t: t + 0.06, m, smile }, { t: t + d - 0.07, m, smile });
        else keys.push({ t: t + d / 2, m, smile });
        if (beat && (loud || i === main || t - heavy > 0.5)) {
          nods.push([t + d / 2, clamp((weight - 0.45) * force, 0.2, 1.3)]);
          heavy = t;
        }
        t += d;
      }
      t += 0.012;
    });
    if (asks && main >= 0) nods.push([t - 0.12, -0.8]); // a question lifts the head
  }
  // it is spoken faster if there is little time
  const own = t + 0.08,
    pace = fill ? within / own : Math.min(1, within / own),
    length = own * pace;
  for (const k of keys) k.t *= pace;
  for (const n of nods) n[0] *= pace;
  const still = { m: [0, 0, 0, 0], smile: keys[0]?.smile ?? 1 };
  keys.unshift({ t: 0, ...still });
  keys.push({ ...still, t: length, smile: keys.at(-1).smile });
  return {
    length,
    face: MOODS[mood] || null,
    keys,
    at(time) {
      let i = 1;
      while (i < keys.length - 1 && keys[i].t < time) i++;
      const a = keys[i - 1],
        b = keys[i],
        k = smooth(a.t, Math.max(b.t, a.t + 1e-4), time),
        [open, wide, teeth, tongue] = a.m.map((v, n) => lerp(v, b.m[n], k));
      let nod = 0;
      for (const [at, f] of nods) nod += f * Math.exp(-(((time - at) / 0.1) ** 2));
      return { open, wide, teeth, tongue, smile: lerp(a.smile, b.smile, k), nod: clamp(nod, -1, 1.3) };
    },
  };
}
