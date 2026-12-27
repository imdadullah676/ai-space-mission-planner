/**
 * Deterministic Seeded Pseudo-Random Number Generator (Mulberry32).
 * Enables reproducible experiments for BS Data Science evaluation and viva demos.
 */
export class SeededRNG {
  private state: number;

  constructor(seed: number) {
    // Normalize seed to a 32-bit unsigned integer
    this.state = (Math.floor(seed) >>> 0) || 42;
  }

  /** Returns a float uniformly distributed in [0, 1) */
  next(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Returns a float uniformly distributed in [min, max) */
  range(min: number, max: number): number {
    return min + this.next() * (max - min);
  }

  /** Returns an integer uniformly distributed in [min, max] inclusive */
  int(min: number, max: number): number {
    return Math.floor(this.range(min, max + 1));
  }

  /** Picks a random element from a non-empty array */
  pick<T>(items: readonly T[]): T {
    return items[this.int(0, items.length - 1)];
  }

  /** Returns true with probability p */
  chance(p: number): boolean {
    return this.next() < p;
  }
}

export function hashSeed(...parts: (string | number)[]): number {
  let h = 2166136261 >>> 0;
  const text = parts.join('|');
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) || 1337;
}
