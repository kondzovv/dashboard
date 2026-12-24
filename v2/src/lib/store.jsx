import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import { normalize, clone, resetRecurring, checkStreakReset, unlockAchievements, DEFAULT_STATE } from './logic';
import { sfx } from './sfx';
import { updateWidget, restoreWidget } from './widget';

// Same Firebase project as the original app — one account, one document per user.
const firebaseConfig = {
  apiKey: 'AIzaSyCIaVBigTYEg9EAibSerc2MK2Ev1cfih1o',
  authDomain: 'dashboard-8361e.firebaseapp.com',
  projectId: 'dashboard-8361e',
  storageBucket: 'dashboard-8361e.firebasestorage.app',
  messagingSenderId: '19270555017',
  appId: '1:19270555017:web:11be259f30f6163cc3bd58',
};
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
const db = getFirestore(app);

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
    let alive = true;
    const ref = doc(db, 'users', user.uid);
    (async () => {
      try {
        const snap = await getDoc(ref);
        const s = snap.exists() ? normalize(snap.data()) : { ...clone(DEFAULT_STATE), createdAt: new Date().toISOString() };
        checkStreakReset(s); resetRecurring(s);
        if (!alive) return;
        stateRef.current = s; setState(s);
        restoreWidget(s);
        if (!snap.exists()) persist(user.uid);
      } catch (e) { console.error(e); setSaveError(true); setState(normalize({})); }
    })();
    // Live sync: picks up edits made in the old app or on another device.
    const unsub = onSnapshot(ref, (snap) => {
      if (!snap.exists() || snap.metadata.hasPendingWrites || saveTimer.current || !stateRef.current) return;
      const s = normalize(snap.data()); resetRecurring(s);
      stateRef.current = s; setState(s); updateWidget(s);
    });
    return () => { alive = false; unsub(); };
  }, [user, persist]);

  /** Apply a mutation to a draft copy, check achievements, persist. Returns fn's result. */
  const mutate = useCallback((fn) => {
    if (!stateRef.current || !user) return undefined;
    const draft = clone(stateRef.current);
    const result = fn(draft);
    const fresh = unlockAchievements(draft);
    stateRef.current = draft; setState(draft);
    persist(user.uid); updateWidget(draft);
    fresh.forEach((a, i) => setTimeout(() => { pushToast('Odblokowano: ' + a.name, a.desc, 'gold'); sfx.achievement(draft); }, 700 + i * 900));
    return result;
  }, [user, persist, pushToast]);

  return (
    <Ctx.Provider value={{ user, state, mutate, toasts, pushToast, saveError }}>
      {children}
    </Ctx.Provider>
  );
}
