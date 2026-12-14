import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeAgenda, stampAgendaChanges } from '../ui/sync-merge.js';

const base = (overrides = {}) => ({
  version: 1,
  settings: {
    name: 'Alejandro',
    theme: 'dark',
    palette: 'amber',
    fullscreenOnStart: true,
    defaultView: 'week',
  },
  things: [],
  subjects: [],
  notes: [],
  ...overrides,
});

test('mergeAgenda conserva cambios simultáneos en PC y móvil sin pisarse', () => {
  const initial = stampAgendaChanges(null, base({
    things: [{ id: 'b1', text: 'Clase SO', day: '2026-12-14', start: 600 }],
    notes: [{ id: 'n1', title: 'Películas', content: '- [ ] Dune' }],
  }), '2026-12-12T10:00:00.000Z');

  // En el PC se mueve el bloque b1
  const pcVersion = stampAgendaChanges(initial, {
    ...structuredClone(initial),
    things: [{ id: 'b1', text: 'Clase SO', day: '2026-12-14', start: 660 }],
  }, '2026-12-12T10:05:00.000Z');

  // En el móvil (offline) se añade una película a la nota y se crea una tarea nueva
  const mobileVersion = stampAgendaChanges(initial, {
    ...structuredClone(initial),
    settings: { ...initial.settings, fullscreenOnStart: false, defaultView: 'day' },
    things: [
      ...structuredClone(initial.things),
      { id: 't2', text: 'Comprar cuaderno', kind: 'tarea' },
    ],
    notes: [{ id: 'n1', title: 'Películas', content: '- [ ] Dune\n- [ ] Interstellar' }],
  }, '2026-12-12T10:06:00.000Z');

  const merged = mergeAgenda(pcVersion, mobileVersion);
  assert.equal(merged.things.find((t) => t.id === 'b1').start, 660);
  assert.equal(merged.things.find((t) => t.id === 't2').text, 'Comprar cuaderno');
  assert.equal(merged.notes[0].content, '- [ ] Dune\n- [ ] Interstellar');
  // Los ajustes de ventana propios del PC no se sobrescriben con los del móvil
  assert.equal(merged.settings.fullscreenOnStart, true);
  assert.equal(merged.settings.defaultView, 'week');
});

test('mergeAgenda propaga borrados mediante tombstones y respeta ediciones más recientes', () => {
  const initial = stampAgendaChanges(null, base({
    notes: [
      { id: 'n1', title: 'Borrar desde móvil', content: 'A' },
      { id: 'n2', title: 'Mantener', content: 'B' },
    ],
  }), '2026-12-12T10:00:00.000Z');

  const mobileDeleted = stampAgendaChanges(initial, {
    ...structuredClone(initial),
    notes: [{ id: 'n2', title: 'Mantener', content: 'B' }],
  }, '2026-12-12T10:10:00.000Z');

  const merged = mergeAgenda(initial, mobileDeleted);
  assert.deepEqual(merged.notes.map((n) => n.id), ['n2']);
  assert.equal(merged.syncMeta.deleted.notes.n1, '2026-12-12T10:10:00.000Z');
});

test('mergeAgenda sincroniza ajustes compartidos más recientes sin tocar preferencias del dispositivo', () => {
  const initial = stampAgendaChanges(null, base({
    settings: {
      name: 'Alejandro',
      theme: 'dark',
      palette: 'amber',
      dayStart: 480,
      dayEnd: 1440,
      fullscreenOnStart: true,
      defaultView: 'week',
    },
  }), '2026-12-12T10:00:00.000Z');

  const remoteUpdated = stampAgendaChanges(initial, {
    ...structuredClone(initial),
    settings: {
      ...initial.settings,
      palette: 'blue',
      dayStart: 540,
      fullscreenOnStart: false,
      defaultView: 'day',
    },
  }, '2026-12-12T10:15:00.000Z');

  const merged = mergeAgenda(initial, remoteUpdated);
  assert.equal(merged.settings.palette, 'blue');
  assert.equal(merged.settings.dayStart, 540);
  // Preferencias propias de este dispositivo se conservan
  assert.equal(merged.settings.fullscreenOnStart, true);
  assert.equal(merged.settings.defaultView, 'week');
});

test('mergeAgenda conserva una nota editada después de un borrado antiguo en otro dispositivo', () => {
  const initial = stampAgendaChanges(null, base({
    notes: [{ id: 'n1', title: 'Ideas', content: 'v1' }],
  }), '2026-12-12T10:00:00.000Z');

  const deletedEarlier = stampAgendaChanges(initial, {
    ...structuredClone(initial),
    notes: [],
  }, '2026-12-12T10:05:00.000Z');

  const editedLater = stampAgendaChanges(initial, {
    ...structuredClone(initial),
    notes: [{ id: 'n1', title: 'Ideas', content: 'v2 importante' }],
  }, '2026-12-12T10:12:00.000Z');

  const merged = mergeAgenda(deletedEarlier, editedLater);
  assert.equal(merged.notes.length, 1);
  assert.equal(merged.notes[0].content, 'v2 importante');
  assert.equal(merged.syncMeta.deleted.notes.n1, undefined);
});
