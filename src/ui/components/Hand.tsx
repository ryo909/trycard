// ========================================
// Hand Component
// ========================================

import React from 'react';
import type { Card } from '../../engine/types';
import { getCardById } from '../../engine/cardUtils';
import { CardView } from './CardView';

interface HandProps {
    cardIds: string[];
    selectedId?: string | null;
    onCardClick?: (cardId: string, card: Card) => void;
    hidden?: boolean;
}

export const Hand: React.FC<HandProps> = ({
    cardIds,
    selectedId,
    onCardClick,
    hidden = false,
}) => {
    return (
        <div className="hand-area">
            <div className="hand-title">
                手札 ({cardIds.length}/6)
            </div>
            <div className="hand-cards">
                {cardIds.map((cardId, index) => {
                    const card = getCardById(cardId);
                    if (!card) return null;

                    if (hidden) {
                        return (
                            <div
                                key={`${cardId}-${index}`}
                                className="card face-down"
                                style={{ width: 80, height: 112 }}
                            />
                        );
                    }

                    return (
                        <CardView
                            key={`${cardId}-${index}`}
                            card={card}
                            selected={selectedId === cardId}
                            onClick={() => onCardClick?.(cardId, card)}
                        />
                    );
                })}
            </div>
        </div>
    );
};
