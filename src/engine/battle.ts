// ========================================
// Battle Engine
// ========================================

import type {
    BattleState,
    CardInstance,
    Owner,
    Position,
    Phase,
    Enemy,
} from './types';
import {
    DECK_SIZE,
    INITIAL_HAND_SIZE,
    DRAW_PER_TURN,
    MAX_HAND_SIZE,
    MONSTER_ZONE_COUNT,
    ST_ZONE_COUNT,
    PLAYER_INITIAL_LP,
} from './rules';
import { getCardById, getEffectiveAtk, getEffectiveDef } from './cardUtils';
import { getAffinityMultiplier } from './affinity';
import { SeededRng, setBattleRng, getBattleRng } from './rng';
import {
    createEffectContext,
    emitTrigger,
    drawCard,
    sendToGrave,
    addLog,
    getOpponent,
} from './effectRunner';

let instanceCounter = 0;

/**
 * Create a new card instance
 */
export function createInstance(
    cardId: string,
    owner: Owner,
    position: Position = 'ATK'
): CardInstance {
    return {
        instanceId: `${owner}-${cardId}-${++instanceCounter}`,
        cardId,
        owner,
        position,
        hasAttackedThisTurn: false,
        changedPositionThisTurn: false,
        buffs: [],
        faceDown: false,
        armed: false,
        usedEffectsThisTurn: new Set(),
        usedEffectsThisBattle: new Set(),
    };
}

/**
 * Initialize battle state
 */
export function initBattle(
    playerDeck: string[],
    enemy: Enemy,
    seed: string
): BattleState {
    setBattleRng(seed);
    const rng = getBattleRng();

    // Shuffle decks
    const pDeck = rng.shuffle([...playerDeck]);
    const eDeck = rng.shuffle([...enemy.deck]);

    // Draw initial hands
    const pHand = pDeck.splice(0, INITIAL_HAND_SIZE);
    const eHand = eDeck.splice(0, INITIAL_HAND_SIZE);

    const state: BattleState = {
        turn: 1,
        current: 'P',
        phase: 'DRAW',
        lp: { P: PLAYER_INITIAL_LP, E: enemy.lp },
        deck: { P: pDeck, E: eDeck },
        hand: { P: pHand, E: eHand },
        grave: { P: [], E: [] },
        zones: {
            monster: {
                P: Array(MONSTER_ZONE_COUNT).fill(null),
                E: Array(MONSTER_ZONE_COUNT).fill(null),
            },
            st: {
                P: Array(ST_ZONE_COUNT).fill(null),
                E: Array(ST_ZONE_COUNT).fill(null),
            },
        },
        oncePerTurn: {
            normalSummonUsed: false,
            positionChangeUsed: false,
        },
        log: [],
        winner: null,
        effectUsageThisTurn: {},
    };

    addLog(state, 'バトル開始!');
    return state;
}

/**
 * Start a new turn
 */
export function startTurn(state: BattleState): void {
    const owner = state.current;
    state.phase = 'DRAW';

    addLog(state, `--- ターン${state.turn} ${owner === 'P' ? 'プレイヤー' : '敵'} ---`);

    // Draw phase
    if (state.turn > 1 || owner === 'E') {
        // First player doesn't draw on turn 1
        drawCard(state, owner);
    }

    // Check hand overflow
    checkHandOverflow(state, owner);

    // Arm traps that were set last turn
    for (const inst of state.zones.st[owner]) {
        if (inst && inst.faceDown && !inst.armed) {
            inst.armed = true;
        }
    }

    // Reset per-turn flags
    state.oncePerTurn.normalSummonUsed = false;
    state.oncePerTurn.positionChangeUsed = false;
    state.effectUsageThisTurn = {};

    // Reset monster flags
    for (const inst of state.zones.monster[owner]) {
        if (inst) {
            inst.hasAttackedThisTurn = false;
            inst.changedPositionThisTurn = false;
            inst.usedEffectsThisTurn.clear();
        }
    }

    state.phase = 'MAIN';
}

/**
 * Check hand overflow and discard excess
 */
function checkHandOverflow(state: BattleState, owner: Owner): void {
    const rng = getBattleRng();
    while (state.hand[owner].length > MAX_HAND_SIZE) {
        const idx = rng.randomInt(0, state.hand[owner].length - 1);
        const cardId = state.hand[owner].splice(idx, 1)[0];
        state.grave[owner].push(cardId);
        addLog(state, `手札上限超過: ${getCardById(cardId)?.name} を捨てた`);
    }
}

/**
 * Normal summon a monster
 */
export function normalSummon(
    state: BattleState,
    cardId: string,
    zoneIndex: number,
    position: Position
): boolean {
    const owner = state.current;

    // Check if can summon
    if (state.phase !== 'MAIN') return false;
    if (state.oncePerTurn.normalSummonUsed) return false;
    if (state.zones.monster[owner][zoneIndex] !== null) return false;

    // Check if card is in hand
    const handIdx = state.hand[owner].indexOf(cardId);
    if (handIdx === -1) return false;

    const card = getCardById(cardId);
    if (!card || card.kind !== 'monster') return false;

    // Remove from hand
    state.hand[owner].splice(handIdx, 1);

    // Create instance and place
    const instance = createInstance(cardId, owner, position);
    state.zones.monster[owner][zoneIndex] = instance;
    state.oncePerTurn.normalSummonUsed = true;

    addLog(state, `${card.name} を${position === 'ATK' ? '攻撃' : '守備'}表示で召喚!`);

    // Emit ON_SUMMON
    const ctx = createEffectContext(state);
    ctx.source = instance;
    emitTrigger('ON_SUMMON', ctx);

    return true;
}

/**
 * Change monster position
 */
export function changePosition(
    state: BattleState,
    instanceId: string
): boolean {
    const owner = state.current;

    if (state.phase !== 'MAIN') return false;
    if (state.oncePerTurn.positionChangeUsed) return false;

    const inst = state.zones.monster[owner].find(
        i => i?.instanceId === instanceId
    );
    if (!inst) return false;
    if (inst.hasAttackedThisTurn) return false;
    if (inst.changedPositionThisTurn) return false;

    inst.position = inst.position === 'ATK' ? 'DEF' : 'ATK';
    inst.changedPositionThisTurn = true;
    state.oncePerTurn.positionChangeUsed = true;

    const card = getCardById(inst.cardId);
    addLog(state, `${card?.name} を${inst.position === 'ATK' ? '攻撃' : '守備'}表示に変更`);

    return true;
}

/**
 * Activate a spell card
 */
export function activateSpell(state: BattleState, cardId: string): boolean {
    const owner = state.current;

    if (state.phase !== 'MAIN') return false;

    const handIdx = state.hand[owner].indexOf(cardId);
    if (handIdx === -1) return false;

    const card = getCardById(cardId);
    if (!card || card.kind !== 'spell') return false;

    // Remove from hand
    state.hand[owner].splice(handIdx, 1);
    addLog(state, `${card.name} 発動!`);

    // Create context for spell activation
    const ctx = createEffectContext(state);
    ctx.source = { cardId, owner };

    // Check for T02 counter (ON_OPP_ACTIVATE_SPELL_OR_EFFECT)
    const counterCtx = createEffectContext(state);
    counterCtx.source = { cardId, owner };

    // Look for opponent's armed T02
    const opp = getOpponent(owner);
    for (const trapInst of state.zones.st[opp]) {
        if (trapInst && trapInst.armed) {
            const trapCard = getCardById(trapInst.cardId);
            if (trapCard?.id === 'T02') {
                // T02 triggers
                addLog(state, `${trapCard.name} 発動!`);
                counterCtx.flags.activationNegated = true;
                sendToGrave(state, trapInst);
                // Don't resolve spell effects
                state.grave[owner].push(cardId);
                addLog(state, `${card.name} 無効→墓地へ`);
                return true;
            }
        }
    }

    // Resolve spell effects
    emitTrigger('ON_SPELL_ACTIVATE', ctx);

    // Send to grave
    state.grave[owner].push(cardId);

    return true;
}

/**
 * Set a trap card
 */
export function setTrap(
    state: BattleState,
    cardId: string,
    zoneIndex: number
): boolean {
    const owner = state.current;

    if (state.phase !== 'MAIN') return false;
    if (state.zones.st[owner][zoneIndex] !== null) return false;

    const handIdx = state.hand[owner].indexOf(cardId);
    if (handIdx === -1) return false;

    const card = getCardById(cardId);
    if (!card || card.kind !== 'trap') return false;

    // Remove from hand
    state.hand[owner].splice(handIdx, 1);

    // Create instance (face-down, not armed)
    const instance = createInstance(cardId, owner);
    instance.faceDown = true;
    instance.armed = false;
    state.zones.st[owner][zoneIndex] = instance;

    addLog(state, `罠をセット`);

    return true;
}

/**
 * Execute battle phase
 */
export function executeBattlePhase(state: BattleState): void {
    const owner = state.current;
    state.phase = 'BATTLE';

    // Emit ON_BATTLE_PHASE_START
    const phaseCtx = createEffectContext(state);
    emitTrigger('ON_BATTLE_PHASE_START', phaseCtx);

    // Attack with each monster (left to right)
    for (let i = 0; i < MONSTER_ZONE_COUNT; i++) {
        const attacker = state.zones.monster[owner][i];
        if (!attacker) continue;
        if (attacker.position === 'DEF') continue; // DEF can't attack
        if (attacker.hasAttackedThisTurn) continue;

        executeAttack(state, attacker, i);

        // Check for victory
        if (state.winner) return;
    }
}

/**
 * Execute a single attack
 */
function executeAttack(
    state: BattleState,
    attacker: CardInstance,
    attackerIndex: number
): void {
    const owner = attacker.owner;
    const opponent = getOpponent(owner);
    const attackerCard = getCardById(attacker.cardId)!;

    addLog(state, `${attackerCard.name} 攻撃!`);

    // Emit ON_ATTACK_DECLARE
    const declareCtx = createEffectContext(state);
    declareCtx.attacker = attacker;
    declareCtx.thisCardIsAttacking = true;
    declareCtx.source = attacker;
    emitTrigger('ON_ATTACK_DECLARE', declareCtx);

    // Find defender (leftmost opponent monster)
    let defender: CardInstance | null = null;
    let defenderIndex = -1;
    for (let i = 0; i < MONSTER_ZONE_COUNT; i++) {
        const d = state.zones.monster[opponent][i];
        if (d && !d.faceDown) {
            defender = d;
            defenderIndex = i;
            break;
        }
    }

    // If attacker was negated (by M12's NEGATE_ATTACK), skip
    if (declareCtx.flags.attackNegated) {
        attacker.hasAttackedThisTurn = true;
        return;
    }

    // Create battle context
    const battleCtx = createEffectContext(state);
    battleCtx.attacker = attacker;
    battleCtx.defender = defender;
    battleCtx.defenderOwner = opponent;

    // Emit ON_BATTLE_START (for T01)
    emitTrigger('ON_BATTLE_START', battleCtx);

    // Check if battle was negated
    if (battleCtx.flags.battleNegated) {
        attacker.hasAttackedThisTurn = true;
        return;
    }

    // If defender exists, check for ON_BEING_ATTACKED
    if (defender) {
        const beingAttackedCtx = createEffectContext(state);
        beingAttackedCtx.attacker = attacker;
        beingAttackedCtx.defender = defender;
        beingAttackedCtx.source = defender;
        emitTrigger('ON_BEING_ATTACKED', beingAttackedCtx);

        // Merge flags
        if (beingAttackedCtx.flags.attackNegated) {
            attacker.hasAttackedThisTurn = true;
            return;
        }
        if (beingAttackedCtx.flags.battleDamageZeroFor) {
            battleCtx.flags.battleDamageZeroFor = beingAttackedCtx.flags.battleDamageZeroFor;
        }
        if (beingAttackedCtx.flags.preventDestruction) {
            battleCtx.flags.preventDestruction = beingAttackedCtx.flags.preventDestruction;
        }
    }

    // Calculate combat
    const atkValue = getEffectiveAtk(attackerCard.atk || 0, attacker.buffs);

    if (defender) {
        const defenderCard = getCardById(defender.cardId)!;

        if (defender.position === 'ATK') {
            // ATK vs ATK
            const defValue = getEffectiveAtk(defenderCard.atk || 0, defender.buffs);
            resolveCombatAtkVsAtk(state, battleCtx, attacker, defender, atkValue, defValue);
        } else {
            // ATK vs DEF
            const defValue = getEffectiveDef(defenderCard.def || 0, defender.buffs);
            resolveCombatAtkVsDef(state, battleCtx, attacker, defender, atkValue, defValue);
        }
    } else {
        // Direct attack
        resolveDirectAttack(state, battleCtx, attacker, atkValue);
    }

    attacker.hasAttackedThisTurn = true;

    // Check victory condition
    if (state.lp.P <= 0) {
        state.winner = 'E';
        addLog(state, '敵の勝利!');
    } else if (state.lp.E <= 0) {
        state.winner = 'P';
        addLog(state, 'プレイヤーの勝利!');
    }
}

/**
 * ATK vs ATK combat
 */
function resolveCombatAtkVsAtk(
    state: BattleState,
    ctx: EffectContext,
    attacker: CardInstance,
    defender: CardInstance,
    atkValue: number,
    defValue: number
): void {
    const attackerCard = getCardById(attacker.cardId)!;
    const defenderCard = getCardById(defender.cardId)!;
    const opponent = getOpponent(attacker.owner);

    if (atkValue > defValue) {
        // Attacker wins
        let damage = atkValue - defValue;

        // Apply affinity multiplier to damage only
        const multiplier = getAffinityMultiplier(
            attackerCard.element,
            defenderCard.element
        );
        damage = Math.floor(damage * multiplier);

        // Check if damage is zeroed
        if (ctx.flags.battleDamageZeroFor?.includes(opponent)) {
            damage = 0;
        }

        // Destroy defender
        if (!ctx.flags.preventDestruction?.has(defender.instanceId)) {
            sendToGrave(state, defender);
            addLog(state, `${defenderCard.name} 破壊!`);

            // Emit ON_DESTROY_BY_BATTLE for attacker (it destroyed something)
            const destroyCtx = createEffectContext(state);
            destroyCtx.source = attacker;
            destroyCtx.destroyedEnemyByBattle = true;
            emitTrigger('ON_DESTROY_BY_BATTLE', destroyCtx);
        }

        // Deal damage
        if (damage > 0) {
            state.lp[opponent] -= damage;
            addLog(state, `${opponent === 'P' ? 'プレイヤー' : '敵'} に ${damage} ダメージ!`);
        }
    } else if (atkValue < defValue) {
        // Defender wins
        let damage = defValue - atkValue;

        const multiplier = getAffinityMultiplier(
            defenderCard.element,
            attackerCard.element
        );
        damage = Math.floor(damage * multiplier);

        if (ctx.flags.battleDamageZeroFor?.includes(attacker.owner)) {
            damage = 0;
        }

        // Destroy attacker
        if (!ctx.flags.preventDestruction?.has(attacker.instanceId)) {
            sendToGrave(state, attacker);
            addLog(state, `${attackerCard.name} 破壊!`);

            // Emit ON_DESTROY_BY_BATTLE for the destroyed attacker
            const destroyCtx = createEffectContext(state);
            destroyCtx.source = attacker;
            emitTrigger('ON_DESTROY_BY_BATTLE', destroyCtx);
        }

        if (damage > 0) {
            state.lp[attacker.owner] -= damage;
            addLog(state, `${attacker.owner === 'P' ? 'プレイヤー' : '敵'} に ${damage} ダメージ!`);
        }
    } else {
        // Tie - both destroyed
        if (!ctx.flags.preventDestruction?.has(attacker.instanceId)) {
            sendToGrave(state, attacker);
            addLog(state, `${attackerCard.name} 破壊!`);
        }
        if (!ctx.flags.preventDestruction?.has(defender.instanceId)) {
            sendToGrave(state, defender);
            addLog(state, `${defenderCard.name} 破壊!`);
        }
    }
}

/**
 * ATK vs DEF combat
 */
function resolveCombatAtkVsDef(
    state: BattleState,
    ctx: EffectContext,
    attacker: CardInstance,
    defender: CardInstance,
    atkValue: number,
    defValue: number
): void {
    const attackerCard = getCardById(attacker.cardId)!;
    const defenderCard = getCardById(defender.cardId)!;

    if (atkValue > defValue) {
        // Destroy defender, no LP damage
        if (!ctx.flags.preventDestruction?.has(defender.instanceId)) {
            sendToGrave(state, defender);
            addLog(state, `${defenderCard.name} 破壊! (守備貫通)`);

            const destroyCtx = createEffectContext(state);
            destroyCtx.source = attacker;
            destroyCtx.destroyedEnemyByBattle = true;
            emitTrigger('ON_DESTROY_BY_BATTLE', destroyCtx);
        }
    } else if (atkValue < defValue) {
        // Attacker takes damage (no affinity)
        let damage = defValue - atkValue;

        if (ctx.flags.battleDamageZeroFor?.includes(attacker.owner)) {
            damage = 0;
        }

        if (damage > 0) {
            state.lp[attacker.owner] -= damage;
            addLog(state, `${attacker.owner === 'P' ? 'プレイヤー' : '敵'} に ${damage} 反射ダメージ!`);
        }
    }
    // Tie = no destruction, no damage
}

/**
 * Direct attack
 */
function resolveDirectAttack(
    state: BattleState,
    ctx: EffectContext,
    attacker: CardInstance,
    atkValue: number
): void {
    const opponent = getOpponent(attacker.owner);
    const attackerCard = getCardById(attacker.cardId)!;

    let damage = atkValue;

    if (ctx.flags.battleDamageZeroFor?.includes(opponent)) {
        damage = 0;
    }

    if (damage > 0) {
        state.lp[opponent] -= damage;
        addLog(state, `${attackerCard.name} 直接攻撃! ${opponent === 'P' ? 'プレイヤー' : '敵'} に ${damage} ダメージ!`);
    }
}

/**
 * End turn
 */
export function endTurn(state: BattleState): void {
    const owner = state.current;
    state.phase = 'END';

    // Clean up END_OF_TURN buffs
    for (const o of ['P', 'E'] as Owner[]) {
        for (const inst of state.zones.monster[o]) {
            if (inst) {
                inst.buffs = inst.buffs.filter(b => b.duration !== 'END_OF_TURN');
                inst.usedEffectsThisBattle.clear();
            }
        }
    }

    // Switch to next player
    state.current = getOpponent(owner);
    if (state.current === 'P') {
        state.turn++;
    }
}
