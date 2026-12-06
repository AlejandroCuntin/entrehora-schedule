import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeSettings, normalizeNotifications, isQuietTime } from '../ui/settings.js';

test('migra tamaño antiguo y normaliza preferencias inválidas', () => {
  const s = normalizeSettings({ fontScale: 'large', visibleDays: [], theme: 'invalid', dayStart: 900, dayEnd: 600 });
  assert.equal(s.fontPx, 16);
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
