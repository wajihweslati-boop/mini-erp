import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { setupWarnings } from './setupWarnings';
import 'bootstrap/dist/css/bootstrap.min.css';
import './index.css';

// Afficher les avertissements de configuration
setupWarnings();

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);