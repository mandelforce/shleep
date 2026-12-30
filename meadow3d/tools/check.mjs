// Looks at the level the way a player would and compares it with the pictures in tools/check/: did anything change that
// should not have? It also keeps an eye on the weight of the scene (budget below).
//   node tools/check.mjs            compare; exit code 1 if a view differs, an error shows up or a budget is broken
//   node tools/check.mjs --update   take the pictures anew after a change that is meant to be seen
//   node tools/check.mjs oak mill   only these views
// It serves meadow3d/ itself (ROOT=dist: the built one). Needs Playwright; CHROME (path of a browser) can be set. Differences land in tools/check/out/.
import { createRequire } from 'module';
import { createServer } from 'http';
import { readFile, writeFile, mkdir } from 'fs/promises';
import { extname, join, normalize, resolve, sep } from 'path';
import { fileURLToPath } from 'url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = process.env.ROOT ? resolve(process.env.ROOT) : fileURLToPath(new URL('..', import.meta.url)),
  REF = fileURLToPath(new URL('check', import.meta.url)),
  OUT = join(REF, 'out');
const WIDE = { width: 800, height: 450 },
  PHONE = { width: 390, height: 844 };
// half asleep, and two sheep with presents
const sleepy = () => {
  M.dressUp(M.living[1], 'hat:plum:stars');
  M.dressUp(M.living[1], 'scarf:ember');
  M.dressUp(M.living[2], 'hat:moss:stripes');
  for (let t = 1; t < 5; t += 0.1) {
    M.sleep.s = M.sleep.goal = 0.75;
    M.sleep.since = M.sleep.blink = 0;
    M.frame(t, 0.1);
  }
};
// the geese in front of the moon
const geese = () => {
  M.moonS = { x: 0.45, y: 0.24 };
  M.birds.wait = 0;
  M.birds.p = 0.47;
  M.birds.flock.forEach((o, i) => (o.f = i * 2.4));
  for (let t = 1; t < 2; t += 0.1) M.frame(t, 0.1);
};
// the first dream: all is calm, the chair waits
const dream = async () => {
  await document.fonts.load('600 60px Fredoka');
  M.sleep.deep = 8.5;
  M.sleep.shut = M.sleep.s = M.sleep.goal = 1;
  await M.startDream();
  for (let t = 0; t < 5; t += 0.1) M.frame(t, 0.1);
};
// the second dream: a thing from home, almost sharp; and the sheep in the mist
const mist = async () => {
  await document.fonts.load('600 60px Fredoka');
  M.sleep.deep = 8.5;
  M.sleep.shut = M.sleep.s = M.sleep.goal = 1;
  await M.startDream('mist');
  for (let t = 0; t < 3.7; t += 0.1) {
    if (t > 2.6 && t < 2.7) M.dream.key();
    M.frame(t, 0.1);
  }
};
const stray = async () => {
  await document.fonts.load('600 60px Fredoka');
  M.sleep.deep = 8.5;
  M.sleep.shut = M.sleep.s = M.sleep.goal = 1;
  await M.startDream('mist');
  for (let t = 0; t < 18.4; t += 0.1) M.frame(t, 0.1);
};
// the third dream: the ball is on its way to the player; and the arms round the moon
const ball = async () => {
  await document.fonts.load('600 60px Fredoka');
  M.sleep.deep = 8.5;
  M.sleep.shut = M.sleep.s = M.sleep.goal = 1;
  await M.startDream('ball');
  for (let t = 0; t < 4.3; t += 0.1) M.frame(t, 0.1);
};
const moon = async () => {
  await document.fonts.load('600 60px Fredoka');
  M.sleep.deep = 8.5;
  M.sleep.shut = M.sleep.s = M.sleep.goal = 1;
  await M.startDream('ball');
  for (let t = 0; t < 40 && !(M.dream.T > M.dream.lost + 10.7); t += 0.1) M.frame(t, 0.1);
};
// the player has taken the chair
const atWork = async () => {
  await document.fonts.load('600 60px Fredoka');
  M.sleep.deep = 8.5;
  M.sleep.shut = M.sleep.s = M.sleep.goal = 1;
  await M.startDream();
  for (let t = 0; t < 7; t += 0.1) {
    if (t > 3 && t < 3.1) M.dream.sit();
    M.frame(t, 0.1);
  }
};
// the last sheet has been stamped
const later = async () => {
  await document.fonts.load('600 60px Fredoka');
  M.sleep.deep = 8.5;
  M.sleep.shut = M.sleep.s = M.sleep.goal = 1;
  await M.startDream();
  for (let t = 0; t < 40 && !(M.dream.T > M.dream.put + 1.2); t += 0.1) {
    if (t > 3 && t < 3.1) M.dream.sit();
    M.frame(t, 0.1);
  }
};
// the fourth dream: the house goes by; and the drawing on the pane, after the damp sheep has gone
const ride = async (upTo) => {
  await document.fonts.load('600 60px Fredoka');
  M.sleep.deep = 8.5;
  M.sleep.shut = M.sleep.s = M.sleep.goal = 1;
  await M.startDream('train');
  const D = M.dream;
  D.show = () => true; // only the last picture is needed
  for (let t = 0; t < 60 && !(upTo ? D.T > upTo : D.T > D.stop + 9.6); t += 0.05) M.frame(t, 0.05);
  delete D.show;
  M.frame(60, 0.01);
};
// the fifth dream: bubbles, and one of the sheep has just been tapped; and the tentacle, just before it touches
const bubbles = async (upTo) => {
  M.sleep.deep = 8.5;
  M.sleep.shut = M.sleep.s = M.sleep.goal = 1;
  await M.startDream('bubble');
  const D = M.dream;
  D.show = () => true; // only the last picture is needed
  for (let t = 0, hit; t < 60 && !(upTo ? D.T > upTo : D.T > D.end + 5.3); t += 0.05) {
    M.frame(t, 0.05);
    if (upTo && !hit && D.T > upTo - 0.9) {
      hit = true;
      D.pop(D.things.filter((o) => o.kind === 'sheep' && o.state === 'float').sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))[0]);
    }
  }
  delete D.show;
  M.frame(60, 0.01);
};
// the fourth evening: the five under the oak, each doing what it does best
const search = async () => {
  const S = M.story;
  S.round = 4;
  S.fetch();
  await S.more;
  for (const _ of S.empty()) M.frame(1, 0.05);
  S.mind();
  M.cx = 560;
  for (let t = 1; t < 4; t += 0.1) M.frame(t, 0.1);
};
// the fifth evening: the koi and its last bubble; and Wooly on its way over the fence
const pushed = async (atPond = false) => {
  const S = M.story,
    { render } = M.renderer;
  S.round = 5;
  S.fetch();
  await S.more;
  S.due = 0;
  let t = 1;
  const play = (scene, until = () => false) => {
    S.run = scene;
    S.wait = 0;
    for (let i = 0; i < 900 && S.run && !until(); i++) M.frame((t += 0.05), 0.05);
  };
  M.renderer.render = () => {}; // only the last picture is needed
  play(S.atPond(10));
  if (atPond) {
    play(S.hearPond());
    play(S.bellOff());
    play(S.goQuiet());
    play(S.bubble('dark'));
  } else {
    play(S.toFence());
    M.gate.toggle();
    document.head.insertAdjacentHTML('beforeend', '<style>.tok{display:none!important}</style>'); // the z goes by real time, not by frames
    play(S.pushWooly(), () => S.five[3].act.up > 150);
  }
  M.renderer.render = render;
  M.frame(t, 0.01);
};
// the sixth evening: Wooly with the balloons on the hill, on its way up; and the light over the sea
const flown = async (atSea = false) => {
  const S = M.story,
    { render } = M.renderer;
  S.round = 6;
  S.fetch();
  await S.more;
  S.due = 0;
  let t = 1;
  const play = (scene, until = () => false) => {
    S.run = scene;
    S.wait = 0;
    for (let i = 0; i < 900 && S.run && !until(); i++) {
      M.frame((t += 0.05), 0.05);
      if (i % 8 === 0) S.picking?.();
    }
  };
  M.renderer.render = () => {}; // only the last picture is needed
  play(S.onHill(10));
  play(S.hearHill());
  play(S.cartComes());
  play(S.hats());
  for (let i = 0; i < 2; i++) play(S.giveBalloon());
  play(S.showCap());
  play(S.guardCap());
  play(S.lastBalloon());
  if (atSea) {
    play(S.lampOn());
    play(S.overSea(), () => M.kraken.only === 'boat' && Math.abs(M.cx + 6330) < 60);
  } else play(S.floatUp(), () => S.flight?.h > 45);
  // the place is a new one: wait for its pictures, and until those of the old one are gone
  for (let i = 0; i < 200 && (i < 60 || M.queue.length || M.run?.length); i++) {
    M.frame(t, 0.001);
    await new Promise((ok) => setTimeout(ok, 30));
  }
  M.renderer.render = render;
  M.frame(t, 0.01);
};
// the day between two evenings: the sun on its way; and late in the evening the app
const noon = async () => {
  await document.fonts.load('600 60px Fredoka');
  M.lift = 760;
  M.sleep.deep = 9;
  M.sleep.shut = M.sleep.s = M.sleep.goal = 1;
  await M.startDay({ text: 'Your sheep are ready.', at: '10:47 pm' }, () => {});
  for (let t = 0; t < 4.5; t += 0.1) M.frame(t, 0.1);
};
const push = async () => {
  await document.fonts.load('600 60px Fredoka');
  M.lift = 760;
  M.sleep.deep = 9;
  M.sleep.shut = M.sleep.s = M.sleep.goal = 1;
  await M.startDay({ text: 'Your sheep are ready.', at: '10:47 pm' }, () => {});
  document.head.insertAdjacentHTML('beforeend', '<style>#day *{animation:none!important}</style>');
  for (let t = 0; t < 16; t += 0.1) M.frame(t, 0.1);
  await Promise.all([...document.querySelectorAll('#day img')].map((i) => i.decode()));
  M.frame(16, 0.01);
};
const VIEWS = {
  fence: ['view=fence'],
  pond: ['view=pond'],
  oak: ['view=oak'],
  village: ['view=village'],
  wood: ['view=wood'],
  clearing: ['view=clearing'],
  stream: ['view=stream'],
  bay: ['view=bay'],
  kraken: ['view=kraken'],
  top: ['view=top'],
  all: ['view=all'],
  phone: ['', PHONE],
  'phone-wood': ['view=wood', PHONE],
  mill: ['view=fence', WIDE, 'mill'],
  light: ['view=bay', WIDE, 'light'],
  shop: ['view=top', WIDE, 'shop'],
  cave: ['view=fall', WIDE, 'cave'],
  air: ['view=top', WIDE, 'air'],
  geese: ['view=pond', WIDE, null, geese],
  sleepy: ['view=fence', WIDE, null, sleepy],
  search: ['view=fence', WIDE, null, search],
  koi: ['view=pond', PHONE, null, pushed, true],
  pushed: ['view=fence', WIDE, null, pushed],
  balloons: ['view=bay', WIDE, null, flown],
  beam: ['view=bay', PHONE, null, flown, true],
  dream: ['view=fence', WIDE, null, dream],
  'phone-dream': ['view=fence', PHONE, null, dream],
  'dream-work': ['view=fence', WIDE, null, atWork],
  'dream-later': ['view=fence', PHONE, null, later],
  'dream-mist': ['view=fence', PHONE, null, mist],
  'dream-stray': ['view=fence', WIDE, null, stray],
  'dream-ball': ['view=fence', PHONE, null, ball],
  'dream-moon': ['view=fence', WIDE, null, moon],
  'dream-train': ['view=fence', WIDE, null, ride, 15],
  'dream-window': ['view=fence', PHONE, null, ride],
  'dream-bubble': ['view=fence', WIDE, null, bubbles, 11],
  'dream-arm': ['view=fence', PHONE, null, bubbles],
  day: ['view=fence', WIDE, null, noon],
  'phone-app': ['view=fence', PHONE, null, push],
};
// a view may differ by this much, compared at a third of its size so that the compression of the stored pictures doesn't
// count: mean difference per colour channel (0..255), and share of pixels that are clearly different
const MEAN = 1.8,
  SHARE = 0.002;
const BUDGET = { calls: 140, triangles: 25000, tileMB: 115, startRequests: 132, startMB: 7 },
  FREE = { all: ['calls', 'tileMB', 'startRequests', 'startMB'] };
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.css': 'text/css',
};

const args = process.argv.slice(2),
  update = args.includes('--update'),
  names = args.filter((a) => !a.startsWith('--')),
  todo = names.length ? names : Object.keys(VIEWS);
for (const n of todo)
  if (!VIEWS[n]) {
    console.error('no such view: ' + n);
    process.exit(2);
  }
const server = createServer(async (q, a) => {
  const f = normalize(join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname)));
  if (!f.startsWith(normalize(ROOT + sep).replace(/[\\/]+$/, sep))) {
    a.writeHead(403).end();
    return;
  }
  try {
    const d = await readFile(f);
    a.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream', 'content-length': d.length }).end(d);
  } catch {
    a.writeHead(404).end();
  }
}).listen(0, '127.0.0.1');
await new Promise((ok) => server.once('listening', ok));
const base = `http://127.0.0.1:${server.address().port}/`;
const b = await chromium.launch({
  executablePath: process.env.CHROME || undefined,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
await mkdir(OUT, { recursive: true });
let bad = 0;

async function look(name) {
  const [query, size = WIDE, room, act, more] = VIEWS[name],
    p = await b.newPage({ viewport: size }),
    errors = [];
  let requests = 0,
    bytes = 0;
  try {
    // a broken page never gets ready: stop at its first error instead of waiting for it
    const broken = new Promise((_, no) => p.on('pageerror', (e) => (errors.push(e.message), no(new Error('the page broke')))));
    broken.catch(() => {});
    p.on('response', (r) => {
      if (!r.url().startsWith(base)) return;
      requests++;
      bytes += +(r.headers()['content-length'] || 0);
      if (r.status() >= 400 && !/favicon/.test(r.url())) errors.push(r.status() + ' ' + r.url().slice(base.length));
    });
    await p.route(
      (u) => u.hostname !== '127.0.0.1',
      (r) => r.abort(),
    );
    await p.goto(`${base}level.html?ui=0&still=1&${query}`);
    await Promise.race([broken, p.waitForFunction('window.perf && window.perf.build > 0', null, { timeout: 60000 })]);
    const start = { requests, bytes };
    await Promise.race([broken, p.waitForFunction('window.ready === true', null, { timeout: 60000 })]);
    if (room)
      await p.evaluate(async (r) => {
        const R = M[r];
        if (R.state === 0) R.load(r === 'cave' ? M.cavePx() : r === 'air' ? M.airPx() : M.roomPx());
        for (let i = 0; i < 600 && R.state !== 2; i++) {
          M.feeder.feed(6e7);
          await new Promise((ok) => setTimeout(ok, 25));
        }
        R.enter();
        for (let t = 0; t < 3; t += 0.1) M.frame(20 + t, 0.1);
        document.body.classList.add('incave');
      }, room);
    if (act) await p.evaluate(act, more);
    await p.waitForTimeout(500);
    const now = await p.evaluate(() => ({
      calls: M.renderer.info.render.calls,
      triangles: M.renderer.info.render.triangles,
      tileMB: Math.round(M.mb),
    }));
    if (!room) {
      Object.assign(now, { startRequests: start.requests, startMB: +(start.bytes / 1e6).toFixed(1) });
      for (const k in BUDGET)
        if (now[k] > BUDGET[k] && !FREE[name]?.includes(k)) errors.push(`${k} ${now[k]} is over the budget of ${BUDGET[k]}`);
    }
    const shot = await p.screenshot(),
      file = join(REF, name + '.webp'),
      old = update ? null : await readFile(file).catch(() => null);
    const r = await p.evaluate(
      async ([a, z]) => {
        const load = async (u) => {
          const i = new Image();
          i.src = u;
          await i.decode();
          const draw = (k) => {
              const c = document.createElement('canvas');
              c.width = Math.round(i.width / k);
              c.height = Math.round(i.height / k);
              const x = c.getContext('2d');
              x.imageSmoothingQuality = 'high';
              x.drawImage(i, 0, 0, c.width, c.height);
              return { c, x };
            },
            s = draw(3);
          return { full: draw(1).c, ...s, d: s.x.getImageData(0, 0, s.c.width, s.c.height) };
        };
        const A = await load(a),
          webp = A.full.toDataURL('image/webp', 0.9);
        if (!z) return { webp };
        const Z = await load(z);
        if (Z.c.width !== A.c.width || Z.c.height !== A.c.height) return { webp, mean: 255, share: 1 };
        let sum = 0,
          far = 0;
        const s = A.d.data,
          t = Z.d.data;
        for (let i = 0; i < s.length; i += 4) {
          const d = [0, 1, 2].map((k) => Math.abs(s[i + k] - t[i + k])),
            m = Math.max(...d);
          sum += d[0] + d[1] + d[2];
          if (m > 24) far++;
          s[i] = s[i + 1] = s[i + 2] = Math.min(255, m * 3);
        }
        A.x.putImageData(A.d, 0, 0);
        return { webp, mean: ((sum / s.length) * 4) / 3, share: far / (s.length / 4), diff: A.c.toDataURL('image/png') };
      },
      ['data:image/png;base64,' + shot.toString('base64'), old && 'data:image/webp;base64,' + old.toString('base64')],
    );
    if (update) await writeFile(file, Buffer.from(r.webp.split(',')[1], 'base64'));
    else if (!old) errors.push('no picture to compare with: run with --update');
    else if (r.mean > MEAN || r.share > SHARE) {
      errors.push(`looks different (mean ${r.mean.toFixed(2)}, ${(r.share * 100).toFixed(2)} % of the pixels)`);
      await writeFile(join(OUT, name + '.png'), shot);
      await writeFile(join(OUT, name + '-diff.png'), Buffer.from(r.diff.split(',')[1], 'base64'));
    }
    if (errors.length) bad++;
    console.log(
      errors.length ? '✗' : '✓',
      name.padEnd(11),
      r.mean == null ? '' : `mean ${r.mean.toFixed(2)} far ${(r.share * 100).toFixed(2)}%`,
      JSON.stringify(now),
      errors.join(' | '),
    );
  } catch (e) {
    bad++;
    console.log('✗', name.padEnd(11), e.message.split('\n')[0], errors.join(' | '));
  } finally {
    await p.close();
  }
}
await Promise.all(
  [0, 1, 2].map(async () => {
    while (todo.length) await look(todo.shift());
  }),
);
await b.close();
server.close();
console.log(bad ? `${bad} view(s) need a look: ${OUT}` : update ? 'pictures taken' : 'all as it should be');
process.exit(bad ? 1 : 0);
