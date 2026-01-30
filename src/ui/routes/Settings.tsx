// ========================================
// Settings Screen
// ========================================

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useGameStore } from '../../engine/store';
import { clearArtCache, loadArtCache } from '../../engine/save';
import { ConfirmModal } from '../components/Modal';

export const Settings: React.FC = () => {
    const { save, loadSaveData, resetGame } = useGameStore();
    const [showResetConfirm, setShowResetConfirm] = useState(false);
    const [showClearCacheConfirm, setShowClearCacheConfirm] = useState(false);
    const [cacheSize, setCacheSize] = useState(0);

    useEffect(() => {
        loadSaveData();
        updateCacheSize();
    }, []);

    const updateCacheSize = () => {
        const cache = loadArtCache();
        setCacheSize(Object.keys(cache).length);
    };

    const handleReset = () => {
        resetGame();
        setShowResetConfirm(false);
    };

    const handleClearCache = () => {
        clearArtCache();
        updateCacheSize();
        setShowClearCacheConfirm(false);
    };

    return (
        <div className="app-container">
            <Link to="/" className="nav-back">← ホームに戻る</Link>
            <h1 className="page-title">設定</h1>

            {/* Progress */}
            <div className="settings-section">
                <h3>進行状況</h3>
                <div className="settings-row">
                    <span className="settings-label">勝利数</span>
                    <span className="settings-value" style={{ color: '#22c55e' }}>
                        {save.progress.wins}
                    </span>
                </div>
                <div className="settings-row">
                    <span className="settings-label">敗北数</span>
                    <span className="settings-value" style={{ color: '#ef4444' }}>
                        {save.progress.losses}
                    </span>
                </div>
                <div className="settings-row">
                    <span className="settings-label">所持カード</span>
                    <span className="settings-value">
                        {Object.values(save.ownedCards).reduce((a, b) => a + b, 0)} 枚
                    </span>
                </div>
            </div>

            {/* Data Management */}
            <div className="settings-section">
                <h3>データ管理</h3>
                <div className="settings-row">
                    <span className="settings-label">アートキャッシュ</span>
                    <span className="settings-value">{cacheSize} 枚</span>
                </div>
                <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
                    <button
                        className="btn btn-secondary"
                        onClick={() => setShowClearCacheConfirm(true)}
                    >
                        キャッシュ削除
                    </button>
                    <button
                        className="btn btn-danger"
                        onClick={() => setShowResetConfirm(true)}
                    >
                        セーブ初期化
                    </button>
                </div>
            </div>

            {/* Version Info */}
            <div className="settings-section">
                <h3>バージョン情報</h3>
                <div className="settings-row">
                    <span className="settings-label">レスバ剣闘士TCG</span>
                    <span className="settings-value">MVP v1.0</span>
                </div>
            </div>

            {/* Reset Confirm Modal */}
            {showResetConfirm && (
                <ConfirmModal
                    title="セーブ初期化"
                    message="すべての進行状況とデッキ設定が削除されます。本当によろしいですか？"
                    confirmText="初期化する"
                    onConfirm={handleReset}
                    onCancel={() => setShowResetConfirm(false)}
                    danger
                />
            )}

            {/* Clear Cache Confirm Modal */}
            {showClearCacheConfirm && (
                <ConfirmModal
                    title="キャッシュ削除"
                    message="生成されたカードアートのキャッシュを削除します。次回表示時に再生成されます。"
                    confirmText="削除する"
                    onConfirm={handleClearCache}
                    onCancel={() => setShowClearCacheConfirm(false)}
                />
            )}
        </div>
    );
};
