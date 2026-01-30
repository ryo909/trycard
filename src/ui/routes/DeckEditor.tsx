// ========================================
// Deck Editor Screen
// ========================================

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useGameStore } from '../../engine/store';
import { getAllCards, getCardById } from '../../engine/cardUtils';
import { CardView } from '../components/CardView';
import { DECK_SIZE } from '../../engine/rules';
// Card type is used in the deck list rendering

export const DeckEditor: React.FC = () => {
    const { save, loadSaveData, updateDeck } = useGameStore();
    const [deck, setDeck] = useState<string[]>([]);
    const [filter, setFilter] = useState<'all' | 'monster' | 'spell' | 'trap'>('all');

    useEffect(() => {
        loadSaveData();
    }, []);

    useEffect(() => {
        setDeck(save.deck);
    }, [save.deck]);

    const allCards = getAllCards();

    // Filter cards
    const filteredCards = allCards.filter(card => {
        if (filter === 'all') return true;
        return card.kind === filter;
    });

    // Check if card is in deck
    const isInDeck = (cardId: string) => deck.includes(cardId);
    const deckCount = deck.length;
    const isValidDeck = deckCount === DECK_SIZE;

    // Add card to deck
    const addToDeck = (cardId: string) => {
        if (deck.length >= DECK_SIZE) return;
        if (isInDeck(cardId)) return; // No duplicates for MVP

        const newDeck = [...deck, cardId];
        setDeck(newDeck);
        updateDeck(newDeck);
    };

    // Remove card from deck
    const removeFromDeck = (cardId: string) => {
        const idx = deck.indexOf(cardId);
        if (idx === -1) return;

        const newDeck = [...deck];
        newDeck.splice(idx, 1);
        setDeck(newDeck);
        updateDeck(newDeck);
    };

    return (
        <div className="app-container">
            <Link to="/" className="nav-back">← ホームに戻る</Link>
            <h1 className="page-title">デッキ編集</h1>

            <div className="deck-editor">
                {/* Card Pool */}
                <div>
                    <div className="collection-filters">
                        <button
                            className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
                            onClick={() => setFilter('all')}
                        >
                            すべて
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

                    <div className="cards-grid">
                        {filteredCards.map(card => (
                            <CardView
                                key={card.id}
                                card={card}
                                selected={isInDeck(card.id)}
                                onClick={() => {
                                    if (isInDeck(card.id)) {
                                        removeFromDeck(card.id);
                                    } else {
                                        addToDeck(card.id);
                                    }
                                }}
                            />
                        ))}
                    </div>
                </div>

                {/* Current Deck */}
                <div className="deck-panel">
                    <h3>
                        デッキ{' '}
                        <span className={`deck-count ${isValidDeck ? 'valid' : 'invalid'}`}>
                            ({deckCount}/{DECK_SIZE})
                        </span>
                    </h3>

                    {!isValidDeck && (
                        <p style={{ color: '#ef4444', fontSize: 14, marginBottom: 12 }}>
                            デッキは{DECK_SIZE}枚にしてください
                        </p>
                    )}

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {deck.map((cardId, index) => {
                            const card = getCardById(cardId);
                            if (!card) return null;

                            return (
                                <div
                                    key={`${cardId}-${index}`}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                        padding: '8px 12px',
                                        background: '#252540',
                                        borderRadius: 8,
                                        cursor: 'pointer',
                                    }}
                                    onClick={() => removeFromDeck(cardId)}
                                >
                                    <span>{card.name}</span>
                                    <span style={{ color: '#666', fontSize: 12 }}>×</span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
};
