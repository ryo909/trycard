// ========================================
// Battle Screen
// ========================================

import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useGameStore } from '../../engine/store';
import { normalSummon, activateSpell, setTrap, changePosition } from '../../engine/battle';
import { ZonesRow } from '../components/Zone';
import { Hand } from '../components/Hand';
import { Log } from '../components/Log';
import { SummonModal } from '../components/Modal';
import type { Card, CardInstance } from '../../engine/types';
import enemiesData from '../../data/enemies.json';
import type { Enemy } from '../../engine/types';

// Enemy Selection View
const EnemySelect: React.FC<{ onSelect: (enemyId: string) => void }> = ({ onSelect }) => {
    const enemies = enemiesData.enemies as Enemy[];

    return (
        <div className="app-container">
            <Link to="/" className="nav-back">← ホームに戻る</Link>
            <h1 className="page-title">対戦相手を選択</h1>

            <div className="enemy-list">
                {enemies.map(enemy => (
                    <div
                        key={enemy.id}
                        className={`enemy-card ${enemy.difficulty}`}
                        onClick={() => onSelect(enemy.id)}
                    >
                        <div className="enemy-name">{enemy.name}</div>
                        <div className="enemy-difficulty">{enemy.difficulty}</div>
                        <div className="enemy-lp">LP: {enemy.lp}</div>
                    </div>
                ))}
            </div>
        </div>
    );
};

// Battle Result View
const BattleResult: React.FC<{ winner: 'P' | 'E'; onClose: () => void }> = ({ winner, onClose }) => {
    const navigate = useNavigate();
    const endBattle = useGameStore(s => s.endBattle);

    const handleClose = () => {
        endBattle();
        onClose();
        navigate('/');
    };

    return (
        <div className="modal-overlay">
            <div className="modal-content" style={{ textAlign: 'center' }}>
                <div style={{
                    fontSize: 48,
                    marginBottom: 16,
                }}>
                    {winner === 'P' ? '🎉' : '💀'}
                </div>
                <div className="modal-title">
                    {winner === 'P' ? '勝利!' : '敗北...'}
                </div>
                <button className="btn btn-primary" onClick={handleClose} style={{ marginTop: 20 }}>
                    ホームに戻る
                </button>
            </div>
        </div>
    );
};

// Main Battle View
export const Battle: React.FC = () => {
    const { battle, startBattle, currentEnemy } = useGameStore();
    const [selectedHandCard, setSelectedHandCard] = useState<{ id: string; card: Card } | null>(null);
    const [summonZone, setSummonZone] = useState<number | null>(null);
    const [showSummonModal, setShowSummonModal] = useState(false);
    const [selectedFieldCard, setSelectedFieldCard] = useState<CardInstance | null>(null);


    // Load save data on mount
    useEffect(() => {
        useGameStore.getState().loadSaveData();
    }, []);

    // If no battle, show enemy select
    if (!battle) {
        return <EnemySelect onSelect={(id) => startBattle(id)} />;
    }

    // Battle result
    if (battle.winner) {
        return <BattleResult winner={battle.winner} onClose={() => { }} />;
    }

    const isPlayerTurn = battle.current === 'P';
    const canSummon = isPlayerTurn && battle.phase === 'MAIN' && !battle.oncePerTurn.normalSummonUsed;
    const canChangePosition = isPlayerTurn && battle.phase === 'MAIN' && !battle.oncePerTurn.positionChangeUsed;

    // Handle hand card click
    const handleHandCardClick = (cardId: string, card: Card) => {
        if (!isPlayerTurn || battle.phase !== 'MAIN') return;
        setSelectedHandCard({ id: cardId, card });
        setSelectedFieldCard(null);
    };

    // Handle monster zone click (for summoning)
    const handleMonsterZoneClick = (index: number) => {
        if (!selectedHandCard || !canSummon) return;
        if (battle.zones.monster.P[index] !== null) return;
        if (selectedHandCard.card.kind !== 'monster') return;

        setSummonZone(index);
        setShowSummonModal(true);
    };

    // Handle ST zone click (for setting traps)
    const handleSTZoneClick = (index: number) => {
        if (!selectedHandCard || !isPlayerTurn) return;
        if (battle.zones.st.P[index] !== null) return;

        if (selectedHandCard.card.kind === 'trap') {
            setTrap(battle, selectedHandCard.id, index);
            setSelectedHandCard(null);
            useGameStore.setState({ battle: { ...battle } });
        }
    };

    // Handle summon position selection
    const handleSummonPosition = (position: 'ATK' | 'DEF') => {
        if (!selectedHandCard || summonZone === null) return;

        normalSummon(battle, selectedHandCard.id, summonZone, position);
        setSelectedHandCard(null);
        setSummonZone(null);
        setShowSummonModal(false);
        useGameStore.setState({ battle: { ...battle } });
    };

    // Handle spell activation
    const handleActivateSpell = () => {
        if (!selectedHandCard || selectedHandCard.card.kind !== 'spell') return;

        activateSpell(battle, selectedHandCard.id);
        setSelectedHandCard(null);
        useGameStore.setState({ battle: { ...battle } });
    };

    // Handle field card click
    const handleFieldCardClick = (instance: CardInstance) => {
        if (instance.owner !== 'P') return;
        setSelectedFieldCard(instance);
        setSelectedHandCard(null);
    };

    // Handle position change
    const handleChangePosition = () => {
        if (!selectedFieldCard || !canChangePosition) return;

        changePosition(battle, selectedFieldCard.instanceId);
        setSelectedFieldCard(null);
        useGameStore.setState({ battle: { ...battle } });
    };

    // Handle next phase / end turn
    const handleNextPhase = () => {
        useGameStore.getState().nextPhase();
        setSelectedHandCard(null);
        setSelectedFieldCard(null);
    };

    return (
        <div className="battle-container">
            {/* Enemy Field */}
            <div className="field-side enemy">
                <div className="field-header">
                    <div>
                        <span style={{ fontWeight: 'bold' }}>{currentEnemy?.name}</span>
                    </div>
                    <div className={`lp-display ${battle.lp.E < 1000 ? 'low' : ''}`}>
                        LP: {battle.lp.E}
                    </div>
                </div>
                <ZonesRow
                    monsters={battle.zones.monster.E}
                    stZones={battle.zones.st.E}
                    isPlayer={false}
                />
            </div>

            {/* Battle Log */}
            <Log entries={battle.log.slice(-10)} />

            {/* Player Field */}
            <div className="field-side player">
                <div className="field-header">
                    <div>
                        <span style={{ fontWeight: 'bold' }}>プレイヤー</span>
                        {isPlayerTurn && (
                            <span style={{ marginLeft: 8, color: '#ffd700', fontSize: 12 }}>
                                ({battle.phase}フェイズ)
                            </span>
                        )}
                    </div>
                    <div className={`lp-display ${battle.lp.P < 1000 ? 'low' : ''}`}>
                        LP: {battle.lp.P}
                    </div>
                </div>
                <ZonesRow
                    monsters={battle.zones.monster.P}
                    stZones={battle.zones.st.P}
                    isPlayer={true}
                    onMonsterZoneClick={handleMonsterZoneClick}
                    onSTZoneClick={handleSTZoneClick}
                    onCardClick={handleFieldCardClick}
                />
            </div>

            {/* Player Hand */}
            <Hand
                cardIds={battle.hand.P}
                selectedId={selectedHandCard?.id}
                onCardClick={handleHandCardClick}
            />

            {/* Battle Controls */}
            <div className="battle-controls">
                {selectedHandCard && selectedHandCard.card.kind === 'spell' && (
                    <button className="btn btn-primary" onClick={handleActivateSpell}>
                        魔法発動
                    </button>
                )}

                {selectedFieldCard && canChangePosition && !selectedFieldCard.hasAttackedThisTurn && (
                    <button className="btn btn-secondary" onClick={handleChangePosition}>
                        表示変更
                    </button>
                )}

                {isPlayerTurn && battle.phase === 'MAIN' && (
                    <button className="btn btn-primary" onClick={handleNextPhase}>
                        バトルフェイズへ
                    </button>
                )}
            </div>

            {/* Summon Modal */}
            {showSummonModal && selectedHandCard && (
                <SummonModal
                    cardName={selectedHandCard.card.name}
                    onSelect={handleSummonPosition}
                />
            )}
        </div>
    );
};
