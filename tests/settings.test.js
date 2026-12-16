import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeSettings, normalizeNotifications, isQuietTime } from '../ui/settings.js';

test('migra tamaño antiguo y normaliza preferencias inválidas', () => {
  const s = normalizeSettings({ fontScale: 'large', visibleDays: [], theme: 'invalid', dayStart: 900, dayEnd: 600 });
  assert.equal(s.fontPx, 17);
  assert.equal(s.theme, 'dark');
  assert.equal(s.dayEnd, 1440);
  assert.equal(s.visibleDays.length, 7);
  assert.deepEqual(normalizeSettings({ visibleDays: [5, 1, 5, 99] }).visibleDays, [1, 5]);
});

test('silencio nocturno respeta ambos límites y desactiva un intervalo vacío', () => {
  const settings = { quietEnabled: true, quietStart: 1320, quietEnd: 480 };
  for (const [hour, expected] of [[21, false], [22, true], [0, true], [7, true], [8, false]]) {
    assert.equal(isQuietTime(settings, new Date(2026, 11, 6, hour)), expected);
  }
  assert.equal(normalizeNotifications({ ...settings, quietEnd: 1320 }).quietEnabled, false);
  assert.equal(normalizeNotifications({ autoStart: 'yes' }).autoStart, false);
});


test('normalizeSettings conserva y normaliza los interruptores de atajos de teclado', () => {
  const defaults = normalizeSettings({});
  assert.equal(defaults.shortcuts.undo, true);
  assert.equal(defaults.shortcuts.search, true);
  assert.equal(defaults.shortcuts.noteMarkdown, true);

  const custom = normalizeSettings({
    shortcuts: { search: false, fullscreen: false, undo: 'invalid' },
  });
  assert.equal(custom.shortcuts.search, false);
  assert.equal(custom.shortcuts.fullscreen, false);
  assert.equal(custom.shortcuts.undo, true);
  assert.equal(custom.shortcuts.newBlock, true);
});

test('normalizeSettings conserva y valida mobileCreateMode', () => {
  assert.equal(normalizeSettings({}).mobileCreateMode, 'both');
  assert.equal(normalizeSettings({ mobileCreateMode: 'button' }).mobileCreateMode, 'button');
  assert.equal(normalizeSettings({ mobileCreateMode: 'touch' }).mobileCreateMode, 'touch');
  assert.equal(normalizeSettings({ mobileCreateMode: 'invalid' }).mobileCreateMode, 'both');
});

test('normalizeSettings valida upcomingDays entre 1 y 365 con 20 por defecto', () => {
  assert.equal(normalizeSettings({}).upcomingDays, 20);
  assert.equal(normalizeSettings({ upcomingDays: 45 }).upcomingDays, 45);
  assert.equal(normalizeSettings({ upcomingDays: 365 }).upcomingDays, 365);
  assert.equal(normalizeSettings({ upcomingDays: 0 }).upcomingDays, 20);
  assert.equal(normalizeSettings({ upcomingDays: 500 }).upcomingDays, 20);
  assert.equal(normalizeSettings({ upcomingDays: 'invalid' }).upcomingDays, 20);
});
