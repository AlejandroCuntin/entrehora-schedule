import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Store } from '../main/store.js';
import { normalizeAgenda } from '../main/agenda-data.js';
import { normalizeSettings } from '../ui/settings.js';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'renglon-'));

test('la primera vez crea los datos iniciales', () => {
  const s = new Store(tmp());
  const d = s.load();
  assert.deepEqual(d.subjects, []);
  assert.deepEqual(d.things, []);
  assert.equal(d.notificationSettings.autoStart, false);
  assert.ok(fs.existsSync(s.file));
});

test('guarda y vuelve a leer sin perder nada', () => {
  const dir = tmp();
  const s = new Store(dir);
  const d = s.load();
  d.things.push({ id: 'x', text: 'prueba ñ á' });
  s.save(d);
  const d2 = new Store(dir).load();
  assert.equal(d2.things.at(-1).text, 'prueba ñ á');
});

test('si el archivo se rompe, recupera la copia de seguridad', () => {
  const dir = tmp();
  const s = new Store(dir);
  const saved = s.load();
  saved.things.push({ id: 'real', text: 'Una tarea' });
  s.save(saved);
  fs.renameSync(path.join(s.backupDir, fs.readdirSync(s.backupDir)[0]), path.join(s.backupDir, 'renglon-2020-01-01.json'));
  s.backupBeforeImport();
  fs.writeFileSync(s.file, '{roto');
  const d = new Store(dir).load();
  assert.equal(d.things[0].id, 'real');
});

test('loadRef reutiliza la caché en memoria sin releer si el archivo no cambia', () => {
  const dir = tmp();
  const s = new Store(dir);
  const ref1 = s.loadRef();
  const ref2 = s.loadRef();
  assert.equal(ref1, ref2);
});

test('salta una copia más reciente dañada y conserva las copias originales', (t) => {
  const dir = tmp();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const store = new Store(dir);
  const data = store.load();
  data.things.push({ id: 'prev', text: 'Tarea anterior' });
  fs.writeFileSync(path.join(store.backupDir, 'renglon-2020-01-01.json'), JSON.stringify(data));
  const newest = path.join(store.backupDir, 'renglon-9999-01-01.json');
  fs.writeFileSync(newest, '{dañada');
  for (const file of fs.readdirSync(store.backupDir)) {
    if (!file.includes('2020') && !file.includes('9999')) fs.unlinkSync(path.join(store.backupDir, file));
  }
  fs.writeFileSync(store.file, '[]');
  assert.equal(new Store(dir).load().things[0].id, 'prev');
  assert.equal(fs.readFileSync(newest, 'utf8'), '{dañada');
});

test('rechaza copias incompletas y recupera enlaces huérfanos en copias legibles', () => {
  assert.throws(() => normalizeAgenda({ subjects: [], things: [] }));
  const data = normalizeAgenda({
    settings: { name: 'Ana', welcomeCompleted: false }, subjects: [],
    things: [{ id: 'task', text: 'Huérfana', kind: 'tarea', blockId: 'borrado' },
      { id: 'old', text: 'Horario antiguo', day: '2026-12-03', start: '08:30', minutes: 45 }],
  });
  assert.equal(data.things[0].blockId, null);
  assert.equal(data.things[1].start, 510);
  assert.deepEqual(data.settings, normalizeSettings({ name: 'Ana', dayStart: 480, dayEnd: 1440 }));
});
