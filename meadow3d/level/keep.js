// What stays until the next evening, in this browser only: the hats in the bag, who wears which, whether the sound is off.
const NAME = 'shleep',
  fresh = { v: 1, mute: false, bag: [], worn: {}, stock: null, made: 0, nights: 0 };
let got = null;
try {
  got = JSON.parse(localStorage.getItem(NAME));
} catch {
  /* a private window, or something else wrote there: begin anew */
}
const ok = got && got.v === 1 && Array.isArray(got.bag) && got.worn && typeof got.worn === 'object';
export const keep = { ...fresh, ...(ok ? got : {}) };
export function save() {
  try {
    localStorage.setItem(NAME, JSON.stringify(keep));
  } catch {
    /* nowhere to keep it: it lasts until the page is closed */
  }
}
