// ========================================
// Effect Runner - Collect and Resolve Effects
// ========================================

import type {
    Action,
    BattleState,
    CardInstance,
    Effect,
    EffectContext,
    EffectFlags,
    Owner,
    Trigger,
    Card,
} from './types';
import { getCardById } from './cardUtils';
import { getBattleRng } from './rng';

// Priority for action resolution
const ACTION_PRIORITY: Record<string, number> = {
    NEGATE_ACTIVATION: 0,
    NEGATE_BATTLE: 1,
    NEGATE_ATTACK: 1,
    SET_BATTLE_DAMAGE_ZERO_FOR_PLAYER: 2,
    PREVENT_BATTLE_DESTRUCTION_SELF: 3,
    MOD_ATK: 4,
    MOD_DEF: 4,
    DEAL_LP_DAMAGE: 5,
    HEAL_LP: 5,
    DRAW: 6,
    DISCARD_RANDOM: 7,
    SEND_SOURCE_TO_GRAVE: 8,
};

interface EffectJob {
    source: CardInstance | { cardId: string; owner: Owner };
    effect: Effect;
    priority: number;
}

/**
 * Create a fresh effect context
 */
export function createEffectContext(state: BattleState): EffectContext {
    return {
        state,
        flags: {
            activationNegated: false,
            battleNegated: false,
            attackNegated: false,
            battleDamageZeroFor: [],
            preventDestruction: new Set(),
        },
    };
}

/**
 * Get the opponent of a given owner
 */
export function getOpponent(owner: Owner): Owner {
    return owner === 'P' ? 'E' : 'P';
}

/**
 * Collect effects that respond to a trigger
 */
export function collectEffects(
    trigger: Trigger,
    ctx: EffectContext,
    excludeInstanceId?: string
): EffectJob[] {
    const jobs: EffectJob[] = [];
    const state = ctx.state;

    // Collect from monsters on field
    for (const owner of ['P', 'E'] as Owner[]) {
        for (const instance of state.zones.monster[owner]) {
            if (!instance || instance.faceDown) continue;
            if (excludeInstanceId && instance.instanceId === excludeInstanceId) continue;

            const card = getCardById(instance.cardId);
            if (!card?.effects) continue;

            for (const effect of card.effects) {
                if (effect.trigger !== trigger) continue;
                if (!checkEffectCondition(effect, ctx, instance, card)) continue;
                if (!checkEffectUsage(effect, ctx, instance)) continue;

                const priority = getEffectPriority(effect);
                jobs.push({ source: instance, effect, priority });
            }
        }

        // Collect from armed traps
        for (const instance of state.zones.st[owner]) {
            if (!instance || !instance.armed) continue;

            const card = getCardById(instance.cardId);
            if (!card?.effects) continue;

            for (const effect of card.effects) {
                if (effect.trigger !== trigger) continue;
                if (!checkTrapCondition(effect, ctx, instance)) continue;

                const priority = getEffectPriority(effect);
                jobs.push({ source: instance, effect, priority });
            }
        }
    }

    // Sort by priority (lower = higher priority)
    jobs.sort((a, b) => a.priority - b.priority);
    return jobs;
}

/**
 * Get effect priority based on its actions
 */
function getEffectPriority(effect: Effect): number {
    let minPriority = 999;
    for (const action of effect.actions) {
        const p = ACTION_PRIORITY[action.type] ?? 10;
        if (p < minPriority) minPriority = p;
    }
    return minPriority;
}

/**
 * Check if effect condition is met
 */
function checkEffectCondition(
    effect: Effect,
    ctx: EffectContext,
    instance: CardInstance,
    card: Card
): boolean {
    if (!effect.condition) return true;

    const cond = effect.condition;

    // destroyedEnemyByBattle
    if (cond.destroyedEnemyByBattle && !ctx.destroyedEnemyByBattle) {
        return false;
    }

    // thisCardIsAttacking
    if (cond.thisCardIsAttacking) {
        if (!ctx.attacker || ctx.attacker.instanceId !== instance.instanceId) {
            return false;
        }
    }

    // opponentHandAtLeast
    if (typeof cond.opponentHandAtLeast === 'number') {
        const opp = getOpponent(instance.owner);
        if (ctx.state.hand[opp].length < cond.opponentHandAtLeast) {
            return false;
        }
    }

    return true;
}

/**
 * Check trap trigger condition
 */
function checkTrapCondition(
    effect: Effect,
    ctx: EffectContext,
    instance: CardInstance
): boolean {
    // T02 responds only to opponent's spell/effect
    if (effect.trigger === 'ON_OPP_ACTIVATE_SPELL_OR_EFFECT') {
        const source = ctx.source;
        if (!source) return false;
        const sourceOwner = 'owner' in source ? source.owner : null;
        if (sourceOwner === instance.owner) return false; // Don't counter own effects
    }

    return true;
}

/**
 * Check per-turn/per-battle usage limits
 */
function checkEffectUsage(
    effect: Effect,
    ctx: EffectContext,
    instance: CardInstance
): boolean {
    if (effect.limitPerTurn) {
        const usage = ctx.state.effectUsageThisTurn[instance.instanceId] || 0;
        if (usage >= effect.limitPerTurn) return false;
    }

    if (effect.usesPerBattle) {
        if (instance.usedEffectsThisBattle.has(effect.trigger)) return false;
    }

    return true;
}

/**
 * Mark effect as used
 */
function markEffectUsed(
    effect: Effect,
    ctx: EffectContext,
    instance: CardInstance
): void {
    if (effect.limitPerTurn) {
        ctx.state.effectUsageThisTurn[instance.instanceId] =
            (ctx.state.effectUsageThisTurn[instance.instanceId] || 0) + 1;
    }
    if (effect.usesPerBattle) {
        instance.usedEffectsThisBattle.add(effect.trigger);
    }
}

/**
 * Resolve collected effects
 */
export function resolveEffects(jobs: EffectJob[], ctx: EffectContext): void {
    for (const job of jobs) {
        if (ctx.flags.activationNegated) break; // Stop if activation was negated

        const source = job.source;
        const isInstance = 'instanceId' in source;

        // Mark usage
        if (isInstance) {
            markEffectUsed(job.effect, ctx, source as CardInstance);
        }

        // Execute actions
        for (const action of job.effect.actions) {
            executeAction(action, ctx, source);
        }

        // If trap was activated, send to grave
        if (isInstance) {
            const inst = source as CardInstance;
            const card = getCardById(inst.cardId);
            if (card?.kind === 'trap') {
                sendToGrave(ctx.state, inst);
            }
        }
    }
}

/**
 * Execute a single action
 */
function executeAction(
    action: Action,
    ctx: EffectContext,
    source: CardInstance | { cardId: string; owner: Owner }
): void {
    const state = ctx.state;
    const owner: Owner = 'owner' in source ? source.owner : 'P';
    const opponent = getOpponent(owner);

    switch (action.type) {
        case 'MOD_ATK': {
            const targets = getTargets(action, ctx, owner);
            for (const target of targets) {
                target.buffs.push({
                    atk: action.amount || 0,
                    def: 0,
                    duration: action.duration,
                });
                addLog(state, `${getCardById(target.cardId)?.name} ATK ${action.amount! > 0 ? '+' : ''}${action.amount}`);
            }
            break;
        }

        case 'HEAL_LP': {
            const amount = action.amount || 0;
            state.lp[owner] += amount;
            addLog(state, `${owner === 'P' ? 'プレイヤー' : '敵'} LP +${amount}`);
            break;
        }

        case 'DEAL_LP_DAMAGE': {
            const amount = action.amount || 0;
            state.lp[opponent] -= amount;
            addLog(state, `${opponent === 'P' ? 'プレイヤー' : '敵'} に ${amount} ダメージ!`);

            // Trigger ON_TAKE_LP_DAMAGE for the damaged player
            if (amount > 0) {
                const damageCtx = createEffectContext(state);
                damageCtx.damage = amount;
                const jobs = collectEffects('ON_TAKE_LP_DAMAGE', damageCtx);
                // Filter to only the damaged player's effects
                const filteredJobs = jobs.filter(j => {
                    if ('owner' in j.source) return j.source.owner === opponent;
                    return false;
                });
                resolveEffects(filteredJobs, damageCtx);
            }
            break;
        }

        case 'DRAW': {
            const count = action.count || 1;
            for (let i = 0; i < count; i++) {
                drawCard(state, owner);
            }
            break;
        }

        case 'DISCARD_RANDOM': {
            const count = action.count || 1;
            const rng = getBattleRng();
            for (let i = 0; i < count; i++) {
                if (state.hand[owner].length > 0) {
                    const idx = rng.randomInt(0, state.hand[owner].length - 1);
                    const cardId = state.hand[owner].splice(idx, 1)[0];
                    state.grave[owner].push(cardId);
                    addLog(state, `${getCardById(cardId)?.name} を捨てた`);
                }
            }
            break;
        }

        case 'NEGATE_ATTACK':
            ctx.flags.attackNegated = true;
            addLog(state, '攻撃無効!');
            break;

        case 'NEGATE_BATTLE':
            ctx.flags.battleNegated = true;
            addLog(state, '戦闘無効!');
            break;

        case 'SET_BATTLE_DAMAGE_ZERO_FOR_PLAYER':
            ctx.flags.battleDamageZeroFor = ctx.flags.battleDamageZeroFor || [];
            ctx.flags.battleDamageZeroFor.push(owner);
            addLog(state, '戦闘ダメージ0!');
            break;

        case 'PREVENT_BATTLE_DESTRUCTION_SELF':
            if ('instanceId' in source) {
                ctx.flags.preventDestruction = ctx.flags.preventDestruction || new Set();
                ctx.flags.preventDestruction.add((source as CardInstance).instanceId);
                addLog(state, '破壊耐性付与!');
            }
            break;

        case 'NEGATE_ACTIVATION':
            ctx.flags.activationNegated = true;
            addLog(state, '発動無効!');
            break;

        case 'SEND_SOURCE_TO_GRAVE':
            if (ctx.source && 'instanceId' in ctx.source) {
                sendToGrave(state, ctx.source as CardInstance);
                addLog(state, `${getCardById((ctx.source as CardInstance).cardId)?.name} を墓地へ`);
            }
            break;
    }
}

/**
 * Get targets for an action
 */
function getTargets(
    action: Action,
    ctx: EffectContext,
    owner: Owner
): CardInstance[] {
    const state = ctx.state;
    const targets: CardInstance[] = [];
    const opponent = getOpponent(owner);

    switch (action.target) {
        case 'SELF':
            if (ctx.source && 'instanceId' in ctx.source) {
                targets.push(ctx.source as CardInstance);
            }
            break;

        case 'ALLY_MONSTER':
            // Select first ally monster (MVP: no selection UI, just pick first)
            for (const inst of state.zones.monster[owner]) {
                if (inst && !inst.faceDown) {
                    // Check filter
                    if (action.filter?.element) {
                        const card = getCardById(inst.cardId);
                        if (card?.element !== action.filter.element) continue;
                    }
                    targets.push(inst);
                    break; // Just one for MVP
                }
            }
            break;

        case 'ENEMY_FACEUP_MONSTER':
            for (const inst of state.zones.monster[opponent]) {
                if (inst && !inst.faceDown) {
                    targets.push(inst);
                    break; // Just one for MVP
                }
            }
            break;

        case 'ALL_ALLIES':
            for (const inst of state.zones.monster[owner]) {
                if (inst && !inst.faceDown) {
                    targets.push(inst);
                }
            }
            break;
    }

    return targets;
}

/**
 * Draw a card
 */
export function drawCard(state: BattleState, owner: Owner): boolean {
    if (state.deck[owner].length === 0) return false;
    const cardId = state.deck[owner].shift()!;
    state.hand[owner].push(cardId);
    addLog(state, `${owner === 'P' ? 'プレイヤー' : '敵'} ドロー`);
    return true;
}

/**
 * Send card instance to grave
 */
export function sendToGrave(state: BattleState, instance: CardInstance): void {
    const owner = instance.owner;

    // Remove from monster zone
    const mIdx = state.zones.monster[owner].findIndex(
        i => i?.instanceId === instance.instanceId
    );
    if (mIdx !== -1) {
        state.zones.monster[owner][mIdx] = null;
        state.grave[owner].push(instance.cardId);
        return;
    }

    // Remove from ST zone
    const sIdx = state.zones.st[owner].findIndex(
        i => i?.instanceId === instance.instanceId
    );
    if (sIdx !== -1) {
        state.zones.st[owner][sIdx] = null;
        state.grave[owner].push(instance.cardId);
    }
}

/**
 * Add log entry
 */
export function addLog(state: BattleState, text: string): void {
    state.log.push({ t: state.turn, text });
}

/**
 * Emit a trigger and resolve effects
 */
export function emitTrigger(
    trigger: Trigger,
    ctx: EffectContext,
    excludeInstanceId?: string
): void {
    const jobs = collectEffects(trigger, ctx, excludeInstanceId);
    resolveEffects(jobs, ctx);
}
