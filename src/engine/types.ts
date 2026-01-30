// ========================================
// Core Types for レスバ剣闘士TCG
// ========================================

export type Element = 'logic' | 'emotion' | 'sarcasm';
export type CardKind = 'monster' | 'spell' | 'trap';
export type Rarity = 'C' | 'R' | 'SR';
export type Position = 'ATK' | 'DEF';
export type Owner = 'P' | 'E'; // Player or Enemy

// ========================================
// Trigger Types
// ========================================
export type Trigger =
  | 'ON_SUMMON'
  | 'ON_SPELL_ACTIVATE'
  | 'ON_BATTLE_PHASE_START'
  | 'ON_ATTACK_DECLARE'
  | 'ON_BATTLE_START'
  | 'ON_BEING_ATTACKED'
  | 'ON_DESTROY_BY_BATTLE'
  | 'ON_TAKE_LP_DAMAGE'
  | 'ON_OPP_ACTIVATE_SPELL_OR_EFFECT';

// ========================================
// Action Types
// ========================================
export type ActionType =
  | 'MOD_ATK'
  | 'HEAL_LP'
  | 'DEAL_LP_DAMAGE'
  | 'DRAW'
  | 'DISCARD_RANDOM'
  | 'NEGATE_ATTACK'
  | 'NEGATE_BATTLE'
  | 'SET_BATTLE_DAMAGE_ZERO_FOR_PLAYER'
  | 'PREVENT_BATTLE_DESTRUCTION_SELF'
  | 'NEGATE_ACTIVATION'
  | 'SEND_SOURCE_TO_GRAVE';

export type TargetType =
  | 'SELF'
  | 'ALLY_MONSTER'
  | 'ENEMY_FACEUP_MONSTER'
  | 'ALL_ALLIES'
  | 'OPPONENT_LP'
  | 'PLAYER';

export interface Action {
  type: ActionType;
  target?: TargetType;
  amount?: number;
  count?: number;
  duration?: 'END_OF_TURN' | 'PERMANENT';
  filter?: { element?: Element };
}

export interface Effect {
  trigger: Trigger;
  limitPerTurn?: number;
  usesPerBattle?: number;
  condition?: Record<string, unknown>;
  actions: Action[];
}

export interface Passive {
  condition: Record<string, unknown>;
  mods: { stat: string; amount: number }[];
}

// ========================================
// Card Definition (from cards.json)
// ========================================
export interface Card {
  id: string;
  kind: CardKind;
  name: string;
  tribe?: string;
  element?: Element;
  rarity: Rarity;
  artUrl: string | null;
  artSeed?: string;
  level?: number;
  atk?: number;
  def?: number;
  subtype?: string;
  effectText: string;
  flavorText: string;
  effects?: Effect[];
  passives?: Passive[];
}

// ========================================
// Card Instance (in battle)
// ========================================
export interface Buff {
  atk: number;
  def: number;
  untilTurn?: number;
  duration?: 'END_OF_TURN' | 'PERMANENT';
}

export interface CardInstance {
  instanceId: string;
  cardId: string;
  owner: Owner;
  position: Position;
  hasAttackedThisTurn: boolean;
  changedPositionThisTurn: boolean;
  buffs: Buff[];
  faceDown: boolean;
  armed: boolean;
  usedEffectsThisTurn: Set<string>;
  usedEffectsThisBattle: Set<string>;
}

// ========================================
// Battle State
// ========================================
export type Phase = 'DRAW' | 'MAIN' | 'BATTLE' | 'END';

export interface BattleState {
  turn: number;
  current: Owner;
  phase: Phase;
  lp: { P: number; E: number };
  deck: { P: string[]; E: string[] };
  hand: { P: string[]; E: string[] };
  grave: { P: string[]; E: string[] };
  zones: {
    monster: { P: (CardInstance | null)[]; E: (CardInstance | null)[] };
    st: { P: (CardInstance | null)[]; E: (CardInstance | null)[] };
  };
  oncePerTurn: {
    normalSummonUsed: boolean;
    positionChangeUsed: boolean;
  };
  log: { t: number; text: string }[];
  winner: Owner | null;
  effectUsageThisTurn: Record<string, number>;
}

// ========================================
// Effect Context
// ========================================
export interface EffectFlags {
  activationNegated?: boolean;
  battleNegated?: boolean;
  attackNegated?: boolean;
  battleDamageZeroFor?: Owner[];
  preventDestruction?: Set<string>;
}

export interface EffectContext {
  state: BattleState;
  source?: CardInstance | { cardId: string; owner: Owner };
  attacker?: CardInstance;
  defender?: CardInstance | null;
  defenderOwner?: Owner;
  damage?: number;
  flags: EffectFlags;
  destroyedEnemyByBattle?: boolean;
  thisCardIsAttacking?: boolean;
}

// ========================================
// Save State
// ========================================
export interface SaveState {
  ownedCards: Record<string, number>;
  deck: string[];
  progress: { wins: number; losses: number; lastEnemyId?: string };
  settings: { speed: number; autoMode: boolean };
}

// ========================================
// Enemy Definition
// ========================================
export interface AIProfile {
  summonPositionRule: 'basic' | 'defIfHighDefElseAtk';
  spellMaxPerTurn: number;
  setTrapMaxPerTurn: number;
  trapPrioritize?: boolean;
}

export interface Enemy {
  id: string;
  name: string;
  difficulty: 'easy' | 'normal' | 'hard';
  lp: number;
  deck: string[];
  aiProfile: AIProfile;
  notes?: string;
}
