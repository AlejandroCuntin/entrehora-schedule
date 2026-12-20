import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { normalizeSettings, normalizeNotifications } from '../ui/settings.js';
import { createCalendarIndex } from '../ui/calendar-index.js';

const source = fs.readFileSync(new URL('../ui/app.js', import.meta.url), 'utf8');
const initStart = source.indexOf('async function init()');
const load = source.slice(initStart, source.indexOf('  window.renglon.onPrepareClose', initStart)) + '\nreturn data;\n}';
const restoreStart = source.indexOf('async function acceptRestoredData(');
const restore = source.slice(restoreStart, source.indexOf('\n}', restoreStart) + 2);

function harness(loadData) {
  const context = vm.createContext({
    structuredClone,
    normalizeSettings, normalizeNotifications,
    createSyncClient: () => ({ isConnected: () => false, syncNow: async () => ({ ok: true }), schedulePush() {} }),
    renderSyncStatus() {},
    window: { renglon: { load: loadData } },
    renderTheme() {}, updateCloseLabel() {}, render() {}, syncSettingsPage: async () => {},
  });
  vm.runInContext(`let data, calendarIndex, lastUndo, lastStampedSnapshot, syncClient;\n${load}\n${restore}`, context);
  return context;
}

for (const settings of [undefined, { dayStart: 480, dayEnd: 1440, fontScale: 'large' }]) {
  test(`carga y restauración migran ajustes ${settings ? 'antiguos' : 'ausentes'} antes del calendario`, async () => {
    const item = { id: 't1', kind: 'tarea', day: '2026-12-06', start: 600, minutes: 60 };
    const agenda = () => ({ settings, subjects: [], things: [item] });
    const context = harness(async () => agenda());
    const loaded = await vm.runInContext('init()', context);
    assert.deepEqual(loaded.settings.visibleDays, [1, 2, 3, 4, 5, 6, 0]);
    assert.equal(loaded.settings.snapMinutes, 15);
    assert.equal(loaded.notificationSettings.quietEnabled, false);
    assert.equal(createCalendarIndex(loaded).entries('2026-12-06')[0].thing, item);
    context.restored = agenda();
    await vm.runInContext('acceptRestoredData(restored)', context);
    assert.deepEqual(context.restored.settings.visibleDays, loaded.settings.visibleDays);
    assert.equal(context.restored.things[0], item);
  });
}

test('un fallo del bridge de carga se propaga sin abrir una agenda vacía', async () => {
  const context = harness(async () => { throw new Error('bridge no disponible'); });
  await assert.rejects(vm.runInContext('init()', context), /bridge no disponible/);
});
