// A tiny seeded random number generator, so a screenshot seed always paints the
// same gulls, stars and wave shimmer. Mulberry32: small, fast, deterministic.
export function createRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A number in [min, max) from a seeded generator. */
export function range(random, min, max) {
  return min + random() * (max - min);
}

/** Pick one entry of an array from a seeded generator. */
export function pick(random, items) {
  return items[Math.floor(random() * items.length)];
}
