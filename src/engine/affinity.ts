// ========================================
// Element Affinity (三すくみ)
// logic > sarcasm > emotion > logic
// ========================================

import type { Element } from './types';

/**
 * Get the element that the attacker has advantage against
 */
const ADVANTAGE_MAP: Record<Element, Element> = {
    logic: 'sarcasm',
    sarcasm: 'emotion',
    emotion: 'logic',
};

/**
 * Calculate affinity multiplier
 * @param attacker - Attacker's element
 * @param defender - Defender's element
 * @returns 1.25 if advantageous, 0.8 if disadvantageous, 1.0 otherwise
 */
export function getAffinityMultiplier(
    attacker: Element | undefined,
    defender: Element | undefined
): number {
    if (!attacker || !defender) return 1.0;

    // Attacker has advantage
    if (ADVANTAGE_MAP[attacker] === defender) {
        return 1.25;
    }

    // Attacker is at disadvantage (defender has advantage)
    if (ADVANTAGE_MAP[defender] === attacker) {
        return 0.8;
    }

    return 1.0;
}

/**
 * Check if attacker has advantage
 */
export function hasAdvantage(
    attacker: Element | undefined,
    defender: Element | undefined
): boolean {
    if (!attacker || !defender) return false;
    return ADVANTAGE_MAP[attacker] === defender;
}

/**
 * Check if attacker is at disadvantage
 */
export function hasDisadvantage(
    attacker: Element | undefined,
    defender: Element | undefined
): boolean {
    if (!attacker || !defender) return false;
    return ADVANTAGE_MAP[defender] === attacker;
}

/**
 * Get affinity description
 */
export function getAffinityDescription(
    attacker: Element | undefined,
    defender: Element | undefined
): string {
    if (!attacker || !defender) return '';

    if (hasAdvantage(attacker, defender)) {
        return '有利 (×1.25)';
    }
    if (hasDisadvantage(attacker, defender)) {
        return '不利 (×0.8)';
    }
    return '';
}
