import { NavLink } from 'react-router-dom';
import { useSessionList } from '../hooks/useSessionList.ts';

export default function NavBar() {
  const { sessions } = useSessionList();
  const running = sessions.filter((s) => s.status === 'running').length;

  return (
    <nav className="nav">
      <span className="nav-brand">CLAUDE WEB</span>
      <NavLink
        to="/sessions"
        className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
      >
        SESSIONS
        {running > 0 && <span className="nav-badge">{running}</span>}
      </NavLink>
      <NavLink
        to="/history"
        className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
      >
        HISTORY
      </NavLink>
    </nav>
  );
}
