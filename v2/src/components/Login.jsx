import { useState } from 'react';
import { motion } from 'motion/react';
import { login, register } from '../lib/store';
import { Button, Field, inputCls, spring } from './ui';
import { Logo, LogoMark } from './Logo';

const ERR = {
  'auth/invalid-email': 'Nieprawidłowy email',
  'auth/wrong-password': 'Błędne hasło',
  'auth/user-not-found': 'Nie ma takiego konta',
  'auth/email-already-in-use': 'Email już zarejestrowany',
  'auth/weak-password': 'Hasło zbyt słabe (min. 6 znaków)',
  'auth/invalid-credential': 'Błędne dane logowania',
  'auth/too-many-requests': 'Za dużo prób, poczekaj chwilę',
};

export default function Login() {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!email || !pw) return setErr('Wypełnij oba pola');
    setBusy(true); setErr('');
    try { await (mode === 'login' ? login(email.trim(), pw) : register(email.trim(), pw)); }
    catch (e2) { setErr(ERR[e2.code] || 'Błąd: ' + e2.code); }
    finally { setBusy(false); }
  };

  return (
    <div className="grid min-h-[100dvh] grid-cols-1 lg:grid-cols-[1.1fr_1fr]">
      <div className="hidden flex-col justify-between p-12 lg:flex">
        <span className="flex w-fit items-center rounded-full border border-ink/25 py-1.5 pr-4 pl-3 text-lg"><Logo /></span>
        <div className="max-w-md">
          <p className="text-5xl leading-[1.05] font-light tracking-tighter">Zadania, kasa i focus. Jeden ekran, jeden dzień.</p>
          <p className="mt-5 text-mute">Twoje zadania, kasa i focus — zsynchronizowane między telefonem a komputerem.</p>
        </div>
        <div className="flex gap-2">
          <span className="h-10 w-28 rounded-full bg-ink" />
          <span className="h-10 w-20 rounded-full bg-sun" />
          <span className="stripes h-10 w-40 rounded-full border border-ink/10" />
        </div>
      </div>
      <div className="flex items-center justify-center p-5">
        <motion.form
          onSubmit={submit}
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={spring}
          className="glass flex w-full max-w-sm flex-col gap-4 rounded-[2rem] p-7"
        >
          <LogoMark size={40} className="mb-1" />
          <div>
            <h1 className="text-2xl font-medium tracking-tight">{mode === 'login' ? 'Zaloguj się' : 'Załóż konto'}</h1>
            <p className="mt-1 text-sm text-mute">Synchronizacja przez Firebase.</p>
          </div>
          <Field label="Email">
            <input className={inputCls} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label="Hasło" error={err}>
            <input className={inputCls} type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={pw} onChange={(e) => setPw(e.target.value)} />
          </Field>
          <Button type="submit" disabled={busy} className="mt-1 w-full">{busy ? 'Chwila…' : mode === 'login' ? 'Zaloguj' : 'Utwórz konto'}</Button>
          <button type="button" className="text-sm text-mute hover:text-ink" onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setErr(''); }}>
            {mode === 'login' ? 'Pierwszy raz? Załóż konto' : 'Masz konto? Zaloguj się'}
          </button>
        </motion.form>
      </div>
    </div>
  );
}
