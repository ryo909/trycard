// ========================================
// Main App with Router
// ========================================

import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Home } from './routes/Home';
import { Battle } from './routes/Battle';
import { DeckEditor } from './routes/DeckEditor';
import { Collection } from './routes/Collection';
import { Settings } from './routes/Settings';
import '../styles/index.css';
import '../styles/card.css';

export const App: React.FC = () => {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/battle" element={<Battle />} />
                <Route path="/deck" element={<DeckEditor />} />
                <Route path="/collection" element={<Collection />} />
                <Route path="/settings" element={<Settings />} />
            </Routes>
        </BrowserRouter>
    );
};

export default App;
