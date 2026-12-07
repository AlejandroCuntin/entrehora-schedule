import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../ui/app.js', import.meta.url), 'utf8');
function declaration(name) {
  const start = source.indexOf(`function ${name}(`);
  return source.slice(start, source.indexOf('\n}', start) + 2);
}

function events() {
  const listeners = new Map();
  return {
    listeners,
    window: {
      addEventListener: (name, callback) => listeners.set(name, callback),
      removeEventListener: (name) => listeners.delete(name),
    },
  };
}

test('la selección de horario se cancela al perder foco y libera todos sus eventos', () => {
  const { listeners, window } = events();
  const opened = [];
  const context = vm.createContext({
    window, interfaceEpoch: 0, dragging: false,
    data: { settings: { dayStart: 0, dayEnd: 1440, snapMinutes: 15, defaultMinutes: 45 } },
    span: () => 1440,
    addModal: { open: (value) => opened.push(value) },
    track: { getBoundingClientRect: () => ({ top: 0, height: 1440 }) },
  });
  vm.runInContext(`${declaration('startSlotSelection')}
    startSlotSelection({ pointerId: 1, clientY: 120, preventDefault() {} }, '2026-12-07', track);`, context);
  assert.equal(context.dragging, true);
  listeners.get('blur')();
  assert.equal(context.dragging, false);
  assert.equal(listeners.size, 0);
  assert.deepEqual(opened, []);
});

test('el arrastre agrupa movimientos por fotograma y guarda la posición final del puntero', () => {
  const { listeners, window } = events();
  const frames = new Map();
  const moves = [];
  let hits = 0;
  let nextFrame = 0;
  const node = () => ({
    style: {}, classList: { add() {}, remove() {} },
    setAttribute() {}, removeAttribute() {}, remove() {},
    querySelectorAll: () => [],
  });
  const ghost = { ...node(), querySelector: () => ({ textContent: '' }) };
  const track = {
    clientHeight: 1440,
    getBoundingClientRect: () => ({ top: 0, height: 1440 }),
    append(child) { child.parentNode = this; },
  };
  const row = { ...node(), dataset: { day: '2026-12-08' }, querySelector: () => track };
  const hit = { closest: (selector) => selector === '.row' ? row : track };
  const page = {
    getBoundingClientRect: () => ({ left: 0, right: 2000, top: 0, bottom: 2000 }),
    scrollLeft: 0, scrollTop: 0, scrollBy() {},
  };
  const task = { id: 'block', start: 60, minutes: 60 };
  const context = vm.createContext({
    window, interfaceEpoch: 0, dragging: false,
    document: {
      body: { append() {} },
      elementFromPoint: () => { hits++; return hit; },
    },
    data: { settings: { dayStart: 0, dayEnd: 1440, snapMinutes: 15 } },
    thing: () => task, $: () => page, el: node, span: () => 1440,
    timePosition: (minute) => minute / 1440 * 100, timeLabel: String,
    D: { endTimeLabel: String }, todayStr: () => '2026-12-07',
    requestAnimationFrame: (callback) => { frames.set(++nextFrame, callback); return nextFrame; },
    cancelAnimationFrame: (id) => frames.delete(id),
    moveTo: (...args) => moves.push(args),
    src: {
      ...node(), dataset: { id: 'block', day: '2026-12-07' },
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 60 }),
      hasAttribute: () => false, cloneNode: () => ghost,
    },
  });
  vm.runInContext(`${declaration('startDrag')}
    startDrag({ pointerId: 1, clientX: 0, clientY: 0 }, src);`, context);
  for (const y of [90, 120, 150]) listeners.get('pointermove')({ pointerId: 1, clientX: 100, clientY: y });
  assert.equal(hits, 0);
  const [id, frame] = frames.entries().next().value;
  frames.delete(id);
  frame();
  assert.equal(hits, 1);
  listeners.get('pointerup')({ pointerId: 1, type: 'pointerup', clientX: 100, clientY: 210 });
  assert.equal(hits, 2);
  assert.deepEqual(moves, [[task, '2026-12-08', 210, '2026-12-07']]);
  assert.equal(listeners.size, 0);
  assert.equal(frames.size, 0);
  assert.equal(context.dragging, false);
});
