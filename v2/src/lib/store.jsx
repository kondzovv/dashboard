import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, doc, setDoc, onSnapshot } from 'firebase/firestore';
import { normalize, clone, resetRecurring, checkStreakReset, unlockAchievements, DEFAULT_STATE } from './logic';
import { sfx } from './sfx';
import { updateWidget, restoreWidget } from './widget';
import { fx } from '../components/celebrate';

// Same Firebase project as the original app — one account, one document per user.
export const firebaseConfig = {
  apiKey: 'AIzaSyCIaVBigTYEg9EAibSerc2MK2Ev1cfih1o',
  authDomain: 'dashboard-8361e.firebaseapp.com',
  projectId: 'dashboard-8361e',
  storageBucket: 'dashboard-8361e.firebasestorage.app',
  messagingSenderId: '19270555017',
  appId: '1:19270555017:web:11be259f30f6163cc3bd58',
};
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
// Offline cache: the app opens instantly from IndexedDB and queues writes without network.
let db;
try { db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }); }
catch { db = initializeFirestore(app, {}); }

export const login = (email, pw) => signInWithEmailAndPassword(auth, email, pw);
export const register = (email, pw) => createUserWithEmailAndPassword(auth, email, pw);
export const logout = () => signOut(auth);

const DEMO = import.meta.env.DEV && new URLSearchParams(location.search).has('demo');

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

export function StoreProvider({ children }) {
  const [user, setUser] = useState(undefined); // undefined = auth not resolved yet
  const [state, setState] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [saveError, setSaveError] = useState(false);
  const stateRef = useRef(null);
  const saveTimer = useRef(null);

  const pushToast = useCallback((title, sub, tone = 'default') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, title, sub, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3600);
  }, []);

  const persist = useCallback((uidv) => {
    if (DEMO) return;
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      saveTimer.current = null;
      try { await setDoc(doc(db, 'users', uidv), stateRef.current); setSaveError(false); }
      catch (e) { console.error(e); setSaveError(true); }
    }, 600);
  }, []);

  useEffect(() => {
    if (DEMO) {
      import('./demo').then(({ demoState }) => { const s = demoState(); stateRef.current = s; setState(s); setUser({ uid: 'demo', email: 'alex@demo.app' }); });
      return undefined;
    }
    return onAuthStateChanged(auth, (u) => setUser(u || null));
  }, []);

  useEffect(() => {
    if (DEMO) return undefined;
    if (!user) { setState(null); stateRef.current = null; return undefined; }
    const ref = doc(db, 'users', user.uid);
    let first = true;
    // One listener does it all: the first snapshot usually comes from the offline cache
    // (instant start), later ones are server confirmations and edits from other devices.
    const unsub = onSnapshot(ref, { includeMetadataChanges: true }, (snap) => {
      if (first) {
        if (!snap.exists()) {
          // Only create a fresh document once the *server* says there is none —
          // never on an empty cache, or we'd overwrite real data.
          if (snap.metadata.fromCache) return;
          const s = { ...clone(DEFAULT_STATE), createdAt: new Date().toISOString() };
          first = false; stateRef.current = s; setState(s); persist(user.uid);
          return;
        }
        const s = normalize(snap.data());
        checkStreakReset(s); resetRecurring(s);
        first = false; stateRef.current = s; setState(s); restoreWidget(s);
        return;
      }
      if (!snap.exists() || snap.metadata.hasPendingWrites || saveTimer.current) return;
      const s = normalize(snap.data()); resetRecurring(s);
      stateRef.current = s; setState(s); updateWidget(s);
    }, (e) => { console.error(e); setSaveError(true); });
    return () => { stateRef.current = null; unsub(); };
  }, [user, persist]);

  /** Apply a mutation to a draft copy, check achievements, persist. Returns fn's result. */
  const mutate = useCallback((fn) => {
    if (!stateRef.current || !user) return undefined;
    const draft = clone(stateRef.current);
    const result = fn(draft);
    const fresh = unlockAchievements(draft);
    stateRef.current = draft; setState(draft);
    persist(user.uid); updateWidget(draft);
    fresh.forEach((a, i) => setTimeout(() => { pushToast('Odblokowano: ' + a.name, a.desc, 'gold'); sfx.achievement(draft); fx.confetti(0.35); }, 700 + i * 900));
    return result;
  }, [user, persist, pushToast]);

  return (
    <Ctx.Provider value={{ user, state, mutate, toasts, pushToast, saveError }}>
      {children}
    </Ctx.Provider>
  );
}
