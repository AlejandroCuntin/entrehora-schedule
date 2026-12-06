import { performance } from 'node:perf_hooks';
import { searchAgenda } from '../ui/agenda-overview.js';
import { groupPendingTasksByBlock } from '../ui/tasks-view.js';

const count = Math.max(100, Number(process.argv[2]) || 20_000);
const subjects = Array.from({ length: 20 }, (_, i) => ({ id: `s${i}`, name: `Categoría ${i}`, short: `C${i}` }));
const things = Array.from({ length: count }, (_, i) => ({
  id: `t${i}`, text: `Tarea de prueba ${i}`, notes: i % 4 === 0 ? `revisión de agenda ${i}` : '',
  kind: i % 8 === 0 ? 'cita' : 'tarea', day: `2026-12-${String(i % 28 + 1).padStart(2, '0')}`,
  blockId: i % 4 === 0 ? `b${i % 500}` : null,
  subject: `s${i % subjects.length}`, struck: i % 5 === 0,
}));
const data = { things, subjects };
const queries = ['agenda', 'tarea', 'categoría', 'revisión', 'no-coincide'];
const searchMs = [];
for (const query of queries) {
  const start = performance.now();
  searchAgenda(data, { query, type: 'all', status: 'all' }, '2026-12-06');
  searchMs.push(performance.now() - start);
}
const taskStart = performance.now();
const groups = groupPendingTasksByBlock(things);
const groupMs = performance.now() - taskStart;
const blocks = Array.from({ length: 500 }, (_, i) => ({ id: `b${i}` }))
  .filter(({ id }) => groups.has(id));
const oldTaskStart = performance.now();
const oldTaskCount = blocks.reduce(
  (sum, block) => sum + things.filter((item) => item.blockId === block.id && !item.struck).length,
  0,
);
for (const block of blocks) things.filter((item) => item.blockId === block.id && !item.struck);
const oldTaskMs = performance.now() - oldTaskStart;
const newTaskCount = blocks.reduce((sum, block) => sum + (groups.get(block.id)?.length || 0), 0);
console.log(JSON.stringify({
  items: count,
  medianSearchMs: [...searchMs].sort((a, b) => a - b)[Math.floor(searchMs.length / 2)],
  searchesMs: searchMs.map((ms) => Number(ms.toFixed(2))),
  groupPendingTasksMs: Number(groupMs.toFixed(2)),
  legacyRepeatedFiltersMs: Number(oldTaskMs.toFixed(2)),
  linkedTasks: newTaskCount,
  taskCountsMatch: oldTaskCount === newTaskCount,
}, null, 2));
