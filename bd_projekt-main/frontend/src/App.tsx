import React, { useState, useEffect } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import { Sidebar } from './components/Sidebar';
import type {UserProfile} from './types';
import { Spinner, Alert } from 'react-bootstrap';

import AdminPage from './pages/AdminPage';
import TaborPage from './pages/TaborPage';
import AnnouncementsPage from './pages/AnnouncementsPage';
import StopsManagementPage from './pages/StopsManagementPage';
import StopSearchPage from './pages/StopSearchPage';
import RoutesPage from './pages/RoutesPage';
import DispatcherPage from './pages/DispatcherPage';
import ConnectionSearchPage from './pages/ConnectionSearchPage';

const App: React.FC = () => {
  const {
    isAuthenticated,
    loginWithRedirect,
    logout,
    getAccessTokenSilently,
    user,
    isLoading,
    error
  } = useAuth0();

  const [activeTab, setActiveTab] = useState<string>('trasa');
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [backendError, setBackendError] = useState<string | null>(null);

  useEffect(() => {
    const syncUser = async () => {
      if (isAuthenticated && user) {
        try {
          const token = await getAccessTokenSilently();
          const baseUrl = import.meta.env.VITE_API_URL;

          await fetch(`${baseUrl}/api/register/`, {
            headers: { Authorization: `Bearer ${token}` }
          });

          const response = await fetch(`${baseUrl}/api/user/`, {
            headers: { Authorization: `Bearer ${token}` }
          });

          if (response.ok) {
            const data: UserProfile = await response.json();
            setProfile(data);
            setBackendError(null);

            if (data.permission === 'A') setActiveTab('admin');
            else if (data.permission === 'P') setActiveTab('linie');
            else if (data.permission === 'D') setActiveTab('dyspozycja');
          } else {
            setBackendError("Nie udało się pobrać profilu użytkownika z backendu.");
          }
        } catch (err) {
          console.error("Błąd synchronizacji:", err);
          setBackendError("Błąd połączenia z API.");
        }
      } else {
        setProfile(null);
        setActiveTab('trasa');
      }
    };

    syncUser();
  }, [isAuthenticated, user, getAccessTokenSilently]);

  // Funkcja pomocnicza do wyświetlania treści (Switch)
  // To ułatwia czytanie kodu HTML poniżej
  const renderContent = () => {
    switch (activeTab) {
      case 'trasa':
        return <ConnectionSearchPage />;
      case 'admin':
        return <AdminPage />;
      case 'tabor':
        return <TaborPage />;
      case 'linie':
        return <RoutesPage />;
      case 'dyspozycja':
        return <DispatcherPage />;
      case 'przystanek_szukaj':
         return <StopSearchPage />;
      case 'komunikaty':
         return <AnnouncementsPage />;
      case 'przystanki':
         return <StopsManagementPage />;
      default:
        return <div className="p-3">Wybierz zakładkę z menu.</div>;
    }
  };

  // 1. EKRAN ŁADOWANIA (Auth0 mieli dane)
  if (isLoading) {
    return (
      <div className="d-flex flex-column justify-content-center align-items-center vh-100 bg-light">
        <Spinner animation="border" variant="primary" role="status" />
        <span className="mt-3 text-muted">Weryfikacja tożsamości...</span>
      </div>
    );
  }

  // 2. EKRAN BŁĘDU (np. Auth0 źle skonfigurowane)
  if (error) {
    return (
      <div className="d-flex justify-content-center align-items-center vh-100">
        <Alert variant="danger">
          <Alert.Heading>Błąd logowania Auth0</Alert.Heading>
          <p>{error.message}</p>
        </Alert>
      </div>
    );
  }

  // 3. GŁÓWNY EKRAN APLIKACJI
  return (
    <div className="d-flex" style={{ minHeight: '100vh' }}>
      {/* Pasek boczny */}
      <Sidebar
        userRole={profile?.permission || null}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isAuthenticated={isAuthenticated}
        onLogin={() => loginWithRedirect()}
        onLogout={() => logout({ logoutParams: { returnTo: window.location.origin } })}
      />

      {/* Główna treść */}
      <main className="flex-grow-1 bg-light" style={{ marginLeft: '260px' }}>

        {/* Nagłówek strony */}
        <header className="bg-white shadow-sm p-3 mb-4 d-flex justify-content-between align-items-center">
          <h4 className="m-0 text-primary fw-bold">
            {activeTab.charAt(0).toUpperCase() + activeTab.slice(1).replace('_', ' ')}
          </h4>

          {isAuthenticated && profile && (
            <div className="text-end">
              <small className="d-block text-muted">Zalogowany jako</small>
              <span className="fw-bold">{profile.email}</span>
              <span className="badge bg-secondary ms-2">{profile.permission}</span>
            </div>
          )}
        </header>

        {/* Ewentualny błąd z backendu (np. serwer leży) */}
        {backendError && (
          <div className="container-fluid px-4">
             <Alert variant="warning" onClose={() => setBackendError(null)} dismissible>
               {backendError}
             </Alert>
          </div>
        )}

        {/* Zawartość zakładki */}
        <div className="container-fluid px-4">
          <div className="bg-white p-4 rounded shadow-sm" style={{ minHeight: '80vh' }}>
            {renderContent()}
          </div>
        </div>

      </main>
    </div>
  );
};

export default App;
