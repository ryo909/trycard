// ========================================
// Game State Store (Zustand)
// ========================================

import { create } from 'zustand';
import type { BattleState, Enemy, SaveState } from './types';
import { loadSave, saveSave, resetSave, getDefaultSave } from './save';
import { initBattle, startTurn, endTurn, executeBattlePhase } from './battle';
import { executeAiMainPhase } from './ai';
import enemiesData from '../data/enemies.json';

interface GameStore {
    // Save state
    save: SaveState;
    loadSaveData: () => void;
    updateSave: (partial: Partial<SaveState>) => void;
    updateDeck: (deck: string[]) => void;
    resetGame: () => void;

    // Battle state
    battle: BattleState | null;
    currentEnemy: Enemy | null;
    startBattle: (enemyId: string) => void;
    endBattle: () => void;

    // Battle actions
    nextPhase: () => void;
    playerEndTurn: () => void;

    // UI state
    selectedCardId: string | null;
    selectCard: (cardId: string | null) => void;
    modalType: 'summon' | 'spell' | 'trap' | null;
    modalData: unknown;
    openModal: (type: 'summon' | 'spell' | 'trap', data?: unknown) => void;
    closeModal: () => void;
}

export const useGameStore = create<GameStore>((set, get) => ({
    // Save state
    save: getDefaultSave(),

    loadSaveData: () => {
        const save = loadSave();
        set({ save });
    },

    updateSave: (partial) => {
        const newSave = { ...get().save, ...partial };
        saveSave(newSave);
        set({ save: newSave });
    },

    updateDeck: (deck) => {
        const newSave = { ...get().save, deck };
        saveSave(newSave);
        set({ save: newSave });
    },

    resetGame: () => {
        const save = resetSave();
        set({ save, battle: null, currentEnemy: null });
    },

    // Battle state
    battle: null,
    currentEnemy: null,

    startBattle: (enemyId) => {
        const enemy = (enemiesData.enemies as Enemy[]).find(e => e.id === enemyId);
        if (!enemy) return;

        const seed = `battle-${Date.now()}`;
        const battle = initBattle(get().save.deck, enemy, seed);
        set({ battle, currentEnemy: enemy });

        // Start player's first turn
        startTurn(battle);
        set({ battle: { ...battle } });
    },

    endBattle: () => {
        const battle = get().battle;
        if (battle?.winner) {
            const save = get().save;
            const newProgress = { ...save.progress };
            if (battle.winner === 'P') {
                newProgress.wins++;
            } else {
                newProgress.losses++;
            }
            get().updateSave({ progress: newProgress });
        }
        set({ battle: null, currentEnemy: null });
    },

    nextPhase: () => {
        const battle = get().battle;
        if (!battle) return;

        if (battle.phase === 'MAIN') {
            // Go to battle phase
            executeBattlePhase(battle);
            set({ battle: { ...battle } });

            if (battle.winner) return;

            // End turn
            endTurn(battle);
            set({ battle: { ...battle } });

            // Enemy turn
            get().executeEnemyTurn();
        }
    },

    executeEnemyTurn: () => {
        const battle = get().battle;
        const enemy = get().currentEnemy;
        if (!battle || !enemy || battle.current !== 'E') return;

        // Start enemy turn
        startTurn(battle);
        set({ battle: { ...battle } });

        // AI main phase
        executeAiMainPhase(battle, enemy);
        set({ battle: { ...battle } });

        // Battle phase
        executeBattlePhase(battle);
        set({ battle: { ...battle } });

        if (battle.winner) return;

        // End enemy turn
        endTurn(battle);
        set({ battle: { ...battle } });

        // Start player turn
        startTurn(battle);
        set({ battle: { ...battle } });
    },

    playerEndTurn: () => {
        get().nextPhase();
    },

    // UI state
    selectedCardId: null,
    selectCard: (cardId) => set({ selectedCardId: cardId }),

    modalType: null,
    modalData: null,
    openModal: (type, data) => set({ modalType: type, modalData: data }),
    closeModal: () => set({ modalType: null, modalData: null }),
}));

// Add executeEnemyTurn to the store type
declare module 'zustand' {
    interface GameStore {
        executeEnemyTurn: () => void;
    }
}
