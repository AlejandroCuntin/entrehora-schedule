import test from 'node:test';
import assert from 'node:assert/strict';
import { isInboxItem, overviewForToday, searchAgenda } from '../ui/agenda-overview.js';
import { recordChanges, undoRecordChanges } from '../ui/undo.js';

const today = '2026-12-03';

test('la búsqueda encuentra texto sin tildes y distingue tareas, bloques y actividades archivadas', () => {
  const data = {
    subjects: [{ id: 'ig', name: 'Informática Gráfica', short: ['IG'] }, { id: 'old', name: 'Curso anterior', active: false }],
    things: [
      { id: 'lab', kind: 'tarea', text: 'Laboratorio', subject: 'ig', day: today },
      { id: 'report', kind: 'tarea', text: 'Preparar trabajo', blockId: 'lab', notes: 'Revisión de la rúbrica' },
      { id: 'archived', kind: 'tarea', text: 'Preparar apuntes', subject: 'old' },
    ],
  };
  const search = (query, type = 'all', status = 'all') => searchAgenda(data, { query, type, status }, today).map(({ id }) => id);
  assert.deepEqual(search('revision informatica', 'task'), ['report']);
  assert.deepEqual(search('IG', 'subject'), ['ig']);
  assert.deepEqual(search('preparar', 'task', 'archived'), ['archived']);
  assert.deepEqual(search('laboratorio', 'block'), ['lab']);
});

test('Hoy descarta bloques transcurridos y conserva subtareas de bloques ya completados', () => {
  const data = {
    subjects: [{ id: 'old', name: 'Anterior', active: false }],
    things: [
      { id: 'night', text: 'Turno', kind: 'cita', day: '2026-12-02', start: 1380, minutes: 720 },
      { id: 'past', text: 'Ya pasó', kind: 'cita', day: today, start: 480, minutes: 30 },
      { id: 'upcoming', text: 'En breve', kind: 'cita', day: today, start: 660, minutes: 30 },
      { id: 'done', text: 'Terminada', kind: 'cita', day: today, struck: true },
      { id: 'child', text: 'Aún pendiente', kind: 'tarea', blockId: 'done' },
      { id: 'future', text: 'Mañana', kind: 'cita', day: '2026-12-04', start: 900 },
      { id: 'future-child', text: 'Subtarea para mañana', kind: 'tarea', blockId: 'future' },
      { id: 'future-task', text: 'Tarea para mañana', kind: 'tarea', day: '2026-12-04' },
      { id: 'archived', text: 'Archivada', kind: 'tarea', subject: 'old' },
      { id: 'exam', text: 'Examen del lunes', kind: 'examen', day: today, repeat: { unit: 'weekdays', days: [1] } },
      { id: 'far', text: 'Posterior', kind: 'entrega', day: '2026-12-11' },
    ],
  };
  const result = overviewForToday(data, new Date(2026, 11, 3, 10));
  assert.deepEqual(result.blocks.map(({ id, ongoing }) => [id, ongoing]), [['night', true], ['upcoming', false]]);
  assert.deepEqual(result.tasks.map(({ id }) => id), ['child']);
  assert.deepEqual(result.deadlines.map(({ id, day }) => [id, day]), [['exam', '2026-12-07']]);
});

test('la búsqueda encuentra como tareas las notas fechadas y las entregas sin fecha de la bandeja', () => {
  const data = {
    subjects: [],
    things: [
      { id: 'note', kind: 'nota', text: 'Consultar horarios', day: today },
      { id: 'deadline', kind: 'entrega', text: 'Enviar el informe' },
      { id: 'block', kind: 'entrega', text: 'Recoger documentación', day: today },
    ],
  };
  const inboxIds = data.things.filter(isInboxItem).map(({ id }) => id);
  const results = searchAgenda(data, { query: '', type: 'task', status: 'active' }, today);
  assert.deepEqual(inboxIds, ['note', 'deadline']);
  assert.deepEqual(results.map(({ id }) => id), inboxIds);
});

test('deshacer un borrado recupera sus enlaces y conserva las altas posteriores', () => {
  const before = [{ id: 'block' }, { id: 'task', blockId: 'block' }];
  const after = [{ id: 'task', blockId: null }];
  const changes = recordChanges(before, after);
  assert.deepEqual(undoRecordChanges([...after, { id: 'new' }], changes), [...before, { id: 'new' }]);
  assert.equal(undoRecordChanges([{ id: 'task', blockId: 'another' }], changes), null);
});

test('deshacer un movimiento de serie elimina solo la copia creada y recupera su fecha original', () => {
  const before = [{ id: 'series', day: today }];
  const after = [{ ...before[0], exceptDates: [today] }, { id: 'moved', day: '2026-12-04' }];
  assert.deepEqual(undoRecordChanges(after, recordChanges(before, after)), before);
});
