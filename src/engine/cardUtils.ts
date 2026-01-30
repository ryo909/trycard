// ========================================
// Card Utilities
// ========================================

import type { Card } from './types';
import cardsData from '../data/cards.json';

// Cache for quick lookup
const cardMap = new Map<string, Card>();

// Initialize card map
for (const card of cardsData.cards as Card[]) {
    cardMap.set(card.id, card);
}

/**
 * Get card by ID
 */
export function getCardById(id: string): Card | undefined {
    return cardMap.get(id);
}

/**
 * Get all cards
 */
export function getAllCards(): Card[] {
    return cardsData.cards as Card[];
}

/**
 * Get cards by kind
 */
export function getCardsByKind(kind: 'monster' | 'spell' | 'trap'): Card[] {
    return (cardsData.cards as Card[]).filter(c => c.kind === kind);
}

/**
 * Get effective ATK with buffs
 */
export function getEffectiveAtk(
    baseAtk: number,
    buffs: { atk: number; def: number }[]
): number {
    let total = baseAtk;
    for (const buff of buffs) {
        total += buff.atk;
    }
    return Math.max(0, total);
}

/**
 * Get effective DEF with buffs
 */
export function getEffectiveDef(
    baseDef: number,
    buffs: { atk: number; def: number }[]
): number {
    let total = baseDef;
    for (const buff of buffs) {
        total += buff.def;
    }
    return Math.max(0, total);
}
