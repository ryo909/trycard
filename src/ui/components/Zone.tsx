// ========================================
// Zone Component
// ========================================

import React from 'react';
import type { CardInstance } from '../../engine/types';
import { CardById } from './CardView';

interface ZoneProps {
    instance: CardInstance | null;
    type: 'monster' | 'st';
    onClick?: () => void;
    onCardClick?: () => void;
    isPlayerZone?: boolean;
}

export const Zone: React.FC<ZoneProps> = ({
    instance,
    type,
    onClick,
    onCardClick,
    isPlayerZone = false,
}) => {
    const zoneClass = `zone ${type}-zone ${!instance ? 'empty' : ''}`;

    if (!instance) {
        return (
            <div className={zoneClass} onClick={onClick}>
                <span style={{ color: '#444', fontSize: '24px' }}>+</span>
            </div>
        );
    }

    return (
        <div className={zoneClass}>
            <CardById
                cardId={instance.cardId}
                instance={instance}
                onClick={onCardClick}
            />
        </div>
    );
};

// Zones Row Component
interface ZonesRowProps {
    monsters: (CardInstance | null)[];
    stZones: (CardInstance | null)[];
    isPlayer?: boolean;
    onMonsterZoneClick?: (index: number) => void;
    onSTZoneClick?: (index: number) => void;
    onCardClick?: (instance: CardInstance) => void;
}

export const ZonesRow: React.FC<ZonesRowProps> = ({
    monsters,
    stZones,
    isPlayer = false,
    onMonsterZoneClick,
    onSTZoneClick,
    onCardClick,
}) => {
    return (
        <div>
            <div className="zones-row">
                {monsters.map((inst, i) => (
                    <Zone
                        key={`m-${i}`}
                        instance={inst}
                        type="monster"
                        onClick={() => onMonsterZoneClick?.(i)}
                        onCardClick={() => inst && onCardClick?.(inst)}
                        isPlayerZone={isPlayer}
                    />
                ))}
            </div>
            <div className="zones-row">
                {stZones.map((inst, i) => (
                    <Zone
                        key={`st-${i}`}
                        instance={inst}
                        type="st"
                        onClick={() => onSTZoneClick?.(i)}
                        onCardClick={() => inst && onCardClick?.(inst)}
                        isPlayerZone={isPlayer}
                    />
                ))}
            </div>
        </div>
    );
};
