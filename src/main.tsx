import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles/global.css';
import './i18n';

// The entry point renders the App component into the #root element.  We
// wrap the application in React.StrictMode to highlight potential
// problems during development.  The i18n module is imported once here
// to initialise the translations before any component is rendered.
ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);