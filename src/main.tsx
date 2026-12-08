import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/noto-sans-telugu';
import '@fontsource-variable/noto-sans';
import './index.css';
import './hearth.css';
import './cards.css';
import './theatre.css';
import App from './App.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
