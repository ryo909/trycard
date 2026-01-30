// ========================================
// CardView Component
// ========================================

import React, { useEffect, useState } from 'react';
import type { Card, CardInstance, Position } from '../../engine/types';
import { getCardById, getEffectiveAtk, getEffectiveDef } from '../../engine/cardUtils';
import { getOrGenerateArt } from '../../engine/art';
import '../../styles/card.css';

interface CardViewProps {
    card: Card;
    instance?: CardInstance;
    selected?: boolean;
    onClick?: () => void;
    showDetail?: boolean;
    small?: boolean;
}

export const CardView: React.FC<CardViewProps> = ({
    card,
    instance,
    selected = false,
    onClick,
    showDetail = false,
    small = false,
}) => {
    const [artUrl, setArtUrl] = useState<string>('');

    useEffect(() => {
        // Generate art on mount
        const url = getOrGenerateArt(card);
        setArtUrl(url);
    }, [card]);

    const isMonster = card.kind === 'monster';
    const isFaceDown = instance?.faceDown;

    // Calculate effective stats if instance exists
    const atk = isMonster
        ? instance
            ? getEffectiveAtk(card.atk || 0, instance.buffs)
            : card.atk
        : null;
    const def = isMonster
        ? instance
            ? getEffectiveDef(card.def || 0, instance.buffs)
            : card.def
        : null;

    const classNames = [
        'card',
        card.element ? `element-${card.element}` : '',
        `kind-${card.kind}`,
        `rarity-${card.rarity}`,
        selected ? 'selected' : '',
        isFaceDown ? 'face-down' : '',
        small ? 'small' : '',
    ]
        .filter(Boolean)
        .join(' ');

    if (showDetail) {
        return (
            <div className="card-detail">
                {!isFaceDown && artUrl && (
                    <img src={artUrl} alt={card.name} className="card-art" />
                )}
                <div className="card-name">{isFaceDown ? '???' : card.name}</div>
                {isMonster && !isFaceDown && (
                    <div className="card-stats">
                        <span>ATK {atk}</span>
                        <span>DEF {def}</span>
                    </div>
                )}
                {!isFaceDown && (
                    <>
                        <div className="card-effect">{card.effectText}</div>
                        <div className="card-flavor">{card.flavorText}</div>
                    </>
                )}
            </div>
        );
    }

    return (
        <div className={classNames} onClick={onClick}>
            <span className={`rarity-badge rarity-${card.rarity}`}>{card.rarity}</span>

            {!isFaceDown && artUrl && (
                <img src={artUrl} alt={card.name} className="card-art" />
            )}

            {instance && isMonster && !isFaceDown && (
                <span className={`position-indicator position-${instance.position}`}>
                    {instance.position}
                </span>
            )}

            <div className="card-info">
                <div className="card-name">{isFaceDown ? '???' : card.name}</div>
                {isMonster && !isFaceDown && (
                    <div className="card-stats">
                        <span>ATK {atk}</span>
                        <span>DEF {def}</span>
                    </div>
                )}
                {!isMonster && !isFaceDown && (
                    <div className="card-stats">
                        <span>{card.kind === 'spell' ? '魔法' : '罠'}</span>
                    </div>
                )}
            </div>
        </div>
    );
};

// Simple card display by ID
interface CardByIdProps {
    cardId: string;
    instance?: CardInstance;
    selected?: boolean;
    onClick?: () => void;
}

export const CardById: React.FC<CardByIdProps> = ({
    cardId,
    instance,
    selected,
    onClick,
}) => {
    const card = getCardById(cardId);
    if (!card) return null;
    return (
        <CardView
            card={card}
            instance={instance}
            selected={selected}
            onClick={onClick}
        />
    );
};
