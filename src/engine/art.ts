// ========================================
// Procedural Card Art Generation
// ========================================

import type { Card, Element, Rarity } from './types';
import { createRng } from './rng';
import { getCachedArt, saveArtToCache } from './save';

const ELEMENT_COLORS: Record<Element, { primary: string; secondary: string }> = {
    logic: { primary: '#3b82f6', secondary: '#1e40af' },
    emotion: { primary: '#ef4444', secondary: '#991b1b' },
    sarcasm: { primary: '#22c55e', secondary: '#166534' },
};

const DEFAULT_COLORS = { primary: '#6b7280', secondary: '#374151' };

/**
 * Generate procedural card art using Canvas
 */
export function generateCardArt(card: Card): string {
    const seed = card.artSeed || card.id;
    const rng = createRng(seed);

    const width = 200;
    const height = 280;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;

    const colors = card.element ? ELEMENT_COLORS[card.element] : DEFAULT_COLORS;

    // Background gradient
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, colors.primary);
    gradient.addColorStop(1, colors.secondary);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    // Add noise texture
    for (let i = 0; i < 2000; i++) {
        const x = rng() * width;
        const y = rng() * height;
        const alpha = rng() * 0.15;
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
        ctx.fillRect(x, y, 1, 1);
    }

    // Draw abstract shapes based on card type
    if (card.kind === 'monster') {
        drawMonsterShapes(ctx, rng, width, height, colors);
    } else if (card.kind === 'spell') {
        drawSpellShapes(ctx, rng, width, height);
    } else {
        drawTrapShapes(ctx, rng, width, height);
    }

    // Add rarity effects
    addRarityEffect(ctx, card.rarity, width, height, rng);

    // Add watermark text
    ctx.save();
    ctx.globalAlpha = 0.1;
    ctx.font = 'bold 24px sans-serif';
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.translate(width / 2, height / 2);
    ctx.rotate(-0.3);
    ctx.fillText(card.name.slice(0, 6), 0, 0);
    ctx.restore();

    return canvas.toDataURL('image/png');
}

function drawMonsterShapes(
    ctx: CanvasRenderingContext2D,
    rng: () => number,
    width: number,
    height: number,
    colors: { primary: string; secondary: string }
): void {
    // Draw geometric monster silhouette
    const centerX = width / 2;
    const centerY = height / 2 - 20;

    // Main body circle
    ctx.beginPath();
    ctx.arc(centerX, centerY, 50 + rng() * 20, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fill();

    // Eyes
    const eyeOffset = 15 + rng() * 10;
    ctx.beginPath();
    ctx.arc(centerX - eyeOffset, centerY - 10, 8, 0, Math.PI * 2);
    ctx.arc(centerX + eyeOffset, centerY - 10, 8, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.fill();

    // Additional shapes
    for (let i = 0; i < 3; i++) {
        const x = rng() * width;
        const y = rng() * height;
        const size = 20 + rng() * 40;
        ctx.beginPath();
        if (rng() > 0.5) {
            ctx.arc(x, y, size / 2, 0, Math.PI * 2);
        } else {
            ctx.rect(x - size / 2, y - size / 2, size, size);
        }
        ctx.fillStyle = `rgba(255, 255, 255, ${0.05 + rng() * 0.1})`;
        ctx.fill();
    }
}

function drawSpellShapes(
    ctx: CanvasRenderingContext2D,
    rng: () => number,
    width: number,
    height: number
): void {
    // Draw magical circles
    const centerX = width / 2;
    const centerY = height / 2;

    for (let i = 0; i < 3; i++) {
        const radius = 30 + i * 20 + rng() * 10;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.3 - i * 0.08})`;
        ctx.lineWidth = 2;
        ctx.stroke();
    }

    // Draw star pattern
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
        const angle = (i * Math.PI * 2) / 5 - Math.PI / 2;
        const x = centerX + Math.cos(angle) * 40;
        const y = centerY + Math.sin(angle) * 40;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.fill();
}

function drawTrapShapes(
    ctx: CanvasRenderingContext2D,
    rng: () => number,
    width: number,
    height: number
): void {
    // Draw warning pattern
    const centerX = width / 2;
    const centerY = height / 2;

    // Triangle warning sign
    ctx.beginPath();
    ctx.moveTo(centerX, centerY - 50);
    ctx.lineTo(centerX - 45, centerY + 30);
    ctx.lineTo(centerX + 45, centerY + 30);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255, 200, 0, 0.4)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Exclamation mark
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(centerX - 5, centerY - 25, 10, 30);
    ctx.beginPath();
    ctx.arc(centerX, centerY + 15, 6, 0, Math.PI * 2);
    ctx.fill();
}

function addRarityEffect(
    ctx: CanvasRenderingContext2D,
    rarity: Rarity,
    width: number,
    height: number,
    rng: () => number
): void {
    if (rarity === 'C') return;

    if (rarity === 'R') {
        // Light shimmer for R
        const gradient = ctx.createLinearGradient(0, 0, width, height);
        gradient.addColorStop(0, 'rgba(255, 255, 255, 0)');
        gradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.1)');
        gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);
    }

    if (rarity === 'SR') {
        // Holographic effect for SR
        for (let i = 0; i < 5; i++) {
            const x = rng() * width;
            const gradient = ctx.createLinearGradient(x, 0, x + 50, height);
            gradient.addColorStop(0, 'rgba(255, 0, 255, 0)');
            gradient.addColorStop(0.3, 'rgba(255, 255, 0, 0.15)');
            gradient.addColorStop(0.5, 'rgba(0, 255, 255, 0.15)');
            gradient.addColorStop(0.7, 'rgba(255, 0, 255, 0.15)');
            gradient.addColorStop(1, 'rgba(255, 255, 0, 0)');
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, width, height);
        }

        // Sparkles
        for (let i = 0; i < 8; i++) {
            const x = rng() * width;
            const y = rng() * height;
            ctx.beginPath();
            ctx.arc(x, y, 2, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
            ctx.fill();
        }
    }
}

/**
 * Get or generate card art (with caching)
 */
export function getOrGenerateArt(card: Card): string {
    // If artUrl exists, use it
    if (card.artUrl) {
        return card.artUrl;
    }

    // Check cache
    const cached = getCachedArt(card.id);
    if (cached) {
        return cached;
    }

    // Generate and cache
    const dataUrl = generateCardArt(card);
    saveArtToCache(card.id, dataUrl);
    return dataUrl;
}
