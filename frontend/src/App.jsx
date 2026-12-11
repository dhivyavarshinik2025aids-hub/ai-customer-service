import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Sidebar from './components/Sidebar';
import DashboardPage from './pages/DashboardPage';
import TicketsPage from './pages/TicketsPage';
import TicketDetailPage from './pages/TicketDetailPage';
import KnowledgeBasePage from './pages/KnowledgeBasePage';
import ChatbotPage from './pages/ChatbotPage';
import { healthApi } from './services/api';

export default function App() {
  const [health, setHealth] = useState(null);

  useEffect(() => {
    healthApi
      .check()
      .then((data) => setHealth(data))
      .catch(() => setHealth({ dbConnected: false, geminiConfigured: false }));
  }, []);

  return (
    <BrowserRouter>
      <Toaster position="top-right" />
      <div className="app-shell">
        <Sidebar health={health} />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/tickets" element={<TicketsPage />} />
            <Route path="/tickets/:id" element={<TicketDetailPage />} />
            <Route path="/knowledge-base" element={<KnowledgeBasePage />} />
            <Route path="/chatbot" element={<ChatbotPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
