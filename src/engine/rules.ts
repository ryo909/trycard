// ========================================
// Game Rules Constants
// ========================================

/** Number of cards in a deck */
export const DECK_SIZE = 10;

/** Number of cards drawn at start */
export const INITIAL_HAND_SIZE = 4;

/** Number of cards drawn per turn */
export const DRAW_PER_TURN = 1;

/** Maximum hand size (excess is discarded randomly) */
export const MAX_HAND_SIZE = 6;

/** Number of monster zones per player */
export const MONSTER_ZONE_COUNT = 3;

/** Number of spell/trap zones per player */
export const ST_ZONE_COUNT = 2;

/** Starting LP for player */
export const PLAYER_INITIAL_LP = 4000;

/** High DEF threshold for AI position decision */
export const HIGH_DEF_THRESHOLD = 1600;

/** Normal summons allowed per turn */
export const NORMAL_SUMMON_LIMIT = 1;

/** Position changes allowed per turn */
export const POSITION_CHANGE_LIMIT = 1;
