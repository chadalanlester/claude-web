import { Routes, Route, Navigate } from 'react-router-dom';
import NavBar from './components/NavBar.tsx';
import TokenStatsBar from './components/TokenStatsBar.tsx';
import Sessions from './views/Sessions.tsx';
import Chat from './views/Chat.tsx';
import History from './views/History.tsx';
import HistoryDetail from './views/HistoryDetail.tsx';

export default function App() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <NavBar />
      <TokenStatsBar />
      <div style={{ flex: 1, overflow: 'auto' }}>
        <Routes>
          <Route path="/" element={<Navigate to="/sessions" replace />} />
          <Route path="/sessions" element={<Sessions />} />
          <Route path="/sessions/:id" element={<Chat />} />
          <Route path="/history" element={<History />} />
          <Route path="/history/:id" element={<HistoryDetail />} />
        </Routes>
      </div>
    </div>
  );
}
