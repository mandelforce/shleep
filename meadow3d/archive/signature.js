// The signature night meadow (night-meadow/, traced from the original painting) on the GPU with three.js.
// The painting stays exactly as traced; three.js adds life on top of it:
//  - a depth map (ground by height on screen, each tree and sheep flat at its own base) drives depth haze,
//    parallax and where dew sparkles,
//  - the three trees are drawing-kit trees (treekit/, a snapshot of drawkit) on their own planes so the breeze can sway them,
//  - the sheep blink, bob and breathe; the moon can be dragged; stars and sparkles twinkle,
//  - lanterns, windows and fireflies warm what is near them; mist drifts in the valleys,
//  - the same look toggles as the generated meadow (palette, paper, focal glow, Milky Way, owl, seeds, meteors).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { NL, LIGHTS_GLSL, NOISE_GLSL, itemVert, mistFrag, plainVert, glowFrag, starVert, starFrag, flyVert, flyFrag, finishFrag } from './scene3d.js';
import { Extras } from '../fx.js';
import { renderElement, docBounds, mix } from '../treekit/engine.js';
// The big oak, softened for this scene: each clump gets one soft radial light (no hard inner ring), quieter rims and
// shadows between clumps, and clumps toward the top left (the moon side) are lifted toward lime.
function softenOak(doc) {
  doc = JSON.parse(JSON.stringify(doc)); doc.name += ' · soft';
  const ctr = (sh) => { let x = 0, y = 0; for (const q of sh.pts) { x += q[0]; y += q[1]; } return [x / sh.pts.length, y / sh.pts.length]; };
  const crown = doc.layers.filter((L) => /^Crown/.test(L.name)), all = crown.flatMap((L) => L.shapes.filter((sh) => sh.pts));
  const C = all.reduce((a, sh) => { const c = ctr(sh); return [a[0] + c[0] / all.length, a[1] + c[1] / all.length]; }, [0, 0]);
  for (const sh of all) {
    const st = sh.style, f = st.fill, c = ctr(sh), lt = Math.max(0, Math.min(1, ((C[0] - c[0]) * 0.6 + (C[1] - c[1]) * 0.8) / 200));
    const c0 = mix(f.c0 || f.c, '#e8f94c', 0.12 + lt * 0.4), c1 = mix(f.c1 || f.c, '#5fbf2e', lt * 0.35);
    st.fill = { kind: 'radial', c0, c1, a0: 1, a1: 1, x: 0.32, y: 0.26, r: 1.45, stops: [[0, c0, 1], [0.5, mix(c0, c1, 0.45), 1], [1, c1, 1]] };
    st.bands = (st.bands || []).filter((b) => b.mode === 'out').map((b) => ({ ...b, a: b.a * 0.55 }));
  }
  for (const L of doc.layers) if (/^Shade under/.test(L.name)) for (const sh of L.shapes) sh.style.opacity *= 0.55;
  return doc;
}
// The flat-top tree's foot ends in a flat cut (and a round root knob): fade it into the ground and stand it in a
// tuft of grass in the scene's own greens. c = the tree's canvas over box at scale k.
function dressFoot(c, box, k, seed) {
  const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data, W = c.width;
  let yb = c.height - 1; for (; yb > 0; yb--) { let hit = false; for (let i = 0; i < W; i++) if (d[(yb * W + i) * 4 + 3] > 40) { hit = true; break; } if (hit) break; }
  const row = Math.max(0, yb - Math.round(30 * k)); let x0 = W, x1 = 0;
  for (let i = 0; i < W; i++) if (d[(row * W + i) * 4 + 3] > 40 || d[(yb * W + i) * 4 + 3] > 40) { x0 = Math.min(x0, i); x1 = Math.max(x1, i); }
  const g = x.createLinearGradient(0, yb - 16 * k, 0, yb); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.9)');
  x.globalCompositeOperation = 'destination-out'; x.fillStyle = g; x.fillRect(0, yb - 16 * k, W, 17 * k); x.globalCompositeOperation = 'source-over';
  let r = seed || 7; const R = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  const blade = (bx, h, lean, w, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(bx - w, yb + 2 * k); x.quadraticCurveTo(bx - w * 0.3 + lean * 0.4, yb - h * 0.55, bx + lean, yb - h); x.quadraticCurveTo(bx + w * 0.3 + lean * 0.5, yb - h * 0.5, bx + w, yb + 2 * k); x.fill(); };
  const L = x0 - 14 * k, span = x1 - x0 + 28 * k;
  // taller on the left, where the root knob sits; a dark back row, then lit blades
  const hAt = (u) => (u < 0.38 ? 20 + 18 * (1 - u / 0.38) : 9) + R() * 12;
  for (let i = 0; i < 40; i++) { const u = R(); blade(L + u * span, hAt(u) * k, (R() - 0.5) * 12 * k, (2.2 + R() * 1.8) * k, ['#3f8f2a', '#4c9c28', '#2f7f35'][i % 3]); }
  for (let i = 0; i < 52; i++) { const u = R(); blade(L + u * span, hAt(u) * 0.9 * k, (R() - 0.5) * 14 * k, (1.8 + R() * 1.6) * k, ['#9cd316', '#8ccc18', '#b3dd1e', '#74c41c'][i % 4]); }
}
// the size and offset of an element's sprite at scale 1 (as elementSprite makes it), without painting it
const spriteBox = (doc) => { const b = docBounds(doc, 0); return { ox: -Math.floor(b.x0) + 2, oy: -Math.floor(b.y0) + 2, canvas: { width: Math.ceil(b.x1 - b.x0) + 5, height: Math.ceil(b.y1 - b.y0) + 5 } }; };
import { roundTree, flatTopTree, tallMeadowGrass, meadowTuft, leafPlant, sheep as kitSheep, moon as kitMoon, village as kitVillage, daisy as kitDaisy } from '../treekit/elements.js';
import { LivingSheep, loadSheep } from '../sheeplife.js';
// APPROVED VERSIONS (see project memory meadow3d.md): sheep, moon, village and daisies come from the drawing kit
// (treekit/ = snapshot of drawkit/), NOT from the old night-meadow scene code in signature/scene.js, which predates
// Christian's later fixes (e.g. sheep legs must be short stubs behind the wool, never reaching the head).
// The drawing-kit painting scale: its scene coordinates were measured on a 1536 px wide copy of the painting.
const KIT_SC = 1672 / 1536;
// a blinking copy of a kit sheep: eye whites become lids in the face colour, pupils a thin closed line, no glints
function blinkSheep(doc) {
  const d = JSON.parse(JSON.stringify(doc)); d.name += ' · blink';
  const L = d.layers.find((l) => /^Eyes/.test(l.name)), eyes = L.shapes.slice(0, 8);
  for (let e = 0; e < 2; e++) { const [, white, pupil, glint] = eyes.slice(e * 4, e * 4 + 4);
    white.style = { ...white.style, fill: { kind: 'solid', c: '#5e3f2e' } };
    pupil.cx = white.cx; pupil.cy = white.cy + white.ry * 0.2; pupil.rx = white.rx * 0.85; pupil.ry = Math.max(2, white.ry * 0.14); pupil.style = { ...pupil.style, fill: { kind: 'solid', c: '#16110e' } };
    glint.style = { ...glint.style, opacity: 0 }; }
  return d;
}

const DW = 1672, DH = 941, HOR = 430;           // design size; depth 0 at y = HOR, 1 at the bottom
const PAR = 14;                                  // parallax: how far (design px) the nearest things slide
const depthAt = (y) => Math.max(0, Math.min(1, (y - HOR) / (DH - HOR)));
const premult = (m) => Object.assign(m, { transparent: true, depthTest: false, depthWrite: false, premultipliedAlpha: true });
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(2, Math.ceil(w)); c.height = Math.max(2, Math.ceil(h)); return c; };
const TEX = new WeakMap();   // one GPU texture per canvas, however many planes show it (the wide world reuses sprites)
const texOf = (c) => { let t = TEX.get(c); if (t && t.source && t.source.data === c && !t._gone) return t; t = new THREE.CanvasTexture(c); t.premultiplyAlpha = true; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.addEventListener('dispose', () => { t._gone = true; }); TEX.set(c, t); return t; };

// the painting, with depth-driven haze, parallax, dew and a Milky Way in the open sky
const bgFrag = /* glsl */`
uniform sampler2D map, depthMap, uHillN; uniform float uX0, uK, uWarmK, uTime, uCam, uDepthOn, uFocusOn, uDewOn, uSkyOn, uLightOn; uniform vec3 uHazeC, uFocus; uniform vec2 uMoon;
varying vec2 vUv; varying vec2 vW;
${LIGHTS_GLSL}
${NOISE_GLSL}
void main(){
  float d0 = texture2D(depthMap, vUv).r;
  vec2 uv = vUv + vec2(uCam * d0, 0.);                        // nearer things slide further
  vec3 col = texture2D(map, uv).rgb; float dpt = texture2D(depthMap, uv).r;
  vec2 w = vec2(uX0 + uv.x * ${DW}.0, -(1. - uv.y) * ${DH}.0);     // design coords of what we see (world y = -design y; uX0 = this panel's left edge)
  col = mix(col, col * vec3(.8, .88, 1.05), uK * .5);
  float sky = 1. - step(.004, dpt);
  if (uSkyOn > 0. && sky > 0.) {                             // Milky Way, only where open sky shows
    vec2 dir = normalize(vec2(1., -.42)), c0 = vec2(${DW}.0 * .55, -250.), q = w - c0;
    float across = dot(q, vec2(-dir.y, dir.x)), along = dot(q, dir);
    float n = fbm(vec2(along * .004, across * .012)), n2 = fbm(vec2(along * .011, across * .035) + 7.);
    float lum = dot(col, vec3(.3, .59, .11)), dark = smoothstep(.45, .15, lum);
    float band = exp(-across * across / 14000.) * (.35 + .9 * n) * dark;
    col += vec3(.62, .6, .86) * band * .17 * uSkyOn;
    col *= 1. - smoothstep(.45, .72, n2) * exp(-across * across / 1800.) * .2 * uSkyOn * dark;
  }
  if (sky < .5 && uLightOn > 0.) {                           // the hills: the same moon-minus-painted-light shading as the sprites
    vec3 N = normalize(texture2D(uHillN, uv).xyz * 2. - 1.);
    vec2 pd = vec2(w.x, -w.y), l2 = normalize(vec2(uMoon.x, -uMoon.y) - pd);
    float d = dot(N, normalize(vec3(l2, .7))) - dot(N, normalize(vec3(-.6, -.8, .7)));
    float k = uLightOn * (.5 + uK) * .9;
    col = d < 0. ? mix(col, col * vec3(.55, .7, .9), clamp(-d * k, 0., .6)) : col + col * vec3(1., .97, .88) * d * k * .4;
  }
  col = mix(col, uHazeC, (1. - smoothstep(.02, .45, dpt)) * .2 * (1. - sky) * uDepthOn);   // depth haze (light: the painting's colours stay)
  float wk = warmAt(w) * uWarmK;
  col += col * uWarmC * wk * 1.2 + uWarmC * wk * .04;
  vec2 fd = (w - uFocus.xy) / uFocus.z;
  col += col * vec3(.75, .85, 1.) * exp(-dot(fd, fd)) * .28 * uFocusOn;
  if (uDewOn > 0.) {                                         // dew on the near grass
    float green = smoothstep(.02, .12, col.g - max(col.r, col.b));
    vec2 cell = floor(w / 4.), f = fract(w / 4.) - .5; float hh = hash(cell);
    float tw = pow(max(0., sin(uTime * (1.2 + hh * 2.) + hh * 60.)), 10.);
    col += vec3(.85, .93, 1.) * step(.94, hh) * smoothstep(.32, .08, length(f)) * tw * green * smoothstep(.45, .8, dpt) * uDewOn;
  }
  gl_FragColor = vec4(col, 1.);
}`;
// a lifted layer (crown, sheep, daisies...): breeze from itemVert, then the same light as the painting
const layerFrag = /* glsl */`
uniform sampler2D map, uNrm, uMapR; uniform float uDual, uK, uWarmK, uA, uHaze, uDepthOn, uFocusOn, uCool, uForm, uLightOn; uniform vec3 uHazeC, uFocus; uniform vec2 uMoon;
varying vec2 vUv; varying vec2 vW;
${LIGHTS_GLSL}
void main(){
  vec2 p = vec2(vW.x, -vW.y);
  vec2 l2 = normalize(vec2(uMoon.x, -uMoon.y) - p);
  // two paintings of the same sprite, lit from the top left and from the top right: blend by the moon's side
  float side = uDual * uLightOn * smoothstep(-.3, .3, l2.x);
  vec4 c = mix(texture2D(map, vUv), texture2D(uMapR, vUv), side) * uA; if (c.a < .002) discard;
  vec3 col = mix(c.rgb, c.rgb * vec3(.8, .88, 1.05), uK * .5 * uCool);
  // moon form shading. The art already has light from the top left painted in, so only the DIFFERENCE between the
  // moon's direction and that painted direction is applied: with the moon up-left the painting stays as it is; as it
  // moves, the side away from it darkens (cool) and the side toward it brightens a little. N = a soft dome per layer.
  vec3 N = vec3(0., 0., 1.); float form = uForm * uLightOn * (.55 + uK);
  if (uForm > 0.) {
    N = normalize(texture2D(uNrm, vUv).xyz * 2. - 1.);
    vec3 painted = normalize(vec3(mix(-.6, .6, side), -.8, .55));
    float d = dot(N, normalize(vec3(l2, .55))) - dot(N, painted);
    col = d < 0. ? mix(col, col * vec3(.5, .66, .88), clamp(-d * form, 0., .75)) : col + col * vec3(1., .97, .88) * d * form * .45;
  }
  col = mix(col, uHazeC * c.a, uHaze * uDepthOn);
  // warm local lights (lanterns, fireflies, windows): a pool around each, stronger on the side that faces it
  float wk = 0.;
  for (int i = 0; i < ${NL}; i++) { vec4 L = uL[i]; vec2 q = vec2(L.x, -L.y) - p, dd = q / L.z; float f = L.w * exp(-dot(dd, dd) * 2.2);
    if (uForm > 0.) f *= .45 + 1.1 * max(0., dot(N, normalize(vec3(q, L.z * .35)))) * uLightOn + .55 * (1. - uLightOn);
    wk += f; }
  wk *= uWarmK; col += col * uWarmC * wk * 1.2 + uWarmC * wk * .04 * c.a;
  vec2 fd = (vW - uFocus.xy) / uFocus.z; col += col * vec3(.75, .85, 1.) * exp(-dot(fd, fd)) * .28 * uFocusOn * (.3 + .7 * uCool);   // less on the bright wool
  col = min(col, vec3(c.a));
  gl_FragColor = vec4(col, c.a);
}`;
// ground shadows follow the scene's GROUND LAYERS (see groundLayers()): a shadow falls only on the layer its object
// stands on, or on a layer in front of (below) it, never on a hill, the village or the sky behind
const shadowVert = /* glsl */`
uniform vec2 uWorld; varying vec2 vUv, vG;
void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vG = vec2((w.x - uWorld.x) / uWorld.y, 1. + w.y / ${DH}.); gl_Position = projectionMatrix * viewMatrix * w; }`;
const shadowFrag = /* glsl */`
uniform vec2 uMoon, uSize; uniform vec4 uB; uniform float uA, uLayer; uniform sampler2D uGround; varying vec2 vUv, vG;
void main(){
  vec2 p = (vUv - .5) * uSize;                                // design units from the foot (y up)
  vec2 m = vec2(uMoon.x - uB.x, uMoon.y + uB.y);              // moon relative to the foot (y up)
  float len = clamp(240. / max(60., m.y), .35, 2.4);          // a low moon throws long shadows
  float s = clamp(-m.x / max(80., m.y), -2.2, 2.2);           // slant: away from the moon
  vec2 c = vec2(s * uB.z * .5 * len, 0.), r = vec2(uB.z * (1. + abs(s) * .35 * len), uB.w * (1. + .15 * len));
  vec2 q = (p - c) / r; float e = dot(q, q);
  float a = (1. - smoothstep(.25, 1., e)) * uA * (.75 + .25 / len);
  vec4 gr = texture2D(uGround, vG); float L = gr.r * 4.;       // ground layer here (0 sky .. 3 front), and its crest height (g)
  float own = 1. - smoothstep(.4, .6, abs(L - uLayer));           // the layer the object stands on
  float nearer = smoothstep(uLayer + .4, uLayer + .6, L)          // a layer in front of it ...
    * step(uB.y - 2., gr.g * ${DH}.);                              // ... only if its crest is lower than the object's foot
  a *= max(own, nearer);
  gl_FragColor = vec4(vec3(.02, .12, .16) * a, a);
}`;
// a copy of a kit doc lit from the top RIGHT: every gradient, band, gloss, feather and grain is mirrored
// left-right, and the storybook rims / inner lobes flip through style.lightX (treekit engine addition)
function mirrorLight(doc) {
  const d = JSON.parse(JSON.stringify(doc)); d.name = (d.name || '') + ' · lit right';
  const fix = (st) => { if (!st) return; const f = st.fill;
    if (f && f.kind === 'linear') f.angle = 180 - (f.angle == null ? 90 : f.angle);
    if (f && f.kind === 'radial') f.x = 1 - (f.x == null ? 0.5 : f.x);
    for (const b of st.bands || []) b.dx = -(b.dx || 0);
    for (const g of st.gloss || []) { g.x = -(g.x || 0); g.rot = -(g.rot || 0); }
    if (st.feather) st.feather.dx = -(st.feather.dx || 0);
    if (st.grain) st.grain.angle = 180 - (st.grain.angle == null ? -60 : st.grain.angle);
    if (st.tips && st.tips.angle != null) st.tips.angle = 180 - st.tips.angle;
    st.lightX = -1; };
  for (const L of d.layers) for (const sh of L.shapes || []) fix(sh.style);
  return d;
}
// the ground's slopes, for the moon light on the painted hills: the painting's own light (lit crests, darker
// hollows, top-left light) read as a height field, blurred wide, as a normal map; sky = flat
function hillMap(bg, depth) {
  const w = 280, h = Math.round(w * DH / DW), c = mk(w, h), x = c.getContext('2d'); x.drawImage(bg, 0, 0, w, h);
  const px = x.getImageData(0, 0, w, h).data, m = mk(w, h), mx = m.getContext('2d'); mx.drawImage(depth, 0, 0, w, h); const dp = mx.getImageData(0, 0, w, h).data;
  let H = new Float32Array(w * h); for (let i = 0; i < w * h; i++) H[i] = dp[i * 4] > 2 ? (px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11) / 255 : 0;
  const B = new Float32Array(w * h), r = 3;
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < h; y++) for (let x0 = 0; x0 < w; x0++) { let s = 0, n = 0; for (let i = -r; i <= r; i++) { const xx = x0 + i; if (xx >= 0 && xx < w) { s += H[y * w + xx]; n++; } } B[y * w + x0] = s / n; }
    for (let x0 = 0; x0 < w; x0++) for (let y = 0; y < h; y++) { let s = 0, n = 0; for (let i = -r; i <= r; i++) { const yy = y + i; if (yy >= 0 && yy < h) { s += B[yy * w + x0]; n++; } } H[y * w + x0] = s / n; }
  }
  const out = x.createImageData(w, h), K = 9;
  for (let y = 0; y < h; y++) for (let x0 = 0; x0 < w; x0++) {
    const i = y * w + x0, gx = H[y * w + Math.min(w - 1, x0 + 1)] - H[y * w + Math.max(0, x0 - 1)], gy = H[Math.min(h - 1, y + 1) * w + x0] - H[Math.max(0, y - 1) * w + x0];
    let nx = -gx * K, ny = -gy * K, nz = 1; const l = Math.hypot(nx, ny, nz);
    out.data[i * 4] = (nx / l * 0.5 + 0.5) * 255; out.data[i * 4 + 1] = (ny / l * 0.5 + 0.5) * 255; out.data[i * 4 + 2] = (nz / l * 0.5 + 0.5) * 255; out.data[i * 4 + 3] = 255;
  }
  x.putImageData(out, 0, 0);
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.colorSpace = THREE.NoColorSpace; return t;
}
// a soft dome per sprite, as a normal map: the alpha blurred wide (the body) plus a little narrow (its lobes and edge)
const FORM = new WeakMap();
function formMap(canvas) {
  let f = FORM.get(canvas); if (f && !f._gone) return f; f = formMap0(canvas); f.addEventListener('dispose', () => { f._gone = true; }); FORM.set(canvas, f); return f;
}
function formMap0(canvas) {
  const S = 110, sc = Math.min(1, S / Math.max(canvas.width, canvas.height)), w = Math.max(8, Math.round(canvas.width * sc)), h = Math.max(8, Math.round(canvas.height * sc));
  const c = mk(w, h), x = c.getContext('2d'); x.drawImage(canvas, 0, 0, w, h);
  const src = x.getImageData(0, 0, w, h), a = new Float32Array(w * h); for (let i = 0; i < w * h; i++) a[i] = src.data[i * 4 + 3] / 255;
  const blur = (inp, r) => { let A = inp.slice(), B = new Float32Array(w * h);
    for (let pass = 0; pass < 2; pass++) {
      for (let y = 0; y < h; y++) { let s = 0; for (let i = -r; i <= r; i++) s += A[y * w + Math.min(w - 1, Math.max(0, i))];
        for (let x0 = 0; x0 < w; x0++) { B[y * w + x0] = s / (2 * r + 1); s += A[y * w + Math.min(w - 1, x0 + r + 1)] - A[y * w + Math.max(0, x0 - r)]; } }
      for (let x0 = 0; x0 < w; x0++) { let s = 0; for (let i = -r; i <= r; i++) s += B[Math.min(h - 1, Math.max(0, i)) * w + x0];
        for (let y = 0; y < h; y++) { A[y * w + x0] = s / (2 * r + 1); s += B[Math.min(h - 1, y + r + 1) * w + x0] - B[Math.max(0, y - r) * w + x0]; } }
    } return A; };
  const big = blur(a, Math.max(2, Math.round(Math.min(w, h) * 0.12))), small = blur(a, Math.max(1, Math.round(Math.min(w, h) * 0.03)));
  const H = new Float32Array(w * h); for (let i = 0; i < w * h; i++) H[i] = big[i] * 0.7 + small[i] * 0.3;
  const out = x.createImageData(w, h), K = Math.min(w, h) * 0.9;
  for (let y = 0; y < h; y++) for (let x0 = 0; x0 < w; x0++) {
    const i = y * w + x0, gx = H[y * w + Math.min(w - 1, x0 + 1)] - H[y * w + Math.max(0, x0 - 1)], gy = H[Math.min(h - 1, y + 1) * w + x0] - H[Math.max(0, y - 1) * w + x0];
    let nx = -gx * K, ny = -gy * K, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    out.data[i * 4] = (nx * 0.5 + 0.5) * 255; out.data[i * 4 + 1] = (ny * 0.5 + 0.5) * 255; out.data[i * 4 + 2] = (nz * 0.5 + 0.5) * 255; out.data[i * 4 + 3] = 255;
  }
  x.putImageData(out, 0, 0);
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.colorSpace = THREE.NoColorSpace; return t;
}
// the moon is the rearmost thing in the world: it shows only where the painting is open night sky, so it rises and sets
// behind the cloud banks and hills and slips behind every tree, but stays solid (never see-through) wherever it shows
const moonVert = /* glsl */`
uniform vec2 uWorld; varying vec2 vUv, vSky;
void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vSky = vec2((w.x - uWorld.x) / uWorld.y, 1. + w.y / ${DH}.); gl_Position = projectionMatrix * viewMatrix * w; }`;
const moonFrag = /* glsl */`
uniform sampler2D map, uSky; varying vec2 vUv, vSky;
void main(){ gl_FragColor = texture2D(map, vUv) * texture2D(uSky, vSky).r; }`;
const flatFrag = /* glsl */`
uniform sampler2D map; uniform float uA; varying vec2 vUv;
void main(){ gl_FragColor = texture2D(map, vUv) * uA; }`;

// The painting had the big sheep in it, and the tracing left its outline as a dark column on the hill. The sheep hops now,
// so the hill behind it is painted whole: one smooth crest, light on top, fading into the grass around it.
// one look per sheep (by seed): 1 = the big one, exactly the approved model; 3 = on the tree, small, round and lively, bigger
// eyes and perkier ears; 8 = the shy one behind the hill, a shade paler with a darker face, hanging ears and one eye a touch smaller
const LOOKS = {
  1: {},
  3: { pace: 1.35, look: { wide: 0.96, tall: 1.035, head: 0.97, eyes: [1.1, 1.1], ear: 0.3, earLen: 0.92, wool: [1, 0.975, 0.92], face: [1.1, 1.06, 1.02] } },
  8: { pace: 0.8, look: { wide: 1.03, tall: 0.97, head: 1.03, eyes: [1.05, 0.95], ear: 0.78, earLen: 1.1, wool: [0.985, 0.99, 1.03], face: [0.84, 0.84, 0.88] } },
};
// the hill's edge in front of the peeking sheep (design coordinates)
const HILL_EDGE = [[600, 546], [672, 541], [690, 538.6], [706, 536.6], [722, 534.8], [738, 533.2], [754, 531.7], [770, 530.3], [786, 529], [800, 528], [900, 529]];
// the same for the peeking sheep: night sky down to the hill's edge where its traced outline was
function mendPeek(c) {
  const k = c.getTransform().a, x0 = 664, y0 = 452, w = 174, h = 100, o = mk(w * k, h * k), x = o.getContext('2d'); x.setTransform(k, 0, 0, k, -x0 * k, -y0 * k);
  const g = x.createLinearGradient(x0, 0, x0 + w, 0); g.addColorStop(0, 'rgb(27,95,154)'); g.addColorStop(0.5, 'rgb(23,83,149)'); g.addColorStop(1, 'rgb(22,77,145)');
  x.fillStyle = g; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x0, 541.6); for (const [a, b] of HILL_EDGE) if (a > x0 && a < 850) x.lineTo(a, b); x.lineTo(850, 528.5); x.lineTo(850, y0); x.closePath(); x.fill();
  x.globalCompositeOperation = 'destination-in';
  const side = x.createLinearGradient(x0, 0, x0 + w, 0); side.addColorStop(0, 'rgba(0,0,0,0)'); side.addColorStop(0.1, '#000'); side.addColorStop(0.9, '#000'); side.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = side; x.fillRect(x0, y0, w, h);
  const top = x.createLinearGradient(0, y0, 0, y0 + 28); top.addColorStop(0, 'rgba(0,0,0,0)'); top.addColorStop(1, '#000'); x.fillStyle = top; x.fillRect(x0, y0, w, h);
  c.drawImage(o, x0, y0, w, h);
}
function mendHill(c) {
  const k = c.getTransform().a, x0 = 322, y0 = 590, w = 170, h = 150, o = mk(w * k, h * k), x = o.getContext('2d'); x.setTransform(k, 0, 0, k, -x0 * k, -y0 * k);
  const g = x.createLinearGradient(0, 606, 0, 720); g.addColorStop(0, '#a4dd15'); g.addColorStop(0.32, '#8bd218'); g.addColorStop(0.6, '#69c024'); g.addColorStop(1, '#55b52a');
  x.fillStyle = g; x.beginPath(); x.moveTo(322, 620); x.bezierCurveTo(360, 612, 410, 613, 446, 604); x.quadraticCurveTo(470, 597, 492, 588); x.lineTo(492, 740); x.lineTo(322, 740); x.closePath(); x.fill();
  x.globalCompositeOperation = 'destination-in';
  const side = x.createLinearGradient(322, 0, 492, 0); side.addColorStop(0, 'rgba(0,0,0,0)'); side.addColorStop(0.2, '#000'); side.addColorStop(0.78, '#000'); side.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = side; x.fillRect(x0, y0, w, h);
  const low = x.createLinearGradient(0, 690, 0, 722); low.addColorStop(0, '#000'); low.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = low; x.fillRect(x0, y0, w, h);
  c.drawImage(o, x0, y0, w, h);
}

export { DW, DH, HOR, PAR, LOOKS, mk, texOf, premult, depthAt, mirrorLight, spriteBox, softenOak, formMap };
export class Signature3D {
  constructor(canvas) {
    this.canvas = canvas; this.seed = 1; this.k = 0.35; this.mist = 0.7; this.wind = 1; this.glow = 0.6; this.fireflies = true; this.dialog = true;
    this.moon = { x: 242, y: 153 }; this.cam = 0; this.pointerT = null;
    // moon arc: the moon travels left -> right across the sky on a slow arch (one crossing per arc.period seconds),
    // rising from behind the cloud banks on the left and setting behind them on the right; dragging takes it off the arc, letting go glides it back on
    this.arc = { on: true, p: 0.27, period: 90, held: false, snap: true, x0: 40, x1: DW - 40, yLow: 560, yTop: 110 };
    this.fx = { moonlight: true, outline: false, depth: true, palette: true, focus: true, paper: true, reflect: true, life: true, sky: true };
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.S = { uTime: { value: 0 }, uWind: { value: 1 }, uK: { value: this.k }, uIl: { value: 0.6 }, uMoon: { value: new THREE.Vector2() },
      uL: { value: Array.from({ length: NL }, () => new THREE.Vector4(0, 0, 1, 0)) }, uWarmC: { value: new THREE.Vector3(1, 0.62, 0.26) }, uWarmK: { value: 1 },
      uHazeC: { value: new THREE.Color('#2c5cb0') }, uTopC: { value: new THREE.Color('#02255a') }, uFocus: { value: new THREE.Vector3(432, -640, 230) },
      uDepthOn: { value: 1 }, uFocusOn: { value: 1 }, uDewOn: { value: 1 }, uSkyOn: { value: 1 }, uCam: { value: 0 }, uLightOn: { value: 1 }, uWorld: { value: new THREE.Vector2(0, DW) } };
    // the world's extent in design x (the painting alone; wide.js adds a screen on each side) and how far the view is scrolled
    this.WX0 = 0; this.WW = DW; this.scroll = 0; this.mw = { x: 242, y: 153 };
  }
  // hooks for a wider world (wide.js): extra content at a given stage of the build, extra crest points, a world-wide strip
  addSides() {}
  sidesFrame() {}
  sideCrests() { return { main: [], front: [] }; }
  // the world as one picture (for the sky and ground-layer maps): the painting, plus whatever wide.js puts beside it
  worldStrip(bgC, x, w, h) { x.drawImage(bgC, (0 - this.WX0) / this.WW * w, 0, DW / this.WW * w, h); }

  // a canvas of design rect (x, y, w, h) painted at scale k by paint(ctx) in design coordinates
  // a kit tree painted over its box at scale k, foot dressed where needed (also used by tools/bake-trees.mjs)
  paintTree(c, t, doc) {
    const k = c.getTransform().a;
    renderElement(c, doc || t.doc, { x: t.cx, y: t.baseY, size: t.size, dpr: k, flip: t.flip });
    if (t.name === 'right') dressFoot(c.canvas, t.box, k, 11);
  }
  // Static sprites are baked once to images (treekit/baked/<name>.webp + index.json, made by tools/bake-trees.mjs at
  // 2.5x), so a phone only decodes them; painting them live cost seconds. A name without an image (or ?livetrees=1)
  // is painted live. this.bakeable lists every bakeable sprite for the bake tool.
  baked(name, x, y, w, h, paint, k) {
    (this.bakeable = this.bakeable || {})[name] = { rect: [x, y, w, h], paint, k };
    const im = this.bakedImgs && this.bakedImgs[name];
    return im ? this.paintRect(x, y, w, h, (c) => c.drawImage(im, x, y, w, h)) : this.paintRect(x, y, w, h, paint);
  }
  paintRect(x, y, w, h, paint) { const k = this.k2, c = mk(w * k, h * k), cx = c.getContext('2d'); cx.setTransform(k, 0, 0, k, -x * k, -y * k); paint(cx); return c; }

  // GROUND LAYERS, back to front, read off the painting:
  //   0 open sky (nothing lands there)
  //   1 far: cloud banks, the far hills on the left and right, the village and its hill
  //   2 main hill: the big meadow hill the three trees and the sheep stand on (crest measured on the painting)
  //   3 front: the dark foreground band along the bottom
  // A pixel's layer is the nearest layer covering it. An object stands on the layer at its foot (groundAt), and its
  // shadow shows only where the layer is that one or nearer, so a tree on the main hill shades the main hill and the
  // foreground, never the village hill or clouds behind it. New hills = add a crest here.
  groundLayers(bgC) {
    const MAIN = [[0, 705], [60, 688], [120, 680], [170, 672], [210, 648], [250, 626], [300, 614], [400, 600], [500, 580], [560, 565], [600, 557], [700, 537],
      [800, 528], [900, 528], [1000, 545], [1100, 560], [1200, 585], [1300, 610], [1360, 632], [1400, 650], [1450, 660], [1500, 690], [1550, 705], [1600, 716], [1672, 732]];
    const FRONT = [[0, 750], [200, 772], [400, 790], [1050, 790], [1250, 762], [1672, 752]];
    { const sc = this.sideCrests(); const by = (a) => a.sort((p, q) => p[0] - q[0]);
      MAIN.splice(0, MAIN.length, ...by([...MAIN.filter(([px]) => px >= 0 && px <= DW), ...sc.main])); FRONT.splice(0, FRONT.length, ...by([...FRONT, ...sc.front])); }
    const w = Math.round(this.WW / 4), h = Math.round(DH / 4), k = document.createElement('canvas'); k.width = w; k.height = h; const x = k.getContext('2d', { willReadFrequently: true });
    this.worldStrip(bgC, x, w, h); const d = x.getImageData(0, 0, w, h), p = d.data;          // layer 1 = everything that is not open sky
    for (let n = 0; n < p.length; n += 4) { const v = p[n] < 18 && p[n + 2] < 118 && p[n + 1] < 60 ? 0 : 64; p[n] = p[n + 1] = p[n + 2] = v; p[n + 3] = 255; }
    x.putImageData(d, 0, 0); x.setTransform(w / this.WW, 0, 0, h / DH, -this.WX0 * w / this.WW, 0);
    const below = (pts, v) => { x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.moveTo(pts[0][0], DH); for (const [a, b] of pts) x.lineTo(a, b); x.lineTo(pts[pts.length - 1][0], DH); x.closePath(); x.fill(); };
    below(MAIN, 128); below(FRONT, 192);
    // green = the crest height (design y / DH) of the layer each pixel belongs to: a nearer layer only catches a shadow
    // when its crest is lower on screen than the object's foot (a taller hill in front never does)
    x.setTransform(1, 0, 0, 1, 0, 0);
    const crestY = (pts, X) => { for (let i = 1; i < pts.length; i++) if (X <= pts[i][0]) { const [a0, b0] = pts[i - 1], [a1, b1] = pts[i]; return b0 + (b1 - b0) * (X - a0) / (a1 - a0); } return pts[pts.length - 1][1]; };
    const crests = { 2: MAIN, 3: FRONT }, gd = x.getImageData(0, 0, w, h), q = gd.data;
    for (let px = 0; px < w; px++) { const X = this.WX0 + px * this.WW / w; const cy = { 2: crestY(MAIN, X), 3: crestY(FRONT, X) };
      for (let py = 0; py < h; py++) { const n = (py * w + px) * 4, L = Math.round(q[n] / 64); q[n + 1] = crests[L] ? Math.round(cy[L] / DH * 255) : 0; } }
    x.putImageData(gd, 0, 0);
    this.groundData = x.getImageData(0, 0, w, h).data; this.groundW = w; this.groundH = h;
    if (this.groundTex) this.groundTex.dispose(); this.groundTex = new THREE.CanvasTexture(k); this.groundTex.generateMipmaps = false; this.groundTex.minFilter = THREE.LinearFilter;
  }
  // the ground layer an object stands on: the layer just under its foot
  groundAt(x, y) { const gx = Math.max(0, Math.min(this.groundW - 1, Math.round((x - this.WX0) / 4))), gy = Math.max(0, Math.min(this.groundH - 1, Math.round((y + 4) / 4)));
    return Math.round(this.groundData[(gy * this.groundW + gx) * 4] / 64); }

  // a soft ground shadow under an object, drawn just before it: it slides and stretches away from the moon, longer
  // when the moon is low. (bx, by) = foot in design coords, rx/ry = its size with the moon straight above.
  shadow(obj, bx, by, rx, ry, a) {
    const W = rx * 12, H = ry * 4, g = new THREE.PlaneGeometry(W, H);   // wide enough for the longest, most slanted shadow
    const m = new THREE.Mesh(g, premult(new THREE.ShaderMaterial({ vertexShader: shadowVert, fragmentShader: shadowFrag,
      uniforms: { uMoon: this.S.uMoon, uB: { value: new THREE.Vector4(bx, by, rx, ry) }, uA: { value: a }, uSize: { value: new THREE.Vector2(W, H) },
        uGround: { value: this.groundTex }, uLayer: { value: this.groundAt(bx, by) }, uWorld: this.S.uWorld } })));
    m.position.set(bx, -by, 0); m.renderOrder = obj.renderOrder - (Number.isInteger(obj.renderOrder) ? 0.5 : 0.0004); m.userData = { depth: obj.userData.depth, bx }; this.scene.add(m); this.movers.push(m);
    (this.shadows = this.shadows || []).push(m); return m;
  }

  // a flat plane over design rect (x, y, w, h); origin at (ox, oy) in design coords (for sway, breathing, moving)
  layer(canvas, x, y, w, h, o) {
    o = Object.assign({ ox: x + w / 2, oy: y + h, depth: depthAt(y + h), sway: 0, lit: true, segs: 1, cool: 1, form: 0 }, o);
    const S = this.S, g = new THREE.PlaneGeometry(w, h, 1, o.segs);
    g.translate(x + w / 2 - o.ox, -(y + h / 2) + o.oy, 0);
    const mat = o.lit
      ? premult(new THREE.ShaderMaterial({ vertexShader: itemVert, fragmentShader: layerFrag, uniforms: { map: { value: texOf(canvas) }, uA: { value: 1 },
          uTime: S.uTime, uWind: S.uWind, uSway: { value: o.sway }, uPh: { value: o.ph || 0 }, uK: S.uK, uL: S.uL, uWarmC: S.uWarmC, uWarmK: S.uWarmK,
          uHaze: { value: (1 - Math.min(1, o.depth / 0.45)) * 0.2 }, uHazeC: S.uHazeC, uDepthOn: S.uDepthOn, uFocus: S.uFocus, uFocusOn: S.uFocusOn, uCool: { value: o.cool },
          uForm: { value: o.form }, uNrm: { value: o.form ? formMap(canvas) : null }, uMoon: S.uMoon, uLightOn: S.uLightOn,
          uMapR: { value: o.canvasR ? texOf(o.canvasR) : null }, uDual: { value: o.canvasR ? 1 : 0 } } }))
      : premult(new THREE.ShaderMaterial({ vertexShader: plainVert, fragmentShader: flatFrag, uniforms: { map: { value: texOf(canvas) }, uA: { value: 1 } } }));
    const m = new THREE.Mesh(g, mat); m.position.set(o.ox, -o.oy, 0); m.renderOrder = this.order++;
    m.userData = { depth: o.depth, bx: o.ox }; this.scene.add(m); this.movers.push(m); return m;
  }

  async build(onProgress) {
    await loadSheep();
    const r = this.renderer, cv = this.canvas, dpr = Math.min(2, window.devicePixelRatio || 1), M = window.Meadow, BG = M.BG;
    const cssW = cv.clientWidth, cssH = cv.clientHeight; r.setPixelRatio(dpr); r.setSize(cssW, cssH, false);
    // cover the screen with the painting (a little extra for parallax), centred on the action
    const aspect = cssW / cssH, zoom = 1.025;
    let vw = DW / zoom, vh = vw / aspect; if (vh > DH / zoom) { vh = DH / zoom; vw = vh * aspect; }
    const cx = Math.max(vw / 2, Math.min(DW - vw / 2, aspect < 1 ? 560 : DW / 2)), cy = Math.max(vh / 2, Math.min(DH - vh / 2, DH * 0.55));
    this.view = { x0: cx - vw / 2, y0: cy - vh / 2, w: vw, h: vh };
    this.k2 = Math.min(4096 / DW, cssH * dpr / vh);          // texture scale: screen-sharp, capped
    if (this.scene) this.dispose();
    const scene = this.scene = new THREE.Scene(), S = this.S, k2 = this.k2, pxu = cssH * dpr / vh;
    S.uWorld.value.set(this.WX0, this.WW);
    this.camera = new THREE.OrthographicCamera(cx - vw / 2, cx + vw / 2, -(cy - vh / 2), -(cy + vh / 2), -10, 10);
    this.order = 0; this.movers = []; this.glows = []; this.sparkles = [];
    const step = async (p) => { if (onProgress) onProgress(p); await new Promise((res) => requestAnimationFrame(res)); };

    // the painting and its depth map
    // the painting without its tree crowns (they get their own swaying planes) and without a stray halo arc that the
    // original moon used to cover (the moon can be dragged away now)
    if (!BG._clean) { BG.regions = BG.regions.filter((rg) => { const b = this.bbox(rg[1]); return !(b[0] > 150 && b[2] < 330 && b[1] > 240 && b[3] < 300) && !(b[0] > 1300 && b[2] < 1440 && b[1] > 205 && b[3] < 310 && b[1] < 230); }); BG._clean = true;   // also the dark ghost of the old tree-top sheep
      // brown smudges in the crowns: some fitted leaf circles picked up trunk/branch colours. Swap any dark brown or
      // olive stop for the crown's own green at the same brightness.
      const hx = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), toHex = (v) => '#' + v.map((n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')).join('');
      for (const name in BG.canopies) {
        const cp = BG.canopies[name], base = hx(cp.base[0][0]), bl = base[0] * 0.3 + base[1] * 0.59 + base[2] * 0.11;
        for (const ci of cp.circles) for (let j = 0; j < Math.min(2, ci[3].length); j++) {
          const c = ci[3][j], [r, g, b] = hx(c), l = r * 0.3 + g * 0.59 + b * 0.11;
          if ((r >= g * 0.85 && Math.max(r, g, b) < 170) || (g - Math.max(r, b) < 25 && g < 120)) ci[3][j] = toHex(base.map((v) => v * Math.max(0.45, l / bl) * 1.05));
        }
      }
    }
    this.bakedImgs = {};
    if (new URLSearchParams(location.search).get('livetrees') !== '1') {
      const names = await fetch('../treekit/baked/index.json').then((r) => r.json()).catch(() => []);
      await Promise.all(names.map((n) => new Promise((res) => { const im = new Image(); im.onload = () => { this.bakedImgs[n] = im; res(); }; im.onerror = res; im.src = '../treekit/baked/' + n + '.webp'; })));
    }
    const crowns = BG.canopies;
    const bgC = this.baked('background', 0, 0, DW, DH, (c) => { BG.canopies = null; M.drawTracedBackground(c); BG.canopies = crowns; mendHill(c); mendPeek(c); }, 2);
    await this.addSides('paint', { bgC });
    this.groundLayers(bgC);
    { // open sky = the painting's dark navy (clouds, hills and trees are lighter or green); soft edge, quarter size
      const sc = Math.min(0.5, 4096 / this.WW), w = Math.round(this.WW * sc), h = Math.round(DH * sc), k = document.createElement('canvas'); k.width = w; k.height = h; const x = k.getContext('2d', { willReadFrequently: true });   // half size; a wide world coarser
      this.worldStrip(bgC, x, w, h); const d = x.getImageData(0, 0, w, h), p = d.data;
      for (let n = 0; n < p.length; n += 4) { const v = p[n] < 18 && p[n + 2] < 118 && p[n + 1] < 60 ? 255 : 0; p[n] = p[n + 1] = p[n + 2] = v; p[n + 3] = 255; }
      x.putImageData(d, 0, 0); const k2 = document.createElement('canvas'); k2.width = w; k2.height = h; const x2 = k2.getContext('2d'); x2.filter = 'blur(1px)'; x2.drawImage(k, 0, 0);
      if (this.skyTex) this.skyTex.dispose(); this.skyTex = new THREE.CanvasTexture(k2); this.skyTex.generateMipmaps = false; this.skyTex.minFilter = THREE.LinearFilter;
    }
    // the trees: drawing-kit trees (refined oak, round tree, side tree) fitted to the width of the painting's crowns,
    // each on its own plane. Placement is in design units; box = the tree's full rect.
    const oak = await fetch('../treekit/elements/oak.json').then((r) => r.json());
    const fit = (doc, name, baseY) => {
      const cb = this.bbox(crowns[name].base[1]), sp = spriteBox(doc), an = doc.anchor || [doc.w / 2, doc.h];
      const size = (cb[2] - cb[0]) * 1.04 / sp.canvas.width, cx = (cb[0] + cb[2]) / 2 - ((sp.canvas.width / 2 - sp.ox) - an[0]) * size;
      const x = cx + (-sp.ox - an[0]) * size, y = baseY + (-sp.oy - an[1]) * size, pad = 4;
      return { doc, name, cx, baseY, size, box: [x - pad, y - pad, sp.canvas.width * size + 2 * pad, sp.canvas.height * size + 2 * pad], top: y };
    };
    const TREES3 = [fit(flatTopTree(), 'right', 640), fit(roundTree(), 'left', 672), fit(softenOak(oak), 'big', 586)];
    // crisp foreground plants from the drawing kit, several measured on the painting itself (scene px around a foot):
    // the tall tuft beside the big sheep, a short tuft on the hill, and dark leaf fans in the bottom corners
    const prop = (doc, name, fx, fy, size, flip) => {
      const sp = spriteBox(doc), an = doc.anchor || [doc.w / 2, doc.h], pad = 4;
      let x = fx + (-sp.ox - an[0]) * size; const w = sp.canvas.width * size; if (flip) x = 2 * fx - x - w;
      return { doc, name, cx: fx, baseY: fy, size, flip, prop: true, box: [x - pad, fy + (-sp.oy - an[1]) * size - pad, w + 2 * pad, sp.canvas.height * size + 2 * pad] };
    };
    const PROPS = [prop(tallMeadowGrass(), 'tallgrass', 265, 693, 1 / 2.5), prop(meadowTuft('Short grass'), 'tuft', 980, 597, 1 / 3.7),
      prop(leafPlant('Dark'), 'leavesL', 46, 960, 0.52), prop(leafPlant('Dark'), 'leavesR', 1630, 965, 0.46, true), prop(leafPlant(), 'leavesRock', 120, 905, 0.3)];
    this.trees3 = [...TREES3, ...PROPS];
    // each tree twice: with its painted light from the top left (as drawn) and mirrored to the top right; the shader
    // blends the two by the side the moon is on, so the clumps' bright rims follow the moon
    this.trees3.forEach((t) => {
      t.canvas = this.baked(t.name, ...t.box, (c) => this.paintTree(c, t));
      if (!t.prop) t.canvasR = this.baked(t.name + '-r', ...t.box, (c) => this.paintTree(c, t, mirrorLight(t.doc)));
    });
    await step(0.35);
    const dm = mk(DW / 2, DH / 2), dx = dm.getContext('2d'); dx.scale(0.5, 0.5);
    // open sky stays black (0); every other painted region gets depth from its height on screen
    dx.fillStyle = '#000'; dx.fillRect(0, 0, DW, DH);
    const g = dx.createLinearGradient(0, HOR, 0, DH); g.addColorStop(0, '#060606'); g.addColorStop(1, '#fff'); dx.fillStyle = g;
    BG.regions.forEach((rg, i) => { if (i === 0) return; M.smoothPath(dx, rg[1]); dx.fill('evenodd'); });
    const TREE = { big: [905, 578, 70], left: [178, 668, 34], right: [1365, 640, 44] };   // trunk base x, y, half width
    const grey = (v) => { const n = Math.max(6, Math.round(v * 255)); return `rgb(${n},${n},${n})`; };
    for (const name in TREE) {
      // each tree flat at its trunk-base depth, in the shape of its drawing-kit sprite
      const t = TREES3.find((q) => q.name === name), m = mk(t.canvas.width, t.canvas.height), mx = m.getContext('2d');
      mx.drawImage(t.canvas, 0, 0); mx.globalCompositeOperation = 'source-in'; mx.fillStyle = grey(depthAt(TREE[name][1])); mx.fillRect(0, 0, m.width, m.height);
      dx.drawImage(m, ...t.box);
    }
    const SHEEP = [{ x: 1381, y: Math.round(TREES3[0].top + 34), size: 112, seed: 3, look: -0.1, turn: -0.3, ph: 1.3, swirlAt: M.SWIRLS.tree, base: 640 },
      { x: 751, y: 556, size: 130, pose: 'sit', seed: 8, look: 0, ph: 2.7, swirlAt: M.SWIRLS.peek, base: 556, peek: true },
      { x: 432, y: 688, size: 200, seed: 1, look: 0, ph: 0, swirlAt: M.SWIRLS.big, base: 688 }];
    const depthTex = new THREE.CanvasTexture(dm); depthTex.generateMipmaps = false; depthTex.minFilter = THREE.LinearFilter;
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(DW, DH), new THREE.ShaderMaterial({ vertexShader: plainVert, fragmentShader: bgFrag, depthTest: false, depthWrite: false,
      uniforms: { map: { value: (() => { const t = new THREE.CanvasTexture(bgC); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.wrapS = THREE.ClampToEdgeWrapping; return t; })() }, depthMap: { value: depthTex }, uHillN: { value: hillMap(bgC, dm) }, uX0: { value: 0 }, uLightOn: S.uLightOn, uMoon: S.uMoon,
        uK: S.uK, uWarmK: S.uWarmK, uTime: S.uTime, uCam: S.uCam, uDepthOn: S.uDepthOn, uFocusOn: S.uFocusOn, uDewOn: S.uDewOn, uSkyOn: S.uSkyOn, uHazeC: S.uHazeC, uFocus: S.uFocus, uL: S.uL, uWarmC: S.uWarmC } }));
    bg.position.set(DW / 2, -DH / 2, 0); bg.renderOrder = this.order++; scene.add(bg); this.bg = bg;
    this.addSides('bg', { bg, bgFrag, hillMap, order: bg.renderOrder + 0.5 });

    // stars measured from the painting (they twinkle), and the five big sparkles
    // some "stars" were highlights on the old tree-top sheep and on leaf edges: they glowed through the sheep and the trees
    const onTree = (x, y) => this.trees3.some((t) => { const [bx, by, bw, bh] = t.box, q = t.canvas.width / bw; if (x < bx - 4 || y < by - 4 || x > bx + bw + 4 || y > by + bh + 4) return false;
      const d = t.canvas.getContext('2d').getImageData(Math.round((x - bx - 4) * q), Math.round((y - by - 4) * q), Math.ceil(8 * q), Math.ceil(8 * q)).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 10) return true; return false; });
    const st = BG.stars.filter((s) => s[1] < 400 && !(s[0] > 1318 && s[0] < 1446 && s[1] > 215 && s[1] < 325) && !onTree(s[0], s[1])), n = st.length,   // (detections lower down were lit windows)
      sp = new Float32Array(n * 3), ss = new Float32Array(n), sph = new Float32Array(n), sc = new Float32Array(n * 3), sx = new Float32Array(n);
    const tints = [[0.93, 0.95, 1], [0.78, 0.86, 1], [1, 0.93, 0.78], [1, 0.84, 0.66], [0.9, 0.9, 1]];
    st.forEach((s, i) => { sp[i * 3] = s[0]; sp[i * 3 + 1] = -s[1]; ss[i] = Math.max(0.9, s[2] * 0.95) * 1.1; sph[i] = i * 2.3; sc.set(tints[i % 5], i * 3); });
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('aSize', new THREE.BufferAttribute(ss, 1)); sg.setAttribute('aPh', new THREE.BufferAttribute(sph, 1));
    sg.setAttribute('aCol', new THREE.BufferAttribute(sc, 3)); sg.setAttribute('aX', new THREE.BufferAttribute(sx, 1));
    // (stars are farther away than the moon: it covers the ones behind it)
    const starVertM = starVert.replace('uniform float uTime', 'uniform vec2 uMoon; uniform float uTime').replace('gl_PointSize =', 'vA *= clamp((distance((modelMatrix * vec4(position, 1.)).xy, uMoon) - 112.) / 14., 0., 1.); gl_PointSize =');
    this.stars = new THREE.Points(sg, premult(new THREE.ShaderMaterial({ vertexShader: starVertM, fragmentShader: starFrag, blending: THREE.AdditiveBlending, uniforms: { uTime: S.uTime, uPx: { value: pxu }, uFade: { value: 1 }, uSkyOn: S.uSkyOn, uMoon: S.uMoon } })));
    this.stars.renderOrder = this.order++; this.stars.userData = { depth: 0, bx: 0 }; scene.add(this.stars); this.movers.push(this.stars);
    this.addSides('stars', { starVertM, order: this.order++ });
    for (const [x, y, s] of M.SPARKLES) {
      const m = this.layer(this.paintRect(x - s * 1.6, y - s * 1.6, s * 3.2, s * 3.2, (c) => M.drawSparkle(c, x, y, s, 1)), x - s * 1.6, y - s * 1.6, s * 3.2, s * 3.2, { ox: x, oy: y, depth: 0, lit: false });
      m.userData.ph = x * 0.01; this.sparkles.push(m);
    }
    const skyOrder = this.order++;
    // the moon (draggable)
    this.moonOrder = this.order++; this.makeMoon();
    await step(0.5);

    const mistOrder1 = this.order++;
    this.addSides('far', { order: this.order++ });
    // the village, redrawn crisp (dark houses, sharp yellow windows) over the painting's soft one, in front of the far mist
    // the village sits BEHIND the painting's village hill, as in the original: its house feet are cut by the hill crest
    // (measured on ref.png), and its windows line up with the painting's (fit: scale 0.365, origin 1131,402)
    const CREST = [[1100, 572], [1140, 578], [1180, 586], [1260, 583], [1300, 590], [1340, 600], [1400, 612], [1490, 617], [1560, 599], [1620, 583], [1672, 578]];
    this.layer(this.baked('village', 1100, 380, 572, 245, (c) => {
      c.save(); c.beginPath(); c.moveTo(1100, 380); for (const [x, y] of CREST) c.lineTo(x, y); c.lineTo(1672, 380); c.closePath(); c.clip();
      renderElement(c, kitVillage(), { x: 1131, y: 402, size: 0.365, dpr: c.getTransform().a }); c.restore(); }), 1100, 380, 572, 245, { depth: depthAt(600), lit: false });
    // the trees on their own planes, swaying from the trunk base (the bend grows toward the crown)
    for (const t of TREES3) {
      const tm = this.layer(t.canvas, ...t.box, { canvasR: t.canvasR, ox: t.cx, oy: t.baseY, depth: depthAt(TREE[t.name][1]), sway: t.name === 'big' ? 3.2 : 2.6, segs: 8, ph: t.name.length, form: 0.6 });
      this.shadow(tm, t.cx, t.baseY, TREE[t.name][2] * 3.2, TREE[t.name][2] * 0.42, 0.42);
      if (t.name === 'left') this.treeInfo = { order: this.order++, x: t.cx + 6, y: -(t.top + 20), depth: depthAt(668) };
    }
    // sheep: all three are the approved 3D sheep in its 2D look (sheeplife.js), each a tiny bit different (LOOKS).
    // ?sheep=drawn brings the drawings back.
    this.sheep = []; this.living = []; const drawn = new URLSearchParams(location.search).get('sheep') === 'drawn';
    for (const s of SHEEP) {
      if (!drawn) {
        const q = new LivingSheep({ size: s.size, px: this.k2, seed: s.seed, face: s.turn ? Math.sign(s.turn) : 0, leap: s.peek ? 0.22 : s.base === s.y ? 0.3 : 0.2, ...LOOKS[s.seed],
          hill: s.peek ? HILL_EDGE.map(([x, y]) => [x - s.x, s.y - y]) : null, calm: matchMedia('(prefers-reduced-motion: reduce)').matches });
        const cw = s.size * 1.1, ch = s.size * 0.16, contact = s.peek ? null : this.layer(this.paintRect(s.x - cw / 2, s.y - 2 - ch / 2, cw, ch, (c) => {
          c.fillStyle = 'rgba(8,60,40,0.28)'; c.beginPath(); c.ellipse(s.x, s.y - 2, s.size * 0.42, s.size * 0.06, 0, 0, 7); c.fill(); }), s.x - cw / 2, s.y - 2 - ch / 2, cw, ch, { ox: s.x, oy: s.y, depth: depthAt(s.base), cool: 0 });
        this.order++;                                                                                    // room for the ground shadow
        const m = this.layer(mk(2, 2), s.x - q.w / 2, s.y - q.h + q.foot, q.w, q.h, { ox: s.x, oy: s.y, depth: depthAt(s.base), cool: 0 });
        m.material.uniforms.map.value.dispose(); m.material.uniforms.map.value = q.rt.texture;           // premultiplied, like every layer
        const sh = s.base === s.y && !s.peek ? this.shadow(m, s.x, s.y, s.size * 0.5, s.size * 0.09, 0.3) : null;
        this.living.push({ q, m, s, contact, sh }); continue;
      }
      const w = s.size * 1.35, h = s.size * 1.05, x = s.x - w / 2, y = s.y - h * 0.95;
      const paint = (blink) => this.baked('sheep' + s.seed + (blink ? '-blink' : ''), x, y, w, h, (c) => {
        if (s.peek) { c.beginPath(); c.moveTo(600, 0); c.lineTo(600, 546); c.lineTo(672, 541); c.quadraticCurveTo(740, 532, 800, 528); c.lineTo(900, 529); c.lineTo(900, 0); c.closePath(); c.clip(); }
        const d = kitSheep({ turn: s.turn || 0 }), sz = s.size / 410;       // kit fleece is 410 doc units wide; anchor = the feet
        if (!s.peek) { c.fillStyle = 'rgba(8,60,40,0.28)'; c.beginPath(); c.ellipse(s.x, s.y - 2, s.size * 0.42, s.size * 0.06, 0, 0, 7); c.fill(); }   // contact shadow
        renderElement(c, blink ? blinkSheep(d) : d, { x: s.x, y: s.y, size: sz, dpr: c.getTransform().a });
      });
      const open = paint(0), shut = paint(1), m = this.layer(open, x, y, w, h, { ox: s.x, oy: s.y, depth: depthAt(s.base), cool: 0, form: 0.45 });
      if (!s.peek && s.base === s.y) this.shadow(m, s.x, s.y, s.size * 0.5, s.size * 0.09, 0.3);   // (not the one on the tree, nor the peeking one)
      m.userData.tex = [m.material.uniforms.map.value, texOf(shut)]; m.userData.s = s; m.userData.peek = s.peek; this.sheep.push(m);
    }
    for (const t of PROPS.filter((q) => q.name === 'tallgrass' || q.name === 'tuft')) this.layer(t.canvas, ...t.box, { ox: t.cx, oy: t.baseY, depth: depthAt(t.baseY), sway: 1.2, segs: 4, ph: t.cx * 0.01, form: 0.35 });
    await step(0.7);
    await this.addSides('main', { order: this.order++, pxu });
    const mistOrder2 = this.order++;
    // daisies and the glow plants' stems
    // daisies: the drawing kit's daisy with stem and leaves (bigger, nearer ones) or on a bare stalk (small far ones)
    const dWith = kitDaisy('Daisy with stem'), dStalk = kitDaisy('Daisy on stalk');
    this.layer(this.baked('daisies', 0, 540, DW, DH - 540, (c) => { BG.daisies.forEach(([x, y, r]) => {
      const sz = r / 80; renderElement(c, r >= 11 ? dWith : dStalk, { x, y: y + (650 - 374) * sz, size: sz, dpr: c.getTransform().a }); }); }), 0, 540, DW, DH - 540, { ox: DW / 2, oy: DH, depth: 0.75 });
    this.layer(this.paintRect(0, 400, DW, DH - 400, (c) => { c.strokeStyle = 'rgba(90,170,60,0.85)'; c.lineWidth = 2; for (const f of M.FIREFLIES) if (f[3]) { c.beginPath(); c.moveTo(f[0], f[1]); c.quadraticCurveTo(f[0] - 4, f[1] + f[3] * 0.5, f[0], f[1] + f[3]); c.stroke(); }
      for (const f of M.FIREFLIES) { c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(f[0], f[1], f[2] * 1.05, 0, 7); c.fill(); c.fillStyle = '#fff0a0'; c.beginPath(); c.arc(f[0] - f[2] * 0.2, f[1] - f[2] * 0.2, f[2] * 0.5, 0, 7); c.fill(); } }), 0, 400, DW, DH - 400, { ox: DW / 2, oy: DH, depth: 0.6 });
    // glowing bulbs (lantern plants) and lit windows: animated glows that also warm their surroundings
    const glow = (x, y, r, col, depth, light) => {
      const gm = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), premult(new THREE.ShaderMaterial({ vertexShader: plainVert, fragmentShader: glowFrag, blending: THREE.AdditiveBlending, uniforms: { uA: { value: 1 }, uC: { value: new THREE.Vector3(...col) } } })));
      gm.position.set(x, -y, 0); gm.renderOrder = this.order++; gm.userData = { depth, bx: x, flick: Math.random() * 6, light }; scene.add(gm); this.glows.push(gm); this.movers.push(gm); return gm;
    };
    M.FIREFLIES.forEach(([x, y, rr]) => { glow(x, y, rr * 4, [1, 0.7, 0.2], depthAt(y + 40), { r: 60 + rr * 8, a: 0.45 }).userData.plant = true; });
    const groups = [];
    for (const wn of BG.windows) { const x = wn[0] + wn[2] / 2, y = wn[1] + wn[3] / 2; let gp = groups.find((q) => Math.hypot(q.x - x, q.y - y) < 70); if (!gp) groups.push(gp = { x, y, n: 0, sx: 0, sy: 0 }); gp.sx += x; gp.sy += y; gp.n++; }
    groups.forEach((gp) => { this.glows.push({ isLight: true, userData: { depth: 0.15, bx: gp.sx / gp.n, y: gp.sy / gp.n, light: { r: 50 + gp.n * 8, a: 0.5 }, flick: gp.n } }); });
    await this.addSides('front', { order: this.order++ });
    // fireflies in the air
    const nf = this.WW / DW * 18; this.flies = Array.from({ length: nf }, (_, i) => ({ x: this.WX0 + Math.random() * this.WW, y: 470 + Math.random() * 420, p: Math.random() * 100, sp: 0.4 + Math.random() * 0.6, ph: Math.random() * 6.28 }));
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nf * 3), 3)); fg.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(nf), 1));
    this.flyPts = new THREE.Points(fg, premult(new THREE.ShaderMaterial({ vertexShader: flyVert, fragmentShader: flyFrag, blending: THREE.AdditiveBlending, uniforms: { uPx: { value: pxu * 0.6 } } })));
    this.flyPts.frustumCulled = false; this.flyPts.renderOrder = this.order++; scene.add(this.flyPts);
    const frontOrder = this.order++;
    for (const t of PROPS.filter((q) => /^leaves/.test(q.name))) { this.order = frontOrder + 0.5; this.layer(t.canvas, ...t.box, { ox: t.cx, oy: t.baseY, depth: 0.95, sway: 0.8, segs: 4, ph: t.cx * 0.02, form: 0.35 }); }
    this.addSides('leaves', { order: frontOrder + 0.7 });
    this.order = frontOrder + 1;
    // mist: behind the far hills' feet, in the dip below the big tree, and low over the foreground
    this.mists = [];
    const mist = (y, h, density, speed, scale, ord, depth) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(this.WW + 160, h * 2), premult(new THREE.ShaderMaterial({ vertexShader: plainVert, fragmentShader: mistFrag,
        uniforms: { uTime: S.uTime, uIl: S.uIl, uL: S.uL, uWarmC: S.uWarmC, uWarmK: S.uWarmK, uDen: { value: density }, uSpeed: { value: speed }, uScale: { value: scale } } })));
      const mx = this.WX0 + this.WW / 2; m.position.set(mx, -y, 0); m.renderOrder = ord; m.userData = { depth, bx: mx, density }; scene.add(m); this.mists.push(m); this.movers.push(m);
    };
    mist(520, 90, 0.7, 1, 0.9, mistOrder1, 0.2); mist(640, 120, 0.45, 1.3, 0.8, mistOrder2, 0.45); mist(905, 120, 0.4, 2, 0.6, frontOrder, 0.9);
    // the dialog, as in the original
    this.dialogMesh = this.layer(this.paintRect(440, 716, 672, 149, (c) => M.drawDialog(c, { t: 0 })), 440, 716, 672, 149, { ox: 776, oy: 790, depth: 0, lit: false });
    this.dialogMesh.position.set(776, -790, 0);
    this.dialogMesh.renderOrder = this.order++ + 1000;
    { // keep the whole dialog on screen: on narrow views it shrinks to fit and sits at the bottom centre
      const fit = Math.min(1, vw * 0.94 / 672), v = this.view;
      if (fit < 1 || v.x0 > 440 || v.x0 + v.w < 1112) { this.dialogMesh.scale.set(fit, fit, 1); this.dialogMesh.position.set(v.x0 + v.w / 2 - 0 * fit, -(v.y0 + v.h - (865 - 790) * fit - 18), 0); }
      this.dialogMesh.userData.fixed = true;
    }
    { this.dialogMesh.userData.sx = this.dialogMesh.position.x; this.view0 = { ...this.view }; this._scrolled = 0;
    }
    this.portrait = null;
    if (!drawn) {   // the speaker in the dialog is the big sheep itself, alive in its round window
      const q = new LivingSheep({ size: 150, px: this.k2, seed: 5, face: 0, leap: 0, calm: true, nap: false, box: [-57, 47, 18, 122], ...LOOKS[1] });
      const pm = new THREE.Mesh(new THREE.PlaneGeometry(104, 104), premult(new THREE.ShaderMaterial({ vertexShader: plainVert, uniforms: { map: { value: q.rt.texture } },
        fragmentShader: `uniform sampler2D map; varying vec2 vUv; void main(){ vec4 c = texture2D(map, vUv); vec3 sky = mix(vec3(.788, .827, .863), vec3(.663, .741, .824), vUv.y);
          float d = length(vUv - .5) * 104., w = fwidth(d), a = 1. - smoothstep(50.8 - w, 50.8 + w, d); gl_FragColor = vec4(sky * (1. - c.a) + c.rgb, 1.) * a; }` })));
      pm.position.set(518 - 776, -(790.5 - 790), 0); pm.renderOrder = this.dialogMesh.renderOrder + 1; this.dialogMesh.add(pm); this.portrait = q;
    }
    // owl, seeds, shooting stars
    this.extras = new Extras(scene, S, this.WW, pxu, this.seed, { pond: null, tree: this.treeInfo, frontOrder, skyOrder, firstShoot: this.firstShoot, x0: this.WX0 }); this.extras.view = this.view;
    this.addSides('done', { pxu });
    await step(0.95);

    // post: bloom on what glows only, then palette, paper grain and vignette
    for (const o of [this.stars, this.flyPts, ...this.sparkles, ...this.glows.filter((g) => g.isMesh)]) o.layers.enable(1);
    const bc = this.bloomComposer = new EffectComposer(r); bc.renderToScreen = false; bc.setPixelRatio(dpr * 0.5); bc.setSize(cssW, cssH);
    bc.addPass(new RenderPass(scene, this.camera)); this.bloom = new UnrealBloomPass(new THREE.Vector2(cssW * dpr * 0.5, cssH * dpr * 0.5), this.glow, 0.7, 0); bc.addPass(this.bloom);
    const comp = this.composer = new EffectComposer(r); comp.setPixelRatio(dpr); comp.setSize(cssW, cssH); comp.addPass(new RenderPass(scene, this.camera));
    this.finish = new ShaderPass({ uniforms: { tDiffuse: { value: null }, tBloom: { value: null }, uTime: { value: 0 }, uPal: { value: 1 }, uPaper: { value: 1 }, uVig: { value: 0.4 }, uFocusOn: S.uFocusOn, uRes: { value: new THREE.Vector2(cssW * dpr, cssH * dpr) } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: finishFrag });
    comp.addPass(this.finish);
    this.applySettings();
  }

  bbox(rings) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const r of rings) { const v = r.split(',').map(Number); let x = v[0], y = v[1]; for (let i = 0; i < v.length; i += 2) { if (i) { x += v[i]; y += v[i + 1]; } x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } } return [x0, y0, x1, y1]; }

  makeMoon() {
    const M = window.Meadow, R = 118, m = R * 2.3;
    if (this.moonMesh) { this.scene.remove(this.moonMesh); this.moonMesh.geometry.dispose(); this.moonMesh.material.uniforms.map.value.dispose(); this.movers = this.movers.filter((o) => o !== this.moonMesh); }
    const c = (this.fx.outline ? (...a) => this.paintRect(...a.slice(1)) : (...a) => this.baked(...a))('moon', 242 - m, 153 - m, m * 2, m * 2, (cx) => {    // the drawing kit's moon (measured tones, solid, no outline)
      const sz = R / 200; renderElement(cx, kitMoon(), { x: 242, y: 153 + 200 * sz, size: sz, dpr: cx.getTransform().a });
      if (this.fx.outline) { cx.strokeStyle = 'rgba(150,180,240,0.55)'; cx.lineWidth = 5; cx.beginPath(); cx.arc(242, 153, R * 1.01, 0, 7); cx.stroke(); } });
    const save = this.order; this.order = this.moonOrder;
    this.moonMesh = this.layer(c, 242 - m, 153 - m, m * 2, m * 2, { ox: 242, oy: 153, depth: 0.02, lit: false });
    const tex = this.moonMesh.material.uniforms.map.value; this.moonMesh.material.dispose();
    this.moonMesh.material = premult(new THREE.ShaderMaterial({ vertexShader: moonVert, fragmentShader: moonFrag, uniforms: { map: { value: tex }, uSky: { value: this.skyTex }, uA: { value: 1 }, uWorld: this.S.uWorld } }));
    this.order = save;
  }

  applySettings() {
    if (!this.finish) return;
    const S = this.S, fx = this.fx;
    S.uK.value = this.k; S.uWind.value = this.wind; S.uWarmK.value = 0.6 + 0.4 * this.k;
    S.uLightOn.value = +fx.moonlight; for (const sh of this.shadows || []) sh.visible = fx.moonlight; S.uDepthOn.value = +fx.depth; S.uFocusOn.value = +fx.focus; S.uDewOn.value = +fx.reflect; S.uSkyOn.value = +fx.sky;
    this.finish.uniforms.uPal.value = 0.3 * fx.palette; this.finish.uniforms.uPaper.value = 0.45 * fx.paper;   // gentle here: the painting's greens and deep blue lead
    for (const m of this.mists) m.material.uniforms.uDen.value = m.userData.density * this.mist;
    this.bloom.strength = this.glow; this.flyPts.visible = this.fireflies; this.dialogMesh.visible = this.dialog;
    this.extras.set({ pond: false, life: fx.life });
  }
  // a tap at design point (x, y): the 3D sheep there hops; true when one was hit
  tapSheep(x, y) {
    for (const { q, s } of this.living || []) if (Math.hypot((x - s.x) / 0.55, (y - (s.y - s.size * 0.47)) / 0.5) < s.size) { q.hop(); return true; }
    return false;
  }
  setOutline() { this.makeMoon(); }
  // where on the arc a dragged moon rejoins it: the arc point straight below/above it
  arcFrom(x) { const A = this.arc; A.p = Math.max(0.05, Math.min(0.95, (x - A.x0) / (A.x1 - A.x0))); }

  frame(t, dt) {
    const S = this.S; S.uTime.value = t;
    const target = this.pointerT != null ? this.pointerT : 0.6 * Math.sin(t * 0.07);
    this.cam += (target - this.cam) * Math.min(1, dt * 1.8);
    const shift = (d) => -this.cam * d * PAR;
    S.uCam.value = this.cam * PAR / DW;
    for (const m of this.movers) if (m !== this.moonMesh && m !== this.dialogMesh) m.position.x = m.userData.bx + shift(m.userData.depth);
    if (this.scroll !== this._scrolled) {
      this._scrolled = this.scroll; const v0 = this.view0, x0 = v0.x0 + this.scroll;
      this.camera.left = x0; this.camera.right = x0 + v0.w; this.camera.updateProjectionMatrix(); this.view.x0 = x0;
      this.dialogMesh.position.x = this.dialogMesh.userData.sx + this.scroll;
    }
    const A = this.arc;
    if (A.on && !A.held) {
      A.p += dt / A.period; if (A.p > 1) A.p -= 1;
      const x = A.x0 + (A.x1 - A.x0) * A.p, y = A.yLow - (A.yLow - A.yTop) * Math.sin(Math.PI * A.p), k = Math.min(1, dt * 1.2);
      if (A.snap || Math.abs(this.moon.x - x) > 400) { A.snap = false; this.moon.x = x; this.moon.y = y; }          // wrapped round: jump (it is faded out there)
      this.moon.x += (x - this.moon.x) * k; this.moon.y += (y - this.moon.y) * k;
    }
    const mw = this.mw; mw.x = this.moon.x + this.scroll; mw.y = this.moon.y;                        // the moon is far away: it stays put on screen
    this.moonMesh.position.set(mw.x, -mw.y, 0); S.uMoon.value.set(mw.x, -mw.y);
    for (const m of this.sparkles) m.material.uniforms.uA.value = (0.8 + 0.2 * Math.sin(t * 2 + m.userData.ph * 7)) * Math.min(1, Math.max(0, (Math.hypot(m.position.x - mw.x, m.position.y + mw.y) - 112) / 14));   // stars are farther than the moon: it covers them
    for (const m of this.sheep) {
      const s = m.userData.s, blink = ((t + s.ph) % 4.2) < 0.15, u = m.material.uniforms;
      u.map.value = m.userData.tex[blink ? 1 : 0];
      if (!m.userData.peek) { m.position.y = -s.y + Math.sin(t * 2 + s.seed) * 1.5; m.scale.set(1 + 0.006 * Math.sin(t * 1.5 + s.seed), 1 + 0.014 * Math.sin(t * 1.5 + s.seed), 1); }
    }
    for (const { q, m, s, contact, sh } of this.living) {
      q.update(t, dt); if (s.x + s.size > this.view.x0 && s.x - s.size < this.view.x0 + this.view.w) q.draw(this.renderer, this.fx.moonlight ? [mw.x - s.x, s.y - s.size * 0.45 - q.up - mw.y] : null);
      m.position.y = -s.y + q.up; m.rotation.z = q.tilt;
      const near = 1 / (1 + q.up / (s.size * 0.35)); if (contact) contact.material.uniforms.uA.value = near; if (sh) sh.material.uniforms.uA.value = 0.3 * near;
    }
    if (this.portrait && this.dialog) { this.portrait.update(t, dt); this.portrait.draw(this.renderer, null); }
    // lights
    let n = 0; const L = S.uL.value, vc = this.view.x0 + this.view.w / 2, vr = this.view.w / 2 + 220, near = (x) => Math.abs(x - vc) < vr;
    for (const g of this.glows) {
      const d = g.userData, cur = 0.86 + 0.08 * Math.sin(t * 7 + d.flick) + 0.06 * Math.sin(t * 13.7 + d.flick * 2);
      if (g.isMesh) g.material.uniforms.uA.value = (d.win ? 0.45 : d.plant ? 0.32 : 1) * cur;
      if (d.light && n < NL && near(d.bx)) L[n++].set(d.bx + shift(d.depth), -(g.isMesh ? -g.position.y : d.y), d.light.r, d.light.a * cur);
    }
    const pos = this.flyPts.geometry.attributes.position, br = this.flyPts.geometry.attributes.aB, fs = shift(0.7);
    for (let i = 0; i < this.flies.length; i++) {
      const f = this.flies[i], tt = t * f.sp + f.p;
      const x = f.x + Math.sin(tt * 0.7) * 60 + Math.sin(tt * 1.9 + f.ph) * 18 + fs, y = f.y + Math.sin(tt * 0.9 + f.ph) * 35 + Math.cos(tt * 2.3) * 10;
      const b = this.fireflies ? Math.max(0, Math.sin(tt * 1.6 + f.ph)) ** 1.5 : 0;
      pos.setXYZ(i, x, -y, 0); br.setX(i, b); if (n < NL && b > 0.02 && near(x)) L[n++].set(x, -y, 45, 0.45 * b);
    }
    pos.needsUpdate = true; br.needsUpdate = true;
    for (; n < NL; n++) L[n].w = 0;
    this.extras.update(t, dt, shift, this.wind);
    this.sidesFrame(t, dt, shift);
    this.finish.uniforms.uTime.value = t;
    const cam = this.camera; cam.layers.set(1); this.bloomComposer.render(dt); cam.layers.set(0);
    this.finish.uniforms.tBloom.value = this.bloomComposer.readBuffer.texture;
    this.composer.render(dt);
  }

  toScene(e) { const r = this.canvas.getBoundingClientRect(), v = this.view; return [v.x0 + (e.clientX - r.left) / r.width * v.w, v.y0 + (e.clientY - r.top) / r.height * v.h]; }
  get W() { return DW; }

  dispose() {
    this.scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { const u = o.material.uniforms; if (u && u.map && u.map.value) u.map.value.dispose(); o.material.dispose(); } });
    for (const { q } of this.living || []) q.dispose(); if (this.portrait) this.portrait.dispose();
    if (this.composer) this.composer.dispose(); if (this.bloomComposer) this.bloomComposer.dispose();
  }
}
