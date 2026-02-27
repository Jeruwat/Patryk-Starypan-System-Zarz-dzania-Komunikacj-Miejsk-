import React from 'react';
import ReactDOM from 'react-dom/client'; // Zmieniony import
import App from './App';
import { Auth0Provider } from '@auth0/auth0-react';
import { BrowserRouter } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';

// Pobieramy element z index.html
const rootElement = document.getElementById('root');

if (rootElement) {
  const root = ReactDOM.createRoot(rootElement);
  root.render(
    <React.StrictMode>
      <Auth0Provider
          domain={import.meta.env.VITE_AUTH0_DOMAIN}
          clientId={import.meta.env.VITE_AUTH0_CLIENT_ID}
          authorizationParams={{
          redirect_uri: window.location.origin,
          audience: import.meta.env.VITE_AUTH0_AUDIENCE,
        }}
          cacheLocation="localstorage"  // <-- TO JEST KLUCZOWE
          useRefreshTokens={true}       // <-- To pomaga utrzymać sesję
        >
          <BrowserRouter>
            <App />
          </BrowserRouter>
      </Auth0Provider>
    </React.StrictMode>
  );
}
