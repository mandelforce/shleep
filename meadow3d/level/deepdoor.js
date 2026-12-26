// Stands in for the deep wood until somebody goes near it: its code and its whole story are a fifth of all our script, and most evenings nobody asks for them.
// To the level it is a room like the others (visits.js); once fetched, it passes everything on.
export class DeepDoor {
  constructor(...args) {
    this.args = args;
    this.real = null;
    this.busy = false;
  }
  get state() {
    return this.real ? this.real.state : this.busy ? 1 : 0;
  }
  get on() {
    return !!this.real && this.real.on;
  }
  load() {
    if (this.real) {
      this.real.load();
      return;
    }
    if (this.busy) return;
    this.busy = true;
    import('./deep/deep.js').then(
      ({ Deep }) => {
        this.real = new Deep(...this.args);
        this.real.onOut = () => this.onOut();
        this.real.wake();
        this.real.load();
        this.busy = false;
      },
      () => {
        this.busy = false; // no connection: the sheep comes back, the next tap tries again
      },
    );
  }
  wake() {
    if (this.real) this.real.wake();
  }
  enter() {
    this.real.enter();
  }
  leave() {
    this.real.leave();
  }
  free() {
    this.real.free();
  }
  pan() {}
  glide() {}
  tap(...a) {
    this.real.tap(...a);
  }
  frame(...a) {
    this.real.frame(...a);
  }
}
