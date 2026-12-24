// Script for the free Scriptable app (iOS): Home Screen and Lock Screen
// widgets with today's tasks, coins and streak. It signs in with the same
// account (credentials stay in the iPhone Keychain) and reads the user's
// Firestore document over REST — the app itself is never involved.
import { firebaseConfig } from './store';

export function scriptableScript() {
  return `// Pulpit — widget (Scriptable). Uruchom raz w Scriptable, żeby się zalogować.
// Variables used by Scriptable.
// icon-color: yellow; icon-glyph: sun;
const API_KEY = '${firebaseConfig.apiKey}';
const PROJECT = '${firebaseConfig.projectId}';
const APP_URL = 'https://kondzovv.github.io/dashboard/app/';
const INK = new Color('#1f1b16'), SUN = new Color('#f3cf52'), PAPER = new Color('#f7f4ee'), MUTE = new Color('#7b7266');

async function creds() {
  if (Keychain.contains('pulpit-email')) return { email: Keychain.get('pulpit-email'), pw: Keychain.get('pulpit-pw') };
  if (config.runsInWidget) return null;
  const a = new Alert();
  a.title = 'Pulpit';
  a.message = 'Zaloguj się tym samym kontem co w apce. Dane zostają w pęku kluczy iPhone’a.';
  a.addTextField('E-mail'); a.addSecureTextField('Hasło');
  a.addAction('Zapisz'); a.addCancelAction('Anuluj');
  if ((await a.present()) === -1) return null;
  Keychain.set('pulpit-email', a.textFieldValue(0).trim());
  Keychain.set('pulpit-pw', a.textFieldValue(1));
  return { email: Keychain.get('pulpit-email'), pw: Keychain.get('pulpit-pw') };
}

function dec(v) {
  if (!v) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('mapValue' in v) { const o = {}; for (const [k, x] of Object.entries(v.mapValue.fields || {})) o[k] = dec(x); return o; }
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(dec);
  return null;
}

async function load() {
  const c = await creds();
  if (!c) return { error: 'Otwórz skrypt w Scriptable i zaloguj się' };
  const r = new Request('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=' + API_KEY);
  r.method = 'POST'; r.headers = { 'Content-Type': 'application/json' };
  r.body = JSON.stringify({ email: c.email, password: c.pw, returnSecureToken: true });
  const a = await r.loadJSON();
  if (!a.idToken) { Keychain.remove('pulpit-email'); return { error: 'Złe hasło. Uruchom skrypt ponownie' }; }
  const d = new Request('https://firestore.googleapis.com/v1/projects/' + PROJECT + '/databases/(default)/documents/users/' + a.localId);
  d.headers = { Authorization: 'Bearer ' + a.idToken };
  const j = await d.loadJSON();
  const o = {}; for (const [k, x] of Object.entries(j.fields || {})) o[k] = dec(x);
  return o;
}

function today(s) {
  const t = new Date().toISOString().slice(0, 10);
  const mon = new Date(); mon.setUTCDate(mon.getUTCDate() - ((mon.getUTCDay() + 6) % 7));
  const wk = mon.toISOString().slice(0, 10);
  const done = (x) => x.completed && (x.type === 'daily' ? (x.lastCompletedAt || '').slice(0, 10) === t : x.type === 'weekly' ? (x.lastCompletedAt || '').slice(0, 10) >= wk : true);
  const list = (s.tasks || []).filter((x) => !done(x) || (x.lastCompletedAt || '').slice(0, 10) === t).map((x) => ({ ...x, done: done(x) }));
  list.sort((a, b) => Number(a.done) - Number(b.done));
  return list;
}

const s = await load();
const fam = config.widgetFamily || 'medium';
const w = new ListWidget();
w.url = APP_URL;
w.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);

if (s.error) {
  const t = w.addText(s.error); t.font = Font.systemFont(12);
} else {
  const list = today(s), open = list.filter((x) => !x.done), n = list.length - open.length;
  if (fam === 'accessoryInline') {
    w.addText('☀︎ ' + n + '/' + list.length + ' zadań · ' + s.coins + ' monet');
  } else if (fam === 'accessoryCircular') {
    w.addAccessoryWidgetBackground = true;
    const big = w.addText(n + '/' + list.length); big.font = Font.boldRoundedSystemFont(18); big.centerAlignText();
    const l = w.addText('zadań'); l.font = Font.systemFont(10); l.centerAlignText();
  } else if (fam === 'accessoryRectangular') {
    const h = w.addText('☀︎ ' + n + '/' + list.length + ' · ' + s.coins + ' monet'); h.font = Font.semiboldSystemFont(13);
    for (const x of open.slice(0, 2)) { const t = w.addText('○ ' + x.title); t.font = Font.systemFont(12); t.lineLimit = 1; }
    if (!open.length) { const t = w.addText('Wszystko na dziś zrobione'); t.font = Font.systemFont(12); }
  } else {
    w.backgroundColor = Color.dynamic(PAPER, INK);
    w.setPadding(14, 16, 14, 16);
    const top = w.addStack(); top.centerAlignContent();
    const sun = top.addText('◓'); sun.textColor = SUN; sun.font = Font.boldSystemFont(15);
    top.addSpacer(6);
    const ti = top.addText('Zadania dziś'); ti.font = Font.semiboldSystemFont(14); ti.textColor = Color.dynamic(INK, PAPER);
    top.addSpacer();
    const c = top.addText(n + '/' + list.length); c.font = Font.lightSystemFont(20); c.textColor = Color.dynamic(INK, PAPER);
    w.addSpacer(8);
    const max = fam === 'small' ? 3 : fam === 'large' ? 10 : 4;
    for (const x of list.slice(0, max)) {
      const r = w.addStack(); r.centerAlignContent();
      const dot = r.addText(x.done ? '●' : '○'); dot.textColor = x.done ? SUN : MUTE; dot.font = Font.systemFont(11);
      r.addSpacer(6);
      const t = r.addText(x.title); t.font = Font.systemFont(13); t.lineLimit = 1; t.textColor = x.done ? MUTE : Color.dynamic(INK, PAPER);
      if (fam !== 'small') { r.addSpacer(); const rw = r.addText('+' + (x.coinReward || 0)); rw.font = Font.systemFont(11); rw.textColor = MUTE; }
      w.addSpacer(4);
    }
    w.addSpacer();
    const b = w.addStack();
    const coins = b.addText(s.coins + ' monet'); coins.font = Font.mediumSystemFont(12); coins.textColor = Color.dynamic(INK, PAPER);
    b.addSpacer();
    const st = b.addText((s.streak || 0) + ' dni serii · lvl ' + s.level); st.font = Font.systemFont(12); st.textColor = MUTE;
  }
}

if (config.runsInWidget) Script.setWidget(w);
else await w.presentMedium();
Script.complete();
`;
}
