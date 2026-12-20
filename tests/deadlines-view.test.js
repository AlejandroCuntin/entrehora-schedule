import test from 'node:test';
import assert from 'node:assert/strict';
import { collectDeadlines } from '../ui/deadlines-view.js';

test('collectDeadlines ordena exámenes por fecha y excluye categorías archivadas o vencidas', () => {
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
      { id: 'normal', text: 'Clase normal', kind: 'tarea', day: '2026-12-09', start: 600, minutes: 60, struck: false },
      { id: 'doneEx', text: 'Parcial 1', kind: 'examen', day: '2026-11-20', struck: true, struckAt: '2026-11-20T12:00:00Z' },
    ],
  };

  const { exams, completed } = collectDeadlines(data, '2026-12-08');
  assert.deepEqual(exams.map((e) => e.item.id), ['exBefore', 'ex1', 'ex2', 'exInbox']);
  assert.equal(exams[0].diffDays, 1);
  assert.equal(exams[3].date, null);
  assert.deepEqual(completed.map((e) => e.item.id), ['doneEx']);
});

test('collectDeadlines divide en bloques y tareas de exámenes y resuelve el salto al bloque en el horario', () => {
  const data = {
    subjects: [],
    things: [
      { id: 'blkParent', text: 'Clase SO', kind: 'tarea', day: '2026-12-11', start: 600, minutes: 60, struck: false },
      { id: 'blkEx', text: 'Parcial Redes', kind: 'examen', day: '2026-12-14', start: 540, minutes: 90, struck: false },
      { id: 'tskExInBlk', text: 'Repasar tema 4', kind: 'examen', blockId: 'blkParent', struck: false },
      { id: 'tskExInbox', text: 'Imprimir apuntes', kind: 'examen', struck: false },
    ],
  };

  const res = collectDeadlines(data, '2026-12-10');
  assert.deepEqual(res.examBlocks.map((e) => e.item.id), ['blkEx']);
  assert.deepEqual(res.examTasks.map((e) => e.item.id), ['tskExInBlk', 'tskExInbox']);

  assert.equal(res.examBlocks[0].jumpDay, '2026-12-14');
  assert.equal(res.examBlocks[0].jumpBlockId, 'blkEx');

  assert.equal(res.examTasks[0].jumpDay, '2026-12-11');
  assert.equal(res.examTasks[0].jumpBlockId, 'blkParent');

  assert.equal(res.examTasks[1].jumpDay, null);
  assert.equal(res.examTasks[1].jumpBlockId, null);
});

test('collectDeadlines recoge tareas pendientes con fecha límite (dueDate) ordenadas por fecha', () => {
  const data = {
    subjects: [{ id: 'arch', name: 'Oculta', active: false }],
    things: [
      { id: 'd2', text: 'Beca Orpesa', kind: 'tarea', dueDate: '2026-12-28', struck: false },
      { id: 'd1', text: 'Erasmus', kind: 'tarea', dueDate: '2026-12-21', struck: false },
      { id: 'dDone', text: 'Hecha', kind: 'tarea', dueDate: '2026-12-19', struck: true },
      { id: 'dNoDue', text: 'Sin fecha', kind: 'tarea', struck: false },
      { id: 'dArch', text: 'Archivada', kind: 'tarea', subject: 'arch', dueDate: '2026-12-22', struck: false },
    ],
  };

  const { dueTasks } = collectDeadlines(data, '2026-12-20');
  assert.deepEqual(dueTasks.map((e) => e.item.id), ['d1', 'd2']);
  assert.equal(dueTasks[0].diffDays, 1);
  assert.equal(dueTasks[0].isDueTask, true);
  assert.equal(dueTasks[1].diffDays, 8);
});
