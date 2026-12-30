// Lines of the script that were changed in the game (menu.js). They stay in this browser until they are part of the game itself; the way there
// is a patch that is given to Claude. For every script: base = the file as the game has it, text = as it is wanted.
const KEY = 'shleep-dev',
  NEAR = 12; // lines
let data = { files: {}, note: '', lost: [] };
export const any = () => {
  try {
    return !!localStorage.getItem(KEY);
  } catch {
    return false;
  }
};
try {
  data = { ...data, ...JSON.parse(localStorage.getItem(KEY)) };
} catch {
  /* nothing kept, or nowhere to keep it */
}
// false = there is nowhere to keep it
const keep = () => {
  try {
    if (Object.keys(data.files).length || data.note || data.lost.length) localStorage.setItem(KEY, JSON.stringify(data));
    else localStorage.removeItem(KEY);
    return true;
  } catch {
    return false;
  }
};

// what changed between two files, line by line: [{ a, old, b, now }]; a, b = where, counted from 0
export function hunks(from, to) {
  const A = from.split('\n'),
    B = to.split('\n');
  let s = 0,
    e = 0;
  while (s < A.length && s < B.length && A[s] === B[s]) s++;
  while (e < A.length - s && e < B.length - s && A[A.length - 1 - e] === B[B.length - 1 - e]) e++;
  const n = A.length - s - e,
    m = B.length - s - e,
    L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1)); // the longest common part from here on
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--) L[i][j] = A[s + i] === B[s + j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = [];
  let i = 0,
    j = 0,
    h = null;
  while (i < n || j < m) {
    if (i < n && j < m && A[s + i] === B[s + j]) {
      h = null;
      i++;
      j++;
      continue;
    }
    if (!h) out.push((h = { a: s + i, old: [], b: s + j, now: [] }));
    if (j >= m || (i < n && L[i + 1][j] >= L[i][j + 1])) h.old.push(A[s + i++]);
    else h.now.push(B[s + j++]);
  }
  return out;
}
// line n (from 1) of the one file, in the other one
export function follow(from, to, n) {
  let by = 0;
  for (const h of hunks(from, to)) {
    if (h.a + h.old.length < n) by = h.b + h.now.length - h.a - h.old.length;
    else if (h.a < n) return h.b + Math.max(1, Math.min(h.now.length, n - h.a));
  }
  return n + by;
}

export const text = (file, base) => data.files[file]?.text ?? base;
export const changed = () => Object.fromEntries(Object.entries(data.files).map(([f, { text }]) => [f, text]));
export const list = () => Object.entries(data.files).flatMap(([file, { base, text }]) => hunks(base, text).map((h) => ({ file, ...h })));
export const lost = () => data.lost;
export const note = (s) => {
  if (s == null) return data.note;
  data.note = s;
  return keep();
};
export function put(file, base, text) {
  if (!text.endsWith('\n')) text += '\n';
  if (text === base) delete data.files[file];
  else data.files[file] = { base, text };
  return keep();
}
// one change taken back; null = all of them
export function undo(h) {
  if (!h) data = { files: {}, note: '', lost: [] };
  else if (!h.file) data.lost = data.lost.filter((l) => l !== h);
  else {
    const f = data.files[h.file],
      L = f.text.split('\n');
    L.splice(h.b, h.now.length, ...h.old);
    return put(h.file, f.base, L.join('\n'));
  }
  return keep();
}

// the game has a newer script than the one the lines were changed in: what is in it by now is done, the rest is changed once more
export function catchUp(ink) {
  for (const [file, { base, text }] of Object.entries(data.files)) {
    const fresh = ink[file];
    if (fresh == null || fresh === base) continue;
    const L = fresh.split('\n'),
      B = base.split('\n');
    let by = 0;
    for (const h of hunks(base, text)) {
      const before = h.a ? [B[h.a - 1]] : [],
        after = h.a + h.old.length < B.length ? [B[h.a + h.old.length]] : [];
      // the place where these lines stand, close to where they should be by now: some lines come in every evening
      const goal = follow(base, fresh, h.a + 1) - 1 + by,
        find = (lines) => {
          let best = -1;
          for (let i = Math.max(0, goal - NEAR); i <= Math.min(L.length - lines.length, goal + NEAR); i++)
            if (lines.every((l, k) => L[i + k] === l) && (best < 0 || Math.abs(i - goal) < Math.abs(best - goal))) best = i;
          return best;
        };
      // with both its neighbours, then with one of them; a line of its own only if it is longer than that
      const seek = (mid) => {
        for (const [p, q] of [
          [before, after],
          [before, []],
          [[], after],
        ]) {
          const i = find([...p, ...mid, ...q]);
          if (i >= 0 && (mid.length || (p.length && q.length))) return i + p.length;
        }
        return mid.join('').length > 12 ? find(mid) : -1;
      };
      const own = h.now.join('').length > 12; // a line that can hardly stand there by chance
      if (own && seek(h.now) >= 0) continue; // it is in there already
      let i = find([...before, ...h.old, ...after]);
      if (i >= 0) i += before.length;
      else if (!own && seek(h.now) >= 0) continue;
      else i = seek(h.old);
      if (i < 0) {
        data.lost.push({ old: h.old, now: h.now, name: file });
        continue;
      }
      L.splice(i, h.old.length, ...h.now);
      by += h.now.length - h.old.length;
    }
    put(file, fresh, L.join('\n'));
  }
}

// all changes as a patch for `git apply`
export function patch() {
  let out = '';
  for (const [file, { base, text }] of Object.entries(data.files)) {
    const A = base.split('\n'),
      path = `shleep/content/dialogue/${file}.ink`,
      groups = [];
    for (const h of hunks(base, text)) {
      const g = groups.at(-1),
        last = g?.at(-1);
      if (last && h.a - last.a - last.old.length <= 6) g.push(h);
      else groups.push([h]);
    }
    out += `--- a/${path}\n+++ b/${path}\n`;
    for (const g of groups) {
      const from = Math.max(0, g[0].a - 3),
        z = g.at(-1),
        to = Math.min(A.length, z.a + z.old.length + 3),
        lines = [];
      let i = from,
        plus = 0;
      for (const h of g) {
        while (i < h.a) lines.push(' ' + A[i++]);
        for (const l of h.old) lines.push('-' + l);
        for (const l of h.now) lines.push('+' + l);
        i += h.old.length;
        plus += h.now.length - h.old.length;
      }
      while (i < to) lines.push(' ' + A[i++]);
      if (to === A.length && A.at(-1) === '') lines.pop(); // the end of the last line is not a line
      const n = to - from - (to === A.length && A.at(-1) === '' ? 1 : 0);
      out += `@@ -${from + 1},${n} +${from + 1 + g[0].b - g[0].a},${n + plus} @@\n${lines.join('\n')}\n`;
    }
  }
  return out;
}
