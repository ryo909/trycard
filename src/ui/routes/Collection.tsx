// ========================================
// Collection Screen
// ========================================

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useGameStore } from '../../engine/store';
import { getAllCards } from '../../engine/cardUtils';
import { CardView } from '../components/CardView';
import type { Card } from '../../engine/types';

export const Collection: React.FC = () => {
    const { loadSaveData } = useGameStore();
    const [filter, setFilter] = useState<'all' | 'monster' | 'spell' | 'trap'>('all');
    const [rarityFilter, setRarityFilter] = useState<'all' | 'C' | 'R' | 'SR'>('all');
    const [selectedCard, setSelectedCard] = useState<Card | null>(null);

    useEffect(() => {
        loadSaveData();
    }, []);

    const allCards = getAllCards();

    // Filter cards
    const filteredCards = allCards.filter(card => {
        if (filter !== 'all' && card.kind !== filter) return false;
        if (rarityFilter !== 'all' && card.rarity !== rarityFilter) return false;
        return true;
    });

    // Count by rarity
    const counts = {
        all: allCards.length,
        C: allCards.filter(c => c.rarity === 'C').length,
        R: allCards.filter(c => c.rarity === 'R').length,
        SR: allCards.filter(c => c.rarity === 'SR').length,
    };

    return (
        <div className="app-container">
            <Link to="/" className="nav-back">← ホームに戻る</Link>
            <h1 className="page-title">カード図鑑</h1>

            {/* Kind Filter */}
            <div className="collection-filters">
                <button
                    className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
                    onClick={() => setFilter('all')}
                >
                    すべて ({allCards.length})
                </button>
                <button
                    className={`filter-btn ${filter === 'monster' ? 'active' : ''}`}
                    onClick={() => setFilter('monster')}
                >
                    モンスター
                </button>
                <button
                    className={`filter-btn ${filter === 'spell' ? 'active' : ''}`}
                    onClick={() => setFilter('spell')}
                >
                    魔法
                </button>
                <button
                    className={`filter-btn ${filter === 'trap' ? 'active' : ''}`}
                    onClick={() => setFilter('trap')}
                >
                    罠
                </button>
            </div>

            {/* Rarity Filter */}
            <div className="collection-filters" style={{ marginTop: 8 }}>
                <button
                    className={`filter-btn ${rarityFilter === 'all' ? 'active' : ''}`}
                    onClick={() => setRarityFilter('all')}
                >
                    全レア
                </button>
                <button
                    className={`filter-btn ${rarityFilter === 'C' ? 'active' : ''}`}
                    onClick={() => setRarityFilter('C')}
                >
                    C ({counts.C})
                </button>
                <button
                    className={`filter-btn ${rarityFilter === 'R' ? 'active' : ''}`}
                    onClick={() => setRarityFilter('R')}
                >
                    R ({counts.R})
                </button>
                <button
                    className={`filter-btn ${rarityFilter === 'SR' ? 'active' : ''}`}
                    onClick={() => setRarityFilter('SR')}
                >
                    SR ({counts.SR})
                </button>
            </div>

            {/* Cards Grid */}
            <div className="cards-grid">
                {filteredCards.map(card => (
                    <CardView
                        key={card.id}
                        card={card}
                        onClick={() => setSelectedCard(card)}
                    />
                ))}
            </div>

            {/* Card Detail Modal */}
            {selectedCard && (
                <div className="modal-overlay" onClick={() => setSelectedCard(null)}>
                    <div className="modal-content" onClick={e => e.stopPropagation()}>
                        <CardView card={selectedCard} showDetail />
                        <button
                            className="btn btn-secondary"
                            style={{ marginTop: 16, width: '100%' }}
                            onClick={() => setSelectedCard(null)}
                        >
                            閉じる
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};
