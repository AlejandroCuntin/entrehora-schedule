import test from 'node:test';
import assert from 'node:assert/strict';
import { collectDeadlines } from '../ui/deadlines-view.js';

test('collectDeadlines separa exámenes y prioritarios ordenados por fecha y excluye categorías archivadas o vencidas', () => {
  const data = {
    subjects: [
      { id: 'so', name: 'Sistemas Operativos', color: '#4E8F74', active: true },
      { id: 'old', name: 'Archivada', color: '#888888', active: false },
      { id: 'cuatri1', name: 'Cuatrimestre 1', color: '#4C86B8', active: true, activeUntil: '2026-12-10' },
    ],
    things: [
      { id: 'ex2', text: 'Examen final SO', kind: 'examen', subject: 'so', day: '2026-12-20', start: 540, minutes: 120, struck: false },
      { id: 'ex1', text: 'Parcial SO', kind: 'examen', subject: 'so', day: '2026-12-12', start: 600, minutes: 90, struck: false },
      { id: 'exInbox', text: 'Preparar examen oral', kind: 'examen', struck: false },
      { id: 'exArch', text: 'Examen oculto', kind: 'examen', subject: 'old', day: '2026-12-15', struck: false },
      { id: 'exExpired', text: 'Examen tras activeUntil', kind: 'examen', subject: 'cuatri1', day: '2026-12-15', struck: false },
      { id: 'exBefore', text: 'Examen antes de activeUntil', kind: 'examen', subject: 'cuatri1', day: '2026-12-09', struck: false },
      { id: 'pr2', text: 'Entrega práctica 3', kind: 'entrega', day: '2026-12-18', start: 900, minutes: 60, struck: false },
      { id: 'pr1', text: 'Entrega urgente', kind: 'entrega', day: '2026-12-08', start: 1080, minutes: 30, struck: false },
      { id: 'prInbox', text: 'Llamar secretaría', kind: 'entrega', struck: false },
      { id: 'normal', text: 'Clase normal', kind: 'tarea', day: '2026-12-09', start: 600, minutes: 60, struck: false },
      { id: 'doneEx', text: 'Parcial 1', kind: 'examen', day: '2026-11-20', struck: true, struckAt: '2026-11-20T12:00:00Z' },
    ],
  };

  const { exams, priorities, completed } = collectDeadlines(data, '2026-12-08');
  assert.deepEqual(exams.map((e) => e.item.id), ['exBefore', 'ex1', 'ex2', 'exInbox']);
  assert.equal(exams[0].diffDays, 1);
  assert.equal(exams[3].date, null);
  assert.deepEqual(priorities.map((e) => e.item.id), ['pr1', 'pr2', 'prInbox']);
  assert.equal(priorities[0].diffDays, 0);
  assert.deepEqual(completed.map((e) => e.item.id), ['doneEx']);
});
