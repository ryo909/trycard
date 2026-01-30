// ========================================
// Home Screen
// ========================================

import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useGameStore } from '../../engine/store';

export const Home: React.FC = () => {
    const { save, loadSaveData } = useGameStore();

    useEffect(() => {
        loadSaveData();
    }, []);

    return (
        <div className="app-container">
            <h1 className="page-title">レスバ剣闘士TCG</h1>

            <div className="progress-stats">
                <div className="stat-box">
                    <div className="stat-value wins">{save.progress.wins}</div>
                    <div className="stat-label">勝利</div>
                </div>
                <div className="stat-box">
                    <div className="stat-value losses">{save.progress.losses}</div>
                    <div className="stat-label">敗北</div>
                </div>
            </div>

            <div className="home-menu">
                <Link to="/battle" className="menu-btn">
                    <span className="icon">⚔️</span>
                    バトル開始
                </Link>
                <Link to="/deck" className="menu-btn">
                    <span className="icon">📋</span>
                    デッキ編集
                </Link>
                <Link to="/collection" className="menu-btn">
                    <span className="icon">🃏</span>
                    カード図鑑
                </Link>
                <Link to="/settings" className="menu-btn">
                    <span className="icon">⚙️</span>
                    設定
                </Link>
            </div>
        </div>
    );
};
