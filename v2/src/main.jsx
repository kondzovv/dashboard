import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { StoreProvider } from './lib/store';

createRoot(document.getElementById('root')).render(
  <StoreProvider>
    <App />
  </StoreProvider>
);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
