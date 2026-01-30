// ========================================
// Seeded Random Number Generator
// xmur3 + mulberry32 implementation
// ========================================

/**
 * xmur3 hash function - converts string to seed
 */
export function xmur3(str: string): () => number {
    let h = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i++) {
        h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
        h = (h << 13) | (h >>> 19);
    }
    return function () {
        h = Math.imul(h ^ (h >>> 16), 2246822507);
        h = Math.imul(h ^ (h >>> 13), 3266489909);
        return (h ^= h >>> 16) >>> 0;
    };
}

/**
 * mulberry32 PRNG
 */
export function mulberry32(a: number): () => number {
    return function () {
        let t = (a += 0x6d2b79f5);
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/**
 * Create a seeded random function from a string seed
 */
export function createRng(seed: string): () => number {
    const seedFn = xmur3(seed);
    return mulberry32(seedFn());
}

/**
 * Seeded RNG class for convenience
 */
export class SeededRng {
    private rng: () => number;

    constructor(seed: string) {
        this.rng = createRng(seed);
    }

    /** Returns a random float [0, 1) */
    random(): number {
        return this.rng();
    }

    /** Returns a random integer [min, max] inclusive */
    randomInt(min: number, max: number): number {
        return Math.floor(this.rng() * (max - min + 1)) + min;
    }

    /** Shuffle an array in place */
    shuffle<T>(array: T[]): T[] {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(this.rng() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
        return array;
    }

    /** Pick a random element from an array */
    pick<T>(array: T[]): T {
        return array[Math.floor(this.rng() * array.length)];
    }
}

/**
 * Global battle RNG - reset at battle start
 */
let battleRng: SeededRng = new SeededRng('default');

export function setBattleRng(seed: string): void {
    battleRng = new SeededRng(seed);
}

export function getBattleRng(): SeededRng {
    return battleRng;
}
