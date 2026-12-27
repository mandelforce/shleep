// What stays until the next evening, in this browser only: the player's name, the hats in the bag, who wears which,
// and how many claims were denied and accepted in the first dream.
const NAME = 'shleep',
  fresh = { v: 1, bag: [], worn: {}, stock: null, made: 0, nights: 0, name: '', round: 1, denied: 0, accepted: 0 };
let got = null;
try {
  got = JSON.parse(localStorage.getItem(NAME));
} catch {
  /* a private window, or something else wrote there: begin anew */
}
const ok = got && got.v === 1 && Array.isArray(got.bag) && got.worn && typeof got.worn === 'object';
export const keep = { ...fresh, ...(ok ? got : {}) };
delete keep.mute; // from when the sound could be turned off
if (typeof keep.name !== 'string') keep.name = '';
export function save() {
  try {
    localStorage.setItem(NAME, JSON.stringify(keep));
  } catch {
    /* nowhere to keep it: it lasts until the page is closed */
  }
}
