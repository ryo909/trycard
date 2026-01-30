// ========================================
// Modal Component
// ========================================

import React from 'react';
import { useGameStore } from '../../engine/store';

interface ModalProps {
    title: string;
    children: React.ReactNode;
    onClose?: () => void;
}

export const Modal: React.FC<ModalProps> = ({ title, children, onClose }) => {
    const closeModal = useGameStore(s => s.closeModal);

    const handleClose = () => {
        onClose?.();
        closeModal();
    };

    return (
        <div className="modal-overlay" onClick={handleClose}>
            <div className="modal-content" onClick={e => e.stopPropagation()}>
                <div className="modal-title">{title}</div>
                {children}
            </div>
        </div>
    );
};

// Summon Position Modal
interface SummonModalProps {
    cardName: string;
    onSelect: (position: 'ATK' | 'DEF') => void;
}

export const SummonModal: React.FC<SummonModalProps> = ({ cardName, onSelect }) => {
    return (
        <Modal title={`${cardName} を召喚`}>
            <p style={{ textAlign: 'center', marginBottom: 16, color: '#aaa' }}>
                表示形式を選択してください
            </p>
            <div className="modal-actions">
                <button
                    className="btn btn-primary"
                    onClick={() => onSelect('ATK')}
                >
                    攻撃表示
                </button>
                <button
                    className="btn btn-secondary"
                    onClick={() => onSelect('DEF')}
                >
                    守備表示
                </button>
            </div>
        </Modal>
    );
};

// Confirm Modal
interface ConfirmModalProps {
    title: string;
    message: string;
    onConfirm: () => void;
    onCancel?: () => void;
    confirmText?: string;
    cancelText?: string;
    danger?: boolean;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
    title,
    message,
    onConfirm,
    onCancel,
    confirmText = '確認',
    cancelText = 'キャンセル',
    danger = false,
}) => {
    const closeModal = useGameStore(s => s.closeModal);

    return (
        <Modal title={title}>
            <p style={{ textAlign: 'center', marginBottom: 16, color: '#aaa' }}>
                {message}
            </p>
            <div className="modal-actions">
                <button
                    className="btn btn-secondary"
                    onClick={() => {
                        onCancel?.();
                        closeModal();
                    }}
                >
                    {cancelText}
                </button>
                <button
                    className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`}
                    onClick={() => {
                        onConfirm();
                        closeModal();
                    }}
                >
                    {confirmText}
                </button>
            </div>
        </Modal>
    );
};
