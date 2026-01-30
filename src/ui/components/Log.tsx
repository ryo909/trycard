// ========================================
// Battle Log Component
// ========================================

import React, { useEffect, useRef } from 'react';

interface LogEntry {
    t: number;
    text: string;
}

interface LogProps {
    entries: LogEntry[];
}

export const Log: React.FC<LogProps> = ({ entries }) => {
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        // Auto-scroll to bottom
        if (containerRef.current) {
            containerRef.current.scrollTop = containerRef.current.scrollHeight;
        }
    }, [entries]);

    return (
        <div className="battle-log" ref={containerRef}>
            {entries.map((entry, i) => (
                <div key={i} className="log-entry">
                    <span className="log-turn">T{entry.t}</span>
                    {entry.text}
                </div>
            ))}
        </div>
    );
};
