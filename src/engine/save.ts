// ========================================
// LocalStorage Save Management
// ========================================

import type { SaveState } from './types';
import cardsData from '../data/cards.json';

const SAVE_KEY = 'rvb_save_v1';
const ART_CACHE_KEY = 'artCache_v1';

/**
 * Get default save state (all 20 cards owned with qty 1)
 */
export function getDefaultSave(): SaveState {
    const ownedCards: Record<string, number> = {};

    // All cards start with quantity 1
    for (const card of cardsData.cards) {
        ownedCards[card.id] = 1;
    }

    // Default deck: first 10 cards
    const defaultDeck = cardsData.cards.slice(0, 10).map(c => c.id);

    return {
        ownedCards,
        deck: defaultDeck,
        progress: { wins: 0, losses: 0 },
        settings: { speed: 1, autoMode: false },
    };
}

/**
 * Load save from localStorage
 */
export function loadSave(): SaveState {
    try {
        const data = localStorage.getItem(SAVE_KEY);
        if (data) {
            const parsed = JSON.parse(data) as SaveState;
            // Validate deck size
            if (parsed.deck.length !== 10) {
                parsed.deck = getDefaultSave().deck;
            }
            return parsed;
        }
    } catch (e) {
        console.error('Failed to load save:', e);
    }
    return getDefaultSave();
}

/**
 * Save to localStorage
 */
export function saveSave(state: SaveState): void {
    try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch (e) {
        console.error('Failed to save:', e);
    }
}

/**
 * Reset save to default
 */
export function resetSave(): SaveState {
    const defaultState = getDefaultSave();
    saveSave(defaultState);
    return defaultState;
}

// ========================================
// Art Cache Management
// ========================================

export type ArtCache = Record<string, string>;

/**
 * Load art cache from localStorage
 */
export function loadArtCache(): ArtCache {
    try {
        const data = localStorage.getItem(ART_CACHE_KEY);
        if (data) {
            return JSON.parse(data) as ArtCache;
        }
    } catch (e) {
        console.error('Failed to load art cache:', e);
    }
    return {};
}

/**
 * Save art to cache
 */
export function saveArtToCache(cardId: string, dataUrl: string): void {
    try {
        const cache = loadArtCache();
        cache[cardId] = dataUrl;
        localStorage.setItem(ART_CACHE_KEY, JSON.stringify(cache));
    } catch (e) {
        console.error('Failed to save art cache:', e);
    }
}

/**
 * Get cached art
 */
export function getCachedArt(cardId: string): string | null {
    const cache = loadArtCache();
    return cache[cardId] || null;
}

/**
 * Clear art cache
 */
export function clearArtCache(): void {
    try {
        localStorage.removeItem(ART_CACHE_KEY);
    } catch (e) {
        console.error('Failed to clear art cache:', e);
    }
}
