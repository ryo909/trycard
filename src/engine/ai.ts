// ========================================
// Enemy AI
// ========================================

import type { BattleState, Enemy, Owner } from './types';
import { getCardById } from './cardUtils';
import { normalSummon, activateSpell, setTrap } from './battle';
import { HIGH_DEF_THRESHOLD, MONSTER_ZONE_COUNT, ST_ZONE_COUNT } from './rules';

/**
 * Execute AI's main phase
 */
export function executeAiMainPhase(state: BattleState, enemy: Enemy): void {
    const owner: Owner = 'E';
    const profile = enemy.aiProfile;

    // 1. Try to summon a monster
    aiSummon(state, owner, profile.summonPositionRule);

    // 2. Try to activate spells
    aiActivateSpell(state, owner, profile.spellMaxPerTurn);

    // 3. Try to set traps
    aiSetTrap(state, owner, profile.setTrapMaxPerTurn);
}

/**
 * AI summon logic
 */
function aiSummon(
    state: BattleState,
    owner: Owner,
    positionRule: 'basic' | 'defIfHighDefElseAtk'
): void {
    // Find empty monster zone
    let emptyZone = -1;
    for (let i = 0; i < MONSTER_ZONE_COUNT; i++) {
        if (state.zones.monster[owner][i] === null) {
            emptyZone = i;
            break;
        }
    }
    if (emptyZone === -1) return;

    // Find a monster in hand
    for (const cardId of state.hand[owner]) {
        const card = getCardById(cardId);
        if (card?.kind === 'monster') {
            // Determine position
            let position: 'ATK' | 'DEF' = 'ATK';
            if (positionRule === 'defIfHighDefElseAtk') {
                if ((card.def || 0) >= HIGH_DEF_THRESHOLD) {
                    position = 'DEF';
                }
            } else if (positionRule === 'basic') {
                if ((card.def || 0) >= 1700) {
                    position = 'DEF';
                }
            }

            normalSummon(state, cardId, emptyZone, position);
            return;
        }
    }
}

// Spell priority (higher = better)
const SPELL_PRIORITY: Record<string, number> = {
    S02: 4, // 論点ロック - ATK buff
    S04: 3, // 冷笑フィールド - enemy ATK down
    S03: 2, // お気持ちブースト - heal
    S01: 1, // 引用リンク貼り - draw
};

/**
 * AI spell activation logic
 */
function aiActivateSpell(
    state: BattleState,
    owner: Owner,
    maxPerTurn: number
): void {
    let usedThisTurn = 0;

    // Sort spells by priority
    const spells = state.hand[owner]
        .filter(id => getCardById(id)?.kind === 'spell')
        .sort((a, b) => (SPELL_PRIORITY[b] || 0) - (SPELL_PRIORITY[a] || 0));

    for (const cardId of spells) {
        if (usedThisTurn >= maxPerTurn) break;

        const card = getCardById(cardId);
        if (!card) continue;

        // Check if spell is worth using
        if (shouldUseSpell(state, owner, cardId)) {
            if (activateSpell(state, cardId)) {
                usedThisTurn++;
            }
        }
    }
}

/**
 * Check if AI should use a spell
 */
function shouldUseSpell(
    state: BattleState,
    owner: Owner,
    cardId: string
): boolean {
    const hasMonsters = state.zones.monster[owner].some(m => m !== null);
    const opponentHasMonsters = state.zones.monster[owner === 'P' ? 'E' : 'P'].some(m => m !== null);

    switch (cardId) {
        case 'S02': // ATK buff - need own monster
            return hasMonsters;
        case 'S04': // Enemy ATK down - need enemy monster
            return opponentHasMonsters;
        case 'S03': // Heal - always useful
            return true;
        case 'S01': // Draw - always useful
            return true;
        default:
            return true;
    }
}

/**
 * AI trap set logic
 */
function aiSetTrap(
    state: BattleState,
    owner: Owner,
    maxPerTurn: number
): void {
    let usedThisTurn = 0;

    // Find empty ST zone
    let emptyZone = -1;
    for (let i = 0; i < ST_ZONE_COUNT; i++) {
        if (state.zones.st[owner][i] === null) {
            emptyZone = i;
            break;
        }
    }
    if (emptyZone === -1) return;

    // Find traps in hand
    for (const cardId of state.hand[owner]) {
        if (usedThisTurn >= maxPerTurn) break;

        const card = getCardById(cardId);
        if (card?.kind === 'trap') {
            if (setTrap(state, cardId, emptyZone)) {
                usedThisTurn++;
                // Find next empty zone
                for (let i = emptyZone + 1; i < ST_ZONE_COUNT; i++) {
                    if (state.zones.st[owner][i] === null) {
                        emptyZone = i;
                        break;
                    }
                }
            }
        }
    }
}
