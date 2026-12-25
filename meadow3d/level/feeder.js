// How pictures come from the network onto the graphics card without holding up the drawing.
import * as THREE from 'three';

export const bitmap = async (url) => {
  let b = url;
  if (!(url instanceof Blob)) {
    const r = await fetch(url);
    if (!r.ok) throw new Error(url);
    b = await r.blob();
  }
  return createImageBitmap(b, { premultiplyAlpha: 'premultiply', imageOrientation: 'flipY', colorSpaceConversion: 'none' });
};
export const texFrom = (bmp) => {
  const t = new THREE.Texture(bmp);
  t.flipY = false;
  t.generateMipmaps = false;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
};
export const loadTex = async (url) => texFrom(await bitmap(url));
// a tile's picture goes to the graphics card in strips, a few each frame: one big picture at once would hold up the drawing
export const STRIP = 256,
  BUDGET = 3.2e6; // rows per strip, bytes per frame
export class Feeder {
  constructor(renderer) {
    this.r = renderer;
    this.gl = renderer.getContext();
    this.list = [];
    this.jobs = [];
  }
  // o: late = after everything else that waits; mips, wrapS, wrapT, aniso = how the picture is read
  async load(url, done, fail, o = {}) {
    try {
      const b = await bitmap(url),
        q = { b, y: 0, done, tex: null, o };
      if (o.late) this.list.push(q);
      else {
        let i = this.list.findIndex((e) => e.o.late && !e.tex);
        if (i < 0) i = this.list.length;
        this.list.splice(i, 0, q);
      }
    } catch (e) {
      fail(e);
    }
  }
  // budget: how many bytes may go over now
  feed(budget) {
    const j = this.jobs[0];
    if (j && j.next().done) this.jobs.shift();
    const gl = this.gl,
      st = this.r.state;
    if (!this.list.length) return;
    st.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    st.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    st.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    while (this.list.length && budget > 0) {
      const q = this.list[0],
        { b } = q;
      if (!q.tex) {
        q.w = b.width;
        q.h = b.height;
        q.tex = gl.createTexture();
        st.bindTexture(gl.TEXTURE_2D, q.tex);
        for (const [k, v] of [
          [gl.TEXTURE_MIN_FILTER, q.o.mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR],
          [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
          [gl.TEXTURE_WRAP_S, gl[q.o.wrapS || 'CLAMP_TO_EDGE']],
          [gl.TEXTURE_WRAP_T, gl[q.o.wrapT || 'CLAMP_TO_EDGE']],
        ])
          gl.texParameteri(gl.TEXTURE_2D, k, v);
        const af = q.o.aniso > 1 && gl.getExtension('EXT_texture_filter_anisotropic');
        if (af)
          gl.texParameteri(
            gl.TEXTURE_2D,
            af.TEXTURE_MAX_ANISOTROPY_EXT,
            Math.min(q.o.aniso, gl.getParameter(af.MAX_TEXTURE_MAX_ANISOTROPY_EXT)),
          );
        gl.texStorage2D(gl.TEXTURE_2D, q.o.mips ? 1 + Math.floor(Math.log2(Math.max(q.w, q.h))) : 1, gl.RGBA8, q.w, q.h);
      }
      const n = Math.min(STRIP, q.h - q.y);
      st.bindTexture(gl.TEXTURE_2D, q.tex);
      st.pixelStorei(gl.UNPACK_SKIP_ROWS, q.y);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, q.y, q.w, n, gl.RGBA, gl.UNSIGNED_BYTE, b);
      st.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
      q.y += n;
      budget -= q.w * n * 4;
      if (q.y >= q.h) {
        this.list.shift();
        if (q.o.mips) gl.generateMipmap(gl.TEXTURE_2D);
        b.close && b.close();
        const t = new THREE.ExternalTexture(q.tex);
        t.image = { width: q.w, height: q.h };
        t.free = () => {
          t.dispose();
          gl.deleteTexture(q.tex);
        };
        q.done(t);
      }
    }
  }
}
