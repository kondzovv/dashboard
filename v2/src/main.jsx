import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { StoreProvider } from './lib/store';
import { Sky } from './components/wow';

createRoot(document.getElementById('root')).render(
  <>
    <Sky />
    <StoreProvider>
      <App />
    </StoreProvider>
  </>
);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
