import React from 'react';
import { Nav, Button } from 'react-bootstrap';
import { FaBus, FaMapMarkedAlt, FaUserShield, FaSignOutAlt, FaUser, FaClipboardList, FaBullhorn } from 'react-icons/fa';
import type {UserRole, TabConfig} from '../types';

interface SidebarProps {
  userRole: UserRole | null;
  activeTab: string;
  setActiveTab: (id: string) => void;
  onLogout: () => void;
  onLogin: () => void;
  isAuthenticated: boolean;
}

const TABS: TabConfig[] = [
  { id: 'admin', label: 'Administracja', roles: ['A'], icon: <FaUserShield /> },
  { id: 'tabor', label: 'Tabor', roles: ['A'], icon: <FaBus /> },
  { id: 'trasa', label: 'Wyszukiwanie trasy', roles: ['U', 'P', 'D', 'A'], icon: <FaMapMarkedAlt />, isPublic: true },
  { id: 'przystanek_szukaj', label: 'Wyszukiwanie przystanku', roles: ['U', 'P', 'D', 'A'], icon: <FaMapMarkedAlt />, isPublic: true },
  { id: 'linie', label: 'Linie', roles: ['P', 'A'], icon: <FaBus /> },
  { id: 'przystanki', label: 'Przystanki', roles: ['P', 'A'], icon: <FaClipboardList /> },
  { id: 'komunikaty', label: 'Komunikaty', roles: ['P', 'A'], icon: <FaBullhorn /> },
  { id: 'dyspozycja', label: 'Dyspozycja', roles: ['D', 'A'], icon: <FaClipboardList /> },
];

export const Sidebar: React.FC<SidebarProps> = ({ userRole, activeTab, setActiveTab, onLogout, onLogin, isAuthenticated }) => {
  const visibleTabs = TABS.filter(tab =>
    tab.isPublic || (isAuthenticated && userRole && (userRole === 'A' || tab.roles.includes(userRole)))
  );

  return (
    <div className="d-flex flex-column vh-100 bg-dark text-white p-3 shadow" style={{ width: '260px', position: 'fixed', left: 0, top: 0 }}>
      <div className="mb-4 text-center border-bottom pb-3">
        <h5 className="text-primary fw-bold">System Transportu</h5>
        {isAuthenticated && <small className="text-muted text-uppercase">Rola: {userRole}</small>}
      </div>

      <Nav variant="pills" className="flex-column mb-auto">
        {visibleTabs.map(tab => (
          <Nav.Item key={tab.id}>
            <Nav.Link
              active={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`d-flex align-items-center mb-1 ${activeTab === tab.id ? 'btn-primary' : 'text-white'}`}
              style={{ cursor: 'pointer', transition: '0.2s' }}
            >
              <span className="me-3">{tab.icon}</span>
              <span style={{ fontSize: '0.9rem' }}>{tab.label}</span>
            </Nav.Link>
          </Nav.Item>
        ))}
      </Nav>

      <div className="mt-auto pt-3 border-top">
        {isAuthenticated ? (
          <Button variant="outline-danger" className="w-100 d-flex align-items-center justify-content-center" onClick={onLogout}>
            <FaSignOutAlt className="me-2" /> Wyloguj
          </Button>
        ) : (
          <Button variant="primary" className="w-100 d-flex align-items-center justify-content-center" onClick={onLogin}>
            <FaUser className="me-2" /> Zaloguj (Auth0)
          </Button>
        )}
      </div>
    </div>
  );
};
