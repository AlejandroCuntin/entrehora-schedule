// Captura cada ventana de Entrehora en PNG a 2x para montar un vídeo.
// Uso: node tools/capturar-ventanas.mjs   (lanza Electron con un perfil de demo aislado)
import { app, BrowserWindow, ipcMain, screen } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'capturas');
const PROFILE = path.join(app.getPath('temp'), 'entrehora-capturas-perfil');
const SHOT = {
  width: 1536,
  height: 864,
  outputWidth: 1920,
  outputHeight: 1080,
};

// El perfil debe limpiarse antes de que Chromium empiece a escribir caché en él.
try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch {}
fs.mkdirSync(PROFILE, { recursive: true });
app.setPath('userData', PROFILE);

// ---------------------------------------------------------------------------
// Datos de demo (aislados del perfil real)
// ---------------------------------------------------------------------------
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (base, n) => {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + n);
  return d;
};
const mondayOf = (base) => addDays(base, -((base.getDay() + 6) % 7));

function demoData() {
  const now = new Date();
  const today = ymd(now);
  const monday = mondayOf(now);
  const subjects = [
    { id: 's_so', name: 'Sistemas Operativos', short: ['SO'], color: '#2F5D50', active: true },
    { id: 's_ig', name: 'Informática Gráfica', short: ['IG'], color: '#8A4B2A', active: true },
    { id: 's_pd', name: 'Programación Declarativa', short: ['PD'], color: '#5B4B8A', active: true },
    { id: 's_ipo', name: 'Interacción Persona-Ordenador', short: ['IPO'], color: '#9C6B1E', active: true },
    { id: 's_seg', name: 'Seguridad Informática', short: ['SEG'], color: '#3B5B8C', active: true },
    { id: 's_tfg', name: 'Proyecto Fin de Grado', short: ['TFG'], color: '#7D3C5B', active: true },
    { id: 's_gym', name: 'Gimnasio', short: ['GYM'], color: '#5C9A5E', active: true },
    { id: 's_bib', name: 'Biblioteca', short: ['BIB'], color: '#9E5A7B', active: true },
    { id: 's_sinf', name: 'Sistemas de Información', short: ['SINF'], color: '#6B6B3A', active: false },
    { id: 's_ia', name: 'Inteligencia Artificial', short: ['IA'], color: '#6A4A3A', active: false },
  ];

  const repeat = (days) => ({ unit: 'weekdays', days });
  const block = (id, text, subject, days, start, minutes) => ({
    id, text, subject, kind: 'tarea', ink: true, day: null, start, minutes,
    repeat: repeat(days), struck: false, createdBy: 'tu', createdAt: now.toISOString(),
  });
  const task = (id, text, blockId, subject, struck = false) => ({
    id, text, kind: 'tarea', ink: false, day: null, start: null, minutes: 0,
    repeat: null, remindAt: null, blockId, subject, struck, doneDates: [],
    createdBy: 'tu', createdAt: now.toISOString(),
  });

  const things = [
    // Lunes
    block('b_so_lun', 'Sistemas Operativos', 's_so', [1], 8 * 60 + 30, 120),
    block('b_ig_lun', 'Informática Gráfica', 's_ig', [1], 11 * 60, 120),
    block('b_gym_lun', 'Gimnasio', 's_gym', [1], 18 * 60, 90),
    // Martes
    block('b_pd_mar', 'Programación Declarativa', 's_pd', [2], 9 * 60, 120),
    block('b_seg_mar', 'Seguridad Informática', 's_seg', [2], 12 * 60, 90),
    block('b_ipo_mar', 'Interacción Persona-Ordenador', 's_ipo', [2], 16 * 60, 120),
    // Miércoles
    block('b_so_mie', 'Sistemas Operativos', 's_so', [3], 8 * 60 + 30, 120),
    block('b_tfg_mie', 'Proyecto Fin de Grado', 's_tfg', [3], 11 * 60, 120),
    // Jueves
    block('b_so_jue', 'Sistemas Operativos', 's_so', [4], 9 * 60, 120),
    block('b_ig_jue', 'Informática Gráfica', 's_ig', [4], 11 * 60 + 30, 120),
    block('b_ipo_jue', 'Interacción Persona-Ordenador', 's_ipo', [4], 16 * 60, 90),
    block('b_gym_jue', 'Gimnasio', 's_gym', [4], 18 * 60, 90),
    // Viernes
    block('b_pd_vie', 'Programación Declarativa', 's_pd', [5], 10 * 60, 120),
    block('b_gym_vie', 'Gimnasio', 's_gym', [5], 17 * 60, 90),

    // Tareas dentro de los bloques
    task('t_so_1', 'Leer el tema 5: planificación de procesos', 'b_so_jue', 's_so'),
    task('t_so_2', 'Resumen de semáforos y monitores', 'b_so_jue', 's_so', true),
    task('t_so_3', 'Preparar preguntas para la tutoría', 'b_so_jue', 's_so'),
    task('t_ig_1', 'Terminar el shader de iluminación', 'b_ig_jue', 's_ig'),
    task('t_ig_2', 'Subir la práctica 2 al campus', 'b_ig_jue', 's_ig'),
    task('t_ipo_1', 'Preparar el test de usabilidad', 'b_ipo_jue', 's_ipo'),
    task('t_ipo_2', 'Revisar los wireframes de la app', 'b_ipo_jue', 's_ipo', true),
    task('t_tfg_1', 'Redactar el estado del arte', 'b_tfg_mie', 's_tfg'),

    // Tareas sueltas
    { id: 't_loose_1', text: 'Pedir cita con el tutor del TFG', kind: 'tarea', ink: false, day: null,
      start: null, minutes: 0, repeat: null, remindAt: null, blockId: null, subject: null,
      struck: false, createdBy: 'tu', createdAt: now.toISOString() },
    { id: 't_loose_2', text: 'Renovar el carné de la biblioteca', kind: 'tarea', ink: false, day: null,
      start: null, minutes: 0, repeat: null, remindAt: null, blockId: null, subject: 's_bib',
      struck: false, createdBy: 'tu', createdAt: now.toISOString() },
    { id: 't_loose_3', text: 'Comprar cuaderno y rotuladores', kind: 'tarea', ink: false, day: null,
      start: null, minutes: 0, repeat: null, remindAt: null, blockId: null, subject: null,
      struck: true, struckAt: now.toISOString(), createdBy: 'tu', createdAt: now.toISOString() },

    // Fechas importantes
    { id: 'd_shaders', text: 'Entrega: shaders', kind: 'entrega', ink: true,
      day: ymd(addDays(now, 1)), start: 13 * 60, minutes: 60, repeat: null, remindAt: null,
      subject: 's_ig', struck: false, createdBy: 'tu', createdAt: now.toISOString() },
    { id: 'd_examen', text: 'Examen de Sistemas Operativos', kind: 'examen', ink: true,
      day: ymd(addDays(monday, 10)), start: 9 * 60, minutes: 120, repeat: null, remindAt: null,
      subject: 's_so', struck: false, createdBy: 'tu', createdAt: now.toISOString() },
    { id: 'd_tfg', text: 'Entrega: memoria del TFG', kind: 'entrega', ink: true,
      day: ymd(addDays(monday, 14)), start: 12 * 60, minutes: 30, repeat: null, remindAt: null,
      subject: 's_tfg', struck: false, createdBy: 'tu', createdAt: now.toISOString() },
    { id: 'd_libro', text: 'Devolver el libro de la biblioteca', kind: 'nota', ink: false,
      day: ymd(addDays(now, 1)), start: null, minutes: 0, repeat: null, remindAt: null,
      subject: 's_bib', struck: false, createdBy: 'tu', createdAt: now.toISOString() },
  ];

  return {
    version: 1,
    settings: {
      name: 'Alejandro',
      dayStart: 8 * 60,
      dayEnd: 19 * 60 + 30,
      theme: 'dark',
      defaultView: 'week',
      palette: 'amber',
      fontPx: 14,
      openingReminder: true,
    },
    notificationSettings: { autoStart: false, appointmentLeadMinutes: 10, morningSummary: true },
    subjects,
    things,
    habits: [],
    habitLog: {},
    goals: {},
    sessions: [],
    titleMemory: {},
    // `today` no forma parte del modelo; se usa dentro del guion de captura.
    _demoToday: today,
  };
}

let data = demoData();

// ---------------------------------------------------------------------------
// IPC mínimo que espera el renderer
// ---------------------------------------------------------------------------
const clone = (value) => structuredClone(value);
function persist() {
  fs.mkdirSync(PROFILE, { recursive: true });
  const { _demoToday, ...clean } = data;
  fs.writeFileSync(path.join(PROFILE, 'renglon.json'), JSON.stringify(clean), 'utf8');
}

ipcMain.handle('data:load', () => clone(data));
ipcMain.handle('data:save', (_event, next) => {
  data = { ...clone(next), _demoToday: data._demoToday };
  persist();
  return true;
});
ipcMain.handle('window:minimize', () => false);
ipcMain.handle('window:close', () => false);
ipcMain.handle('window:toggleFullscreen', () => false);
ipcMain.handle('window:isFullscreen', () => false);
ipcMain.handle('settings:getNotification', () => clone(data.notificationSettings || {}));
ipcMain.handle('settings:updateNotification', (_event, changes) => {
  data.notificationSettings = { ...data.notificationSettings, ...changes };
  persist();
  return clone(data.notificationSettings);
});
ipcMain.handle('data:openFolder', () => true);
ipcMain.handle('data:export', () => ({ canceled: true }));
ipcMain.handle('data:import', () => ({ canceled: true }));
ipcMain.handle('notifications:test', () => false);
ipcMain.on('notifications:ready', () => {});

// ---------------------------------------------------------------------------
// Captura
// ---------------------------------------------------------------------------
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let win = null;
let jsCounter = 0;

async function js(code) {
  jsCounter += 1;
  return win.webContents.executeJavaScript(
    `(async () => { ${code} })()`,
    true,
  );
}

async function waitFor(check, { timeout = 12000, interval = 150 } = {}) {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    try {
      if (await check()) return true;
    } catch {}
    await sleep(interval);
  }
  throw new Error('Se agotó la espera de la interfaz');
}

async function shot(name) {
  await sleep(550);
  // Quita el anillo de foco que deja el clic programático en pestañas y botones.
  // Dentro de un diálogo el foco es intencionado (campo de nombre, búsqueda).
  await js(`
    const active = document.activeElement;
    if (active && active !== document.body && !active.closest('dialog')) active.blur();
  `);
  await sleep(140);

  // La cabecera puede quedar un fotograma por detrás cuando la ventana no está
  // visible: forzamos un repintado y descartamos la primera captura.
  win.webContents.invalidate();
  await sleep(320);
  await win.webContents.capturePage();
  await sleep(200);

  let image = await win.webContents.capturePage();
  const raw = image.getSize();
  if (raw.width !== SHOT.outputWidth || raw.height !== SHOT.outputHeight) {
    image = image.resize({ width: SHOT.outputWidth, height: SHOT.outputHeight, quality: 'best' });
  }
  const png = image.toPNG();
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, name), png);

  const size = image.getSize();
  console.log(`[captura] ${name} | ${size.width}x${size.height} | ${(png.length / 1024 / 1024).toFixed(2)} MB`);
  return { name, width: size.width, height: size.height, bytes: png.length };
}

async function resetScroll(selector) {
  await sleep(320);
  await js(`
    const node = document.querySelector(${JSON.stringify(selector)});
    if (node) node.scrollTop = 0;
    window.scrollTo(0, 0);
  `);
  await sleep(220);
}

function closeDialogs() {
  return js(`
    for (const dialog of document.querySelectorAll('dialog[open]')) {
      dialog.classList.remove('is-closing');
      dialog.close();
    }
  `);
}

async function start() {
  persist();
  fs.mkdirSync(OUT, { recursive: true });

  // La ventana se crea en DIP para que el PNG final mida 1920×1080, mientras
  // el diseño se mantiene a 1536×864 CSS (texto grande y nítido en el vídeo).
  const displayScale = screen.getPrimaryDisplay().scaleFactor || 1;
  const contentWidth = Math.round(SHOT.outputWidth / displayScale);
  const contentHeight = Math.round(SHOT.outputHeight / displayScale);
  const zoom = contentWidth / SHOT.width;

  win = new BrowserWindow({
    width: contentWidth,
    height: contentHeight,
    useContentSize: true,
    show: false,
    backgroundColor: '#0e0e10',
    title: 'Entrehora',
    titleBarStyle: 'hidden',
    titleBarOverlay: { color: '#0e0e10', symbolColor: '#a1a1a8', height: 32 },
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(ROOT, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false,
      backgroundThrottling: false,
      autoplayPolicy: 'no-user-gesture-required',
    },
  });
  win.removeMenu();
  win.webContents.on('console-message', (event) => {
    if (event.level === 'error') console.log('[ui error]', event.message);
  });
  await win.loadFile(path.join(ROOT, 'ui', 'index.html'));

  await waitFor(async () => js(`
    return Boolean(document.querySelector('#page .row') && document.querySelector('[data-tab="schedule"]'));
  `));
  await sleep(700);

  win.webContents.setZoomFactor(zoom);
  await waitFor(async () => Math.abs(await js('return window.innerWidth') - SHOT.width) <= 2);
  console.log('[ventana]', JSON.stringify(await js(`
    return { inner: [window.innerWidth, window.innerHeight], dpr: window.devicePixelRatio };
  `)), 'zoom', win.webContents.getZoomFactor());

  const today = data._demoToday;
  const results = [];

  // 01 · Horario · Semana
  await js(`document.querySelector('[data-range="week"]').click();`);
  await resetScroll('#page');
  results.push(await shot('01-horario-semana.png'));

  // 02 · Horario · Día (hoy)
  await js(`document.querySelector('[data-range="day"]').click();`);
  await resetScroll('#page');
  results.push(await shot('02-horario-dia.png'));

  // 03 · Horario · Mes
  await js(`document.querySelector('[data-range="month"]').click();`);
  await resetScroll('#page');
  results.push(await shot('03-horario-mes.png'));

  // 04 · Tareas · Hoy
  await js(`
    document.querySelector('[data-tab="tasks"]').click();
    document.querySelector('[aria-controls="todayView"]').click();
  `);
  await resetScroll('#tasksView .tasks-view');
  results.push(await shot('04-organizar-hoy.png'));

  // 05 · Organizar · Tareas
  await js(`document.querySelector('[aria-controls="allTasks"]').click();`);
  await resetScroll('#tasksView');
  results.push(await shot('05-organizar-tareas.png'));

  // 06 · Organizar · Categorías
  await js(`document.querySelector('[data-tab="subjects"]').click();`);
  await resetScroll('#subjectsView');
  results.push(await shot('06-organizar-categorias.png'));

  // 07 · Ajustes
  await js(`document.querySelector('[data-tab="settings"]').click();`);
  await resetScroll('#settingsView');
  await sleep(400);
  results.push(await shot('07-ajustes.png'));

  // 08 · Modal nuevo bloque
  await js(`
    document.querySelector('[data-tab="schedule"]').click();
    document.querySelector('[data-range="week"]').click();
  `);
  await resetScroll('#page');
  await js(`document.querySelector('#newBlockBtn').click();`);
  await sleep(700);
  await js(`
    const byText = (nodes, text) => [...nodes].find((n) => n.textContent.trim() === text);

    document.querySelector('.add-seg-btn[data-mode="repeat"]').click();
    const modal = document.querySelector('.add-dialog');

    const wanted = ['Lunes', 'Miércoles', 'Jueves'];
    for (const btn of modal.querySelectorAll('.add-weekday-btn')) {
      const name = btn.getAttribute('aria-label');
      const pressed = btn.getAttribute('aria-pressed') === 'true';
      if (wanted.includes(name) ? !pressed : pressed) btn.click();
    }

    const category = modal.querySelector('#addModalCategory');
    const option = [...category.options]
      .find((node) => node.textContent.includes('Proyecto Fin de Grado'));
    if (option) category.value = option.value;

    const start = document.querySelector('#addModalStart');
    start.value = '960';
    start.dispatchEvent(new Event('change', { bubbles: true }));

    const quick = byText(document.querySelectorAll('.add-chip'), '2 h');
    if (quick) quick.click();
  `);
  await sleep(700);
  results.push(await shot('08-nuevo-bloque.png'));

  await js(`document.querySelector('.add-dialog')?.close();`);
  await sleep(400);

  // 09 · Detalle de un bloque con tareas (el de hoy con más subtareas)
  await js(`
    document.querySelector('[data-tab="schedule"]').click();
    document.querySelector('[data-range="week"]').click();
  `);
  await resetScroll('#page');
  await js(`
    const things = [...document.querySelectorAll('.row.today .thing.ink')];
    const target = things.sort((a, b) =>
      b.querySelectorAll('.thing-subtask-line').length - a.querySelectorAll('.thing-subtask-line').length,
    )[0] || document.querySelector('.row.today .thing');
    target?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
  `);
  await sleep(900);
  results.push(await shot('09-detalle-bloque.png'));

  await closeDialogs();
  await sleep(350);

  // 10 · Resumen al abrir la app
  win.webContents.send('notifications:opening');
  await sleep(1700);
  results.push(await shot('10-resumen-del-dia.png'));

  await closeDialogs();
  await sleep(350);

  // 11 · Buscar en la agenda
  await js(`
    document.querySelector('[data-tab="organize"]').click();
    document.querySelector('#searchBtn').click();
    const input = document.querySelector('#agendaQuery');
    input.value = 'grafica';
    input.dispatchEvent(new Event('input', { bubbles: true }));
  `);
  await sleep(500);
  results.push(await shot('11-buscar.png'));

  await closeDialogs();
  await sleep(350);

  const manifest = {
    app: 'Entrehora',
    capturedAt: new Date().toISOString(),
    viewport: SHOT,
    today,
    files: results,
  };
  fs.writeFileSync(path.join(OUT, '_capturas.json'), JSON.stringify(manifest, null, 2), 'utf8');
  console.log('[ok] capturas listas en', OUT);
  app.exit(0);
}

app.whenReady().then(start).catch((error) => {
  console.error('[error]', error);
  app.exit(1);
});
