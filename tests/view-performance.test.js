import test from 'node:test';
import assert from 'node:assert/strict';
import { searchAgenda, overviewForToday } from '../ui/agenda-overview.js';
import { renderTasksView } from '../ui/tasks-view.js';

test('la búsqueda mantiene el orden por prefijo y refleja ediciones y archivos entre consultas', () => {
  const data = {
    subjects: [{ id: 's', name: 'Física', short: ['FI', 'Laboratorio'] }],
    things: [
      { id: 'b', text: 'Clase', kind: 'cita', subject: 's', day: '2026-12-01', repeat: { unit: 'day', every: 1 } },
      { id: 'a', text: 'Apuntes de física', kind: 'tarea', blockId: 'b' },
      { id: 'f', text: 'Física aplicada', kind: 'tarea' },
    ],
  };
  const search = (query, type = 'all', status = 'all', day = '2026-12-03') =>
    searchAgenda(data, { query, type, status }, day);
  assert.deepEqual(search('fisica').map((entry) => entry.id), ['s', 'f', 'a', 'b']);
  assert.deepEqual(search('laboratorio', 'task').map((entry) => entry.id), ['a']);
  assert.equal(search('clase', 'block')[0].day, '2026-12-03');
  assert.equal(search('clase', 'block', 'all', '2026-12-04')[0].day, '2026-12-04');
  data.subjects[0].active = false;
  assert.deepEqual(search('fisica', 'task', 'archived').map((entry) => entry.id), ['a']);
  data.things[1].notes = 'Revisión urgente';
  assert.deepEqual(search('revision urgente').map((entry) => entry.id), ['a']);
  data.subjects[0].name = 'Química';
  assert.deepEqual(search('quimica', 'block').map((entry) => entry.id), ['b']);
});

test('Hoy actualiza la fecha compartida por subtareas al cambiar una serie y el día', () => {
  const parent = { id: 'p', text: 'Clase', kind: 'cita', day: '2026-12-01', repeat: { unit: 'day', every: 1 } };
  const data = { subjects: [], things: [parent, ...['a', 'b'].map((id) => ({
    id, text: id, kind: 'tarea', blockId: 'p',
  }))] };
  const today = overviewForToday(data, new Date(2026, 11, 3, 10));
  assert.deepEqual(today.tasks.map((task) => task.day), ['2026-12-03', '2026-12-03']);
  parent.exceptDates = ['2026-12-03'];
  assert.equal(overviewForToday(data, new Date(2026, 11, 3, 10)).tasks.length, 0);
  assert.deepEqual(overviewForToday(data, new Date(2026, 11, 4, 10)).tasks.map((task) => task.day),
    ['2026-12-04', '2026-12-04']);
});

class Element {
  constructor(tag) {
    this.tag = tag;
    this.children = [];
    this.dataset = {};
    this.style = { setProperty() {} };
    this.events = {};
  }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  setAttribute() {}
  addEventListener(name, callback) { this.events[name] = callback; }
  get firstElementChild() { return this.children[0]; }
  querySelector(selector) {
    const matches = (node) => selector.startsWith('.')
      ? node.className?.split(' ').includes(selector.slice(1)) : node.tag === selector;
    for (const child of this.children) {
      if (matches(child)) return child;
      const nested = child.querySelector(selector);
      if (nested) return nested;
    }
    return null;
  }
}

test('las completadas se construyen al abrir, mantienen acciones y apertura tras renderizar', (t) => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', {
    configurable: true, value: { createElement: (tag) => new Element(tag) },
  });
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'document', previous);
    else delete globalThis.document;
  });
  const container = new Element('main');
  const done = { id: 'done', text: 'Terminada', kind: 'tarea', struck: true };
  let toggled;
  const ctx = {
    data: { subjects: [], things: [done] },
    today: '2026-12-03',
    onToggleDone: (task) => { toggled = task; },
  };
  renderTasksView(container, ctx);
  let details = container.querySelector('.tasks-completed');
  assert.equal(details.querySelector('.tasks-list').children.length, 0);
  details.open = true;
  details.events.toggle();
  assert.equal(details.querySelector('.tasks-list').children.length, 1);
  details.querySelector('.task-subcheck').onclick();
  assert.equal(toggled, done);
  details.open = false;
  details.events.toggle();
  details.open = true;
  details.events.toggle();
  assert.equal(details.querySelector('.tasks-list').children.length, 1);
  container.firstElementChild.scrollTop = 137;
  renderTasksView(container, ctx);
  details = container.querySelector('.tasks-completed');
  assert.equal(details.open, true);
  assert.equal(details.querySelector('.tasks-list').children.length, 1);
  assert.equal(container.firstElementChild.scrollTop, 137);
});
