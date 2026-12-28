// What the player sees of the world: where the view stands and how far it is zoomed.
// A part of Level (level.js), which takes over these methods; `this` is the level.
import { L0, R1, WW, VH, FLOOR } from './bounds.js';
import { HIGHEST } from './climbplan.js';
import { clamp, smooth } from './util.js';

export class Camera {
  resize() {
    const w = this.canvas.clientWidth || innerWidth,
      h = this.canvas.clientHeight || innerHeight,
      dpr = Math.min(devicePixelRatio || 1, 2) * (this.res || 1);
    this.W = w;
    this.H = h;
    this.dpr = dpr;
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.asp = w / h;
    this.maxVh = 3400; // the high mountain from foot to tip; any further out there is only sky
    this.minVh = 420;
    this.vh = Math.min(this.vh, this.maxVh);
    this.clampCam();
  }
  // ---- camera: cx = middle of the view, cy = how far it is moved up from its resting height, vh = how much height it shows
  bottom(vh = this.vh) {
    // an upright screen has height to spare: a little more meadow, a little less sky
    const base = VH + (this.asp < 1 ? 70 * smooth(600, 800, vh) : 0);
    return vh > VH ? Math.min(FLOOR, base + (vh - VH) * 0.34) : base;
  }
  clampCam() {
    const w = this.vh * this.asp;
    this.cx = w >= WW ? (L0 + R1) / 2 : clamp(this.cx, L0 + w / 2, R1 - w / 2);
    const R = this.story?.roam; // in the story there is only a part of the world
    if (R) this.cx = clamp(this.cx, R.l + w / 2, Math.max(R.l + w / 2, R.r - w / 2));
    this.cy = clamp(this.cy, Math.min(0, this.story?.eye?.cy ?? 0), Math.max(0, VH - this.vh + HIGHEST * smooth(7400, 8500, this.cx)));
  }
  setView() {
    const v = this.view,
      S = this.S;
    v.w = this.vh * this.asp;
    v.h = this.vh;
    v.x0 = this.cx - v.w / 2;
    v.y0 = this.bottom() - this.cy - v.h - (this.lift || 0);
    const c = this.cam;
    c.left = v.x0;
    c.right = v.x0 + v.w;
    c.top = -v.y0;
    c.bottom = -(v.y0 + v.h);
    c.updateProjectionMatrix();
    this.upx = (this.H * this.dpr) / this.vh; // device pixels per world unit
  }
  toWorld(px, py) {
    const v = this.view;
    return [v.x0 + (px / this.W) * v.w, v.y0 + (py / this.H) * v.h];
  }
  // zoom to show height vh, keeping the world point under the screen point (px, py) in place
  zoomTo(vh, px = this.W / 2, py = this.H / 2) {
    const [wx, wy] = this.toWorld(px, py);
    this.vh = clamp(vh, this.minVh, this.maxVh);
    const w = this.vh * this.asp;
    this.cx = wx - (px / this.W - 0.5) * w;
    this.cy = this.bottom() - this.vh - (wy - (py / this.H) * this.vh);
    this.clampCam();
    this.setView();
  }
}
