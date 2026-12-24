// Desktop widget export (File System Access API → Rainmeter). Ported 1:1 from the
// original app: same file name, same field order, same IndexedDB handle store, so a
// folder chosen in the old app keeps working and existing Rainmeter skins need no change.

export const WIDGET_FILE = 'dashboard-widget.txt';
const SLOTS = 6;
let dirHandle = null;
let writeTimer = null;
let latest = null;
const listeners = new Set();

export const widgetSupported = () => typeof window !== 'undefined' && !!window.showDirectoryPicker;
export const widgetFolder = () => dirHandle?.name || null;
export const onWidgetChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const emit = () => listeners.forEach((l) => l());

function idbHandle(mode, value) {
  return new Promise((resolve) => {
    let req;
    try { req = indexedDB.open('dash-widget', 1); } catch { return resolve(null); }
    req.onupgradeneeded = () => req.result.createObjectStore('kv');
    req.onerror = () => resolve(null);
    req.onsuccess = () => {
      try {
        const tx = req.result.transaction('kv', mode === 'get' ? 'readonly' : 'readwrite');
        const store = tx.objectStore('kv');
        const r = mode === 'get' ? store.get('dir') : mode === 'set' ? store.put(value, 'dir') : store.delete('dir');
        r.onsuccess = () => resolve(mode === 'get' ? r.result : true);
        r.onerror = () => resolve(null);
      } catch { resolve(null); }
    };
  });
}

// --- formatting exactly as the old app did it ---------------------------------
const oldMoney = (n) => { const neg = n < 0; n = Math.round(Math.abs(n)); return (neg ? '-' : '') + n.toLocaleString('pl-PL') + ' zł'; };
const oldNum = (n) => { n = Math.floor(n); if (n >= 1000) return (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace('.0', '') + 'k'; return String(n); };
const sumMonthKey = (s, key) => (s.earnings || []).reduce((a, e) => a + ((e.date || '').slice(0, 7) === key ? (e.amount || 0) : 0), 0);
function hexToRgb(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
  if (!m) return '154,154,168';
  const n = parseInt(m[1], 16);
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
}

export const WF = (() => {
  const map = {}; let i = 0;
  ['UPDATED', 'COINS', 'STREAK', 'MONTH_EARNED', 'MONTH_SUB', 'MONTH_GOAL', 'HAS_GOAL', 'GOAL_PCT', 'GOAL_INFO', 'TASKCOUNT'].forEach((k) => { map[k] = ++i; });
  for (let t = 1; t <= SLOTS; t++) ['', '_R', '_C', '_CAT', '_TYPE'].forEach((sfx) => { map['TASK' + t + sfx] = ++i; });
  map.MORE = ++i;
  return map;
})();
const widgetRegExp = () => '(?siU)' + Object.keys(WF).map((k) => k + '=(.*)').join('\\n') + '\\n';

export function buildWidgetText(state, now = new Date()) {
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const curKey = now.toISOString().slice(0, 7);
  const prevD = new Date(now); prevD.setDate(1); prevD.setMonth(prevD.getMonth() - 1);
  const prevKey = prevD.toISOString().slice(0, 7);
  const thisMonth = sumMonthKey(state, curKey);
  const prevMonth = sumMonthKey(state, prevKey);
  const goal = state.moneyGoal || 0;
  const pct = goal > 0 ? Math.min(100, Math.round((thisMonth / goal) * 100)) : 0;
  let goalInfo;
  if (goal <= 0) goalInfo = 'Brak celu — ustaw w apce';
  else if (thisMonth >= goal) goalInfo = 'Cel osiągnięty!';
  else goalInfo = 'zostało ' + oldMoney(goal - thisMonth);
  let sub;
  if (prevMonth > 0) { const p = Math.round(((thisMonth - prevMonth) / prevMonth) * 100); const a = p > 0 ? '▲' : p < 0 ? '▼' : '▬'; sub = a + ' ' + Math.abs(p) + '% vs poprzedni mies.'; }
  else if (thisMonth > 0) sub = '★ nowy miesiąc — leć dalej!';
  else sub = 'Brak wpisów w tym miesiącu';

  const active = state.tasks.filter((t) => !t.completed);
  const clean = (s) => String(s == null ? '' : s).replace(/[\r\n]/g, ' ').trim();
  const v = {};
  v.UPDATED = hh + ':' + mm; v.COINS = oldNum(state.coins); v.STREAK = state.streak || 0;
  v.MONTH_EARNED = oldMoney(thisMonth); v.MONTH_SUB = sub; v.MONTH_GOAL = goal > 0 ? oldMoney(goal) : '—';
  v.HAS_GOAL = goal > 0 ? '1' : '0'; v.GOAL_PCT = pct; v.GOAL_INFO = goalInfo; v.TASKCOUNT = active.length;
  for (let i = 0; i < SLOTS; i++) {
    const t = active[i]; const n = i + 1;
    if (t) {
      const cat = state.categories.find((c) => c.id === t.categoryId);
      v['TASK' + n] = clean(t.title);
      v['TASK' + n + '_R'] = String(t.coinReward || 0);
      v['TASK' + n + '_C'] = hexToRgb(cat ? cat.color : '#9a9aa8');
      v['TASK' + n + '_CAT'] = clean(cat ? cat.name : '');
      v['TASK' + n + '_TYPE'] = t.type === 'daily' ? 'CODZIENNIE' : t.type === 'weekly' ? 'TYGODNIOWO' : '';
    } else {
      v['TASK' + n] = ''; v['TASK' + n + '_R'] = ''; v['TASK' + n + '_C'] = '22,22,32'; v['TASK' + n + '_CAT'] = ''; v['TASK' + n + '_TYPE'] = '';
    }
  }
  const more = Math.max(0, active.length - SLOTS);
  v.MORE = more > 0 ? '+' + more + ' więcej' : '';
  return Object.keys(WF).map((k) => k + '=' + clean(v[k])).join('\n') + '\n';
}

// --- Rainmeter skins (identical output to the old app) ----------------------------
function skinHead(title) {
  return [
    '; ' + title + ' — Personal Dashboard (widget na pulpit)',
    '; USTAW StatsFile ponizej na plik dashboard-widget.txt z folderu wybranego w apce.',
    '; Najprosciej: utworz C:\\DashboardWidget i wybierz go w apce -> dziala bez zmian.',
    '',
    '[Rainmeter]', 'Update=1000', 'AccurateText=1', 'DynamicWindowSize=1', '',
    '[Variables]',
    'StatsFile=C:\\DashboardWidget\\dashboard-widget.txt',
    'FontName=Segoe UI', '',
    '[MeasureStats]', 'Measure=WebParser', 'URL=file://#StatsFile#', 'CodePage=65001', 'UpdateRate=2', 'ForceReload=1',
    'RegExp=' + widgetRegExp(), '',
  ].join('\r\n');
}
const wpMeasure = (name, idx, extra) => ['[' + name + ']', 'Measure=WebParser', 'URL=[MeasureStats]', 'StringIndex=' + idx].concat(extra || []).concat(['']).join('\r\n');

export function buildGoalSkin() {
  const P = [skinHead('CEL MIESIACA')];
  P.push(wpMeasure('mEarned', WF.MONTH_EARNED, ['IfMatch=^$', 'IfMatchAction=[!ShowMeter hint][!HideMeterGroup data][!Redraw]', 'IfNotMatchAction=[!HideMeter hint][!ShowMeterGroup data][!Redraw]']));
  P.push(wpMeasure('mSub', WF.MONTH_SUB));
  P.push(wpMeasure('mGoal', WF.MONTH_GOAL));
  P.push(wpMeasure('mGoalPct', WF.GOAL_PCT, ['Substitute="":"0"']));
  P.push(wpMeasure('mGoalInfo', WF.GOAL_INFO));
  P.push([
    '[bg]', 'Meter=Shape',
    'Shape=Rectangle 0,0,430,206,20 | Fill Color 9,20,16,242 | StrokeWidth 1 | Stroke Color 0,245,160,45',
    'Shape2=Ellipse 380,-10,140,140 | Fill Color 0,245,160,26 | StrokeWidth 0', '',
    '[lblMonth]', 'Meter=String', 'Group=data', 'X=26', 'Y=22', 'FontFace=#FontName#', 'FontSize=11', 'FontColor=150,150,165', 'StringStyle=Bold', 'AntiAlias=1', 'Text=TEN MIESIAC', '',
    '[bigVal]', 'Meter=String', 'Group=data', 'X=24', 'Y=36', 'FontFace=#FontName#', 'FontSize=42', 'FontColor=0,245,160', 'StringStyle=Bold', 'AntiAlias=1', 'DynamicVariables=1', 'Text=[mEarned]', '',
    '[sub]', 'Meter=String', 'Group=data', 'X=26', 'Y=98', 'FontFace=#FontName#', 'FontSize=12', 'FontColor=150,150,165', 'AntiAlias=1', 'DynamicVariables=1', 'Text=[mSub]', '',
    '[lblGoal]', 'Meter=String', 'Group=data', 'X=26', 'Y=130', 'FontFace=#FontName#', 'FontSize=10', 'FontColor=150,150,165', 'StringStyle=Bold', 'AntiAlias=1', 'Text=CEL MIESIACA', '',
    '[goalVal]', 'Meter=String', 'Group=data', 'X=404', 'Y=128', 'StringAlign=Right', 'FontFace=#FontName#', 'FontSize=13', 'FontColor=245,245,247', 'StringStyle=Bold', 'AntiAlias=1', 'DynamicVariables=1', 'Text=[mEarned] / [mGoal]', '',
    '[barBg]', 'Meter=Shape', 'Group=data', 'Shape=Rectangle 26,154,378,10,5 | Fill Color 0,0,0,120 | StrokeWidth 0', '',
    '[barFill]', 'Meter=Shape', 'Group=data', 'DynamicVariables=1', 'Shape=Rectangle 26,154,(Clamp([mGoalPct],0,100)*3.78+0.01),10,5 | Fill Color 0,245,160,255 | StrokeWidth 0', '',
    '[pct]', 'Meter=String', 'Group=data', 'X=26', 'Y=172', 'FontFace=#FontName#', 'FontSize=11', 'FontColor=0,245,160', 'StringStyle=Bold', 'AntiAlias=1', 'DynamicVariables=1', 'Text=[mGoalPct]%', '',
    '[info]', 'Meter=String', 'Group=data', 'X=404', 'Y=172', 'StringAlign=Right', 'FontFace=#FontName#', 'FontSize=11', 'FontColor=150,150,165', 'AntiAlias=1', 'DynamicVariables=1', 'Text=[mGoalInfo]', '',
    '[hint]', 'Meter=String', 'X=26', 'Y=60', 'W=380', 'H=110', 'Hidden=1', 'ClipString=2', 'FontFace=#FontName#', 'FontSize=12', 'FontColor=150,150,165', 'AntiAlias=1', 'Text=Brak danych z apki.#CRLF##CRLF#W apce: Ustawienia -> Widget na pulpit -> wybierz folder, potem ustaw StatsFile w tym pliku i zrob Refresh.',
  ].join('\r\n'));
  return P.join('\r\n');
}

export function buildTodoSkin() {
  const rowH = 62, gap = 10, top = 54, W = 430;
  const P = [skinHead('MOJE TO-DO')];
  P.push(wpMeasure('mCount', WF.TASKCOUNT));
  P.push(wpMeasure('mMore', WF.MORE, ['IfMatch=^$', 'IfMatchAction=[!HideMeter more][!Redraw]', 'IfNotMatchAction=[!ShowMeter more][!Redraw]']));
  P.push(wpMeasure('mHintCheck', WF.UPDATED, ['IfMatch=^$', 'IfMatchAction=[!ShowMeter hint][!Redraw]', 'IfNotMatchAction=[!HideMeter hint][!Redraw]']));
  P.push([
    '[hdrPill]', 'Meter=Shape', 'Shape=Rectangle 20,14,160,32,16 | Fill Color 245,245,247,255 | StrokeWidth 0', '',
    '[hdrText]', 'Meter=String', 'X=44', 'Y=22', 'FontFace=#FontName#', 'FontSize=12', 'FontColor=10,10,15', 'StringStyle=Bold', 'AntiAlias=1', 'DynamicVariables=1', 'Text=Wszystkie · [mCount]',
  ].join('\r\n'));
  for (let i = 1; i <= SLOTS; i++) {
    const y = top + (i - 1) * (rowH + gap); const g = 'Row' + i;
    P.push(wpMeasure('mT' + i, WF['TASK' + i], ['IfMatch=^$', 'IfMatchAction=[!HideMeterGroup ' + g + '][!Redraw]', 'IfNotMatchAction=[!ShowMeterGroup ' + g + '][!Redraw]']));
    P.push(wpMeasure('mT' + i + 'R', WF['TASK' + i + '_R']));
    P.push(wpMeasure('mT' + i + 'C', WF['TASK' + i + '_C'], ['Substitute="":"154,154,168"']));
    P.push(wpMeasure('mT' + i + 'CAT', WF['TASK' + i + '_CAT']));
    P.push(wpMeasure('mT' + i + 'TYPE', WF['TASK' + i + '_TYPE']));
    P.push([
      '[' + g + 'card]', 'Meter=Shape', 'Group=' + g, 'Shape=Rectangle 0,' + y + ',' + W + ',' + rowH + ',14 | Fill Color 20,20,28,235 | StrokeWidth 1 | Stroke Color 255,255,255,14', '',
      '[' + g + 'chk]', 'Meter=Shape', 'Group=' + g, 'Shape=Ellipse 34,' + (y + rowH / 2) + ',11 | StrokeWidth 2 | Stroke Color 120,120,135,255 | Fill Color 0,0,0,1', '',
      '[' + g + 'title]', 'Meter=String', 'Group=' + g, 'X=58', 'Y=' + (y + 11), 'W=250', 'H=22', 'ClipString=1', 'FontFace=#FontName#', 'FontSize=14', 'FontColor=245,245,247', 'StringStyle=Bold', 'AntiAlias=1', 'DynamicVariables=1', 'Text=[mT' + i + ']', '',
      '[' + g + 'dot]', 'Meter=Shape', 'Group=' + g, 'DynamicVariables=1', 'Shape=Ellipse 62,' + (y + 41) + ',4 | Fill Color [mT' + i + 'C] | StrokeWidth 0', '',
      '[' + g + 'cat]', 'Meter=String', 'Group=' + g, 'X=72', 'Y=' + (y + 33), 'FontFace=#FontName#', 'FontSize=11', 'FontColor=150,150,165', 'AntiAlias=1', 'DynamicVariables=1', 'Text=[mT' + i + 'CAT]', '',
      '[' + g + 'type]', 'Meter=String', 'Group=' + g, 'X=196', 'Y=' + (y + 33), 'FontFace=#FontName#', 'FontSize=10', 'FontColor=157,91,255', 'StringStyle=Bold', 'AntiAlias=1', 'DynamicVariables=1', 'Text=[mT' + i + 'TYPE]', '',
      '[' + g + 'pill]', 'Meter=Shape', 'Group=' + g, 'Shape=Rectangle 342,' + (y + 15) + ',68,32,9 | Fill Color 255,184,0,26 | StrokeWidth 1 | Stroke Color 255,184,0,120', '',
      '[' + g + 'coin]', 'Meter=Shape', 'Group=' + g, 'Shape=Ellipse 362,' + (y + 31) + ',6 | Fill Color 255,184,0,255 | StrokeWidth 0', '',
      '[' + g + 'rew]', 'Meter=String', 'Group=' + g, 'X=400', 'Y=' + (y + 15), 'StringAlign=Right', 'FontFace=#FontName#', 'FontSize=14', 'FontColor=255,184,0', 'StringStyle=Bold', 'AntiAlias=1', 'DynamicVariables=1', 'Text=[mT' + i + 'R]',
    ].join('\r\n'));
  }
  const yMore = top + SLOTS * (rowH + gap);
  P.push(['[more]', 'Meter=String', 'X=58', 'Y=' + yMore, 'FontFace=#FontName#', 'FontSize=11', 'FontColor=150,150,165', 'StringStyle=Italic', 'AntiAlias=1', 'DynamicVariables=1', 'Text=[mMore]'].join('\r\n'));
  P.push(['[hint]', 'Meter=String', 'X=20', 'Y=58', 'W=390', 'H=200', 'Hidden=1', 'ClipString=2', 'FontFace=#FontName#', 'FontSize=12', 'FontColor=150,150,165', 'AntiAlias=1', 'Text=Brak danych z apki.#CRLF##CRLF#1) W apce: Ustawienia -> Widget na pulpit -> wybierz folder.#CRLF#2) Ustaw StatsFile w tym pliku.#CRLF#3) Prawy klik -> Refresh.'].join('\r\n'));
  return P.join('\r\n');
}

export function downloadText(name, text, type = 'text/plain') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export const downloadSkin = (kind) => downloadText(kind === 'goal' ? 'Dashboard-Cel.ini' : 'Dashboard-Todo.ini', kind === 'goal' ? buildGoalSkin() : buildTodoSkin());

// --- file writing ------------------------------------------------------------
async function writeNow() {
  if (!dirHandle || !latest) return false;
  try {
    if ((await dirHandle.queryPermission({ mode: 'readwrite' })) !== 'granted') return false;
    const fh = await dirHandle.getFileHandle(WIDGET_FILE, { create: true });
    const w = await fh.createWritable();
    await w.write(buildWidgetText(latest));
    await w.close();
    return true;
  } catch (e) { console.warn('widget write failed', e); return false; }
}
/** Called after every state change; cheap no-op when the widget is off. */
export function updateWidget(state) {
  latest = state;
  if (!dirHandle) return;
  clearTimeout(writeTimer);
  writeTimer = setTimeout(writeNow, 400);
}
export async function restoreWidget(state) {
  latest = state;
  if (!widgetSupported()) return;
  try { const h = await idbHandle('get'); if (h) { dirHandle = h; emit(); writeNow(); } } catch { /* ignore */ }
}
/** Returns {ok, folder} or {ok:false, reason}. Must run from a click. */
export async function enableWidget(state) {
  latest = state;
  if (!widgetSupported()) return { ok: false, reason: 'unsupported' };
  try {
    const dir = await window.showDirectoryPicker({ mode: 'readwrite', id: 'dashwidget' });
    if ((await dir.requestPermission({ mode: 'readwrite' })) !== 'granted') return { ok: false, reason: 'denied' };
    dirHandle = dir; await idbHandle('set', dir); emit();
    return (await writeNow()) ? { ok: true, folder: dir.name } : { ok: false, reason: 'write' };
  } catch (e) { return { ok: false, reason: e.name === 'AbortError' ? 'abort' : 'error' }; }
}
/** A restored handle may need the user to re-grant access (Chrome asks once per session). */
export async function regrantWidget() {
  if (!dirHandle) return false;
  try { return (await dirHandle.requestPermission({ mode: 'readwrite' })) === 'granted' && (await writeNow()); } catch { return false; }
}
export async function disableWidget() { dirHandle = null; await idbHandle('del'); emit(); }
