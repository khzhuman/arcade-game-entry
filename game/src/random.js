// NOVA LOOP — random.js
// A small seeded RNG (mulberry32) so the staged screenshot states and the
// starfield are exactly reproducible from a seed. Real play uses a random
// seed; ?shot= states use seed 1.
window.NL = window.NL || {};

NL.makeRng = function (seed) {
  let a = seed >>> 0;
  const next = function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next: next,
    // Float in [min, max).
    range: function (min, max) { return min + next() * (max - min); },
    // Integer in [min, max] inclusive.
    int: function (min, max) { return Math.floor(min + next() * (max - min + 1)); },
    // Pick one item from an array.
    pick: function (arr) { return arr[Math.floor(next() * arr.length)]; }
  };
};
