/**
 * Deterministic serializable PRNG (Mulberry32).
 * Allows exact reproducibility in tests, level seeds, and saved mid-attempt resumes.
 */
export function nextRandom(state: number): { value: number; nextState: number } {
  let t = (state + 0x6d2b79f5) | 0;
  const nextState = t;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, nextState };
}

export function randomInt(state: number, maxExclusive: number): { value: number; nextState: number } {
  if (maxExclusive <= 1) {
    return { value: 0, nextState: state };
  }
  const { value, nextState } = nextRandom(state);
  return { value: Math.floor(value * maxExclusive), nextState };
}

export function pickRandom<T>(state: number, items: readonly T[]): { item: T; nextState: number } {
  const { value, nextState } = randomInt(state, items.length);
  return { item: items[value], nextState };
}
