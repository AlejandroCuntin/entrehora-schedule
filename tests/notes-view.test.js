import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeAgenda } from '../main/agenda-data.js';
import { searchAgenda } from '../ui/agenda-overview.js';
import {
  createNoteRecord,
  formatNotePlainText,
  getNoteType,
  moveNoteLine,
  normalizeNoteColor,
  NOTE_COLORS,
  NOTE_TYPES,
  parseNoteLines,
  pruneUnusedAttachments,
  serializeNoteLines,
} from '../ui/notes-view.js';
import { mergeAgenda } from '../ui/sync-merge.js';

const baseData = () => ({
  version: 1,
  settings: { dayStart: 480, dayEnd: 1440 },
  things: [],
  subjects: [],
});

test('normalizeAgenda conserva notes y mantiene compatibilidad con copias antiguas sin notes', () => {
  const legacy = normalizeAgenda(baseData());
  assert.deepEqual(legacy.notes, []);

  const withNotes = normalizeAgenda({
    ...baseData(),
    notes: [
      { id: 'n1', title: 'Películas', content: 'Interstellar\nDune', color: '#A58AD4', icon: 'doc' },
      { id: 'n2', title: 'Gym', content: 'Pierna', color: 'invalid', icon: 'list' },
    ],
  });
  assert.equal(withNotes.notes.length, 2);
  assert.equal(withNotes.notes[0].color, '#a58ad4');
  assert.equal(withNotes.notes[0].icon, 'doc');
  assert.equal(withNotes.notes[1].color, null);
  assert.equal(withNotes.notes[1].icon, 'list');
});

test('normalizeAgenda rechaza notas con estructura inválida o IDs duplicados', () => {
  assert.throws(() => normalizeAgenda({
    ...baseData(),
    notes: [{ id: 'dup', title: 'A' }, { id: 'dup', title: 'B' }],
  }));
  assert.throws(() => normalizeAgenda({
    ...baseData(),
    notes: 'no-es-array',
  }));
});

test('createNoteRecord y normalizeNoteColor crean registros limpios', () => {
  assert.equal(normalizeNoteColor('  #EBD08A '), '#ebd08a');
  assert.equal(normalizeNoteColor('rojo'), null);
  const note = createNoteRecord({
    id: 'n-goals',
    title: '  Objetivos 2027  ',
    color: NOTE_COLORS[0],
    icon: 'list',
    now: '2026-12-09T16:00:00.000Z',
  });
  assert.deepEqual(note, {
    id: 'n-goals',
    title: 'Objetivos 2027',
    content: '',
    color: NOTE_COLORS[0],
    icon: 'list',
    createdAt: '2026-12-09T16:00:00.000Z',
    updatedAt: '2026-12-09T16:00:00.000Z',
  });
});

test('searchAgenda encuentra notas por título y por contenido y respeta el filtro de tipo', () => {
  const data = normalizeAgenda({
    ...baseData(),
    notes: [
      { id: 'n1', title: 'Comida y recetas', content: 'Pasta al pesto\nEnsalada', color: '#b5997a', icon: 'doc' },
      { id: 'n2', title: 'Gym', content: 'Press banca 4x8', color: '#7aa8c9', icon: 'list' },
    ],
  });
  const byContent = searchAgenda(data, { query: 'pesto', type: 'all', status: 'all' }, '2026-12-09');
  assert.equal(byContent.length, 1);
  assert.equal(byContent[0].type, 'note');
  assert.equal(byContent[0].id, 'n1');
  assert.equal(byContent[0].notes, 'Pasta al pesto');

  const onlyNotes = searchAgenda(data, { query: '', type: 'note', status: 'all' }, '2026-12-09');
  assert.deepEqual(onlyNotes.map((r) => r.id), ['n1', 'n2']);
});

test('parseNoteLines y serializeNoteLines conservan secciones, viñetas, casillas, separadores y texto normal', () => {
  const raw = '## Pendientes\n- [x] TAXI DRIVER\n- [ ] FAHRENHEIT 451\n---\n- Recomendación de clase\nPendiente de ver este finde';
  const parsed = parseNoteLines(raw);
  assert.deepEqual(parsed, [
    { type: 'heading', checked: false, text: 'Pendientes' },
    { type: 'todo', checked: true, text: 'TAXI DRIVER' },
    { type: 'todo', checked: false, text: 'FAHRENHEIT 451' },
    { type: 'divider', checked: false, text: '' },
    { type: 'bullet', checked: false, text: 'Recomendación de clase' },
    { type: 'text', checked: false, text: 'Pendiente de ver este finde' },
  ]);
  assert.equal(serializeNoteLines(parsed), raw);
});

test('NOTE_TYPES y normalizeAgenda preservan los tipos semánticos de notas', () => {
  assert.ok(NOTE_TYPES.length >= 10);
  assert.equal(getNoteType('movies').label, 'Películas');
  assert.equal(getNoteType('gym').label, 'Deporte');
  assert.equal(getNoteType('desconocido').id, 'doc');

  const normalized = normalizeAgenda({
    ...baseData(),
    notes: [
      { id: 'm1', title: 'Películas', content: '', color: '#a58ad4', icon: 'movies' },
      { id: 'g1', title: 'Gym', content: '', color: '#7aa8c9', icon: 'gym' },
    ],
  });
  assert.equal(normalized.notes[0].icon, 'movies');
  assert.equal(normalized.notes[1].icon, 'gym');
});

test('parseNoteLines y serializeNoteLines conservan tablas Markdown junto con texto y casillas', () => {
  const raw = [
    '## Rutina',
    '| Ejercicio | Series | Peso |',
    '| --- | --- | --- |',
    '| Press banca | 4x8 | 70 kg |',
    '| Dominadas | 4x10 | Libre |',
    '- [ ] Estirar al terminar',
  ].join('\n');
  const parsed = parseNoteLines(raw);
  assert.deepEqual(parsed, [
    { type: 'heading', checked: false, text: 'Rutina' },
    {
      type: 'table',
      rows: [
        ['Ejercicio', 'Series', 'Peso'],
        ['Press banca', '4x8', '70 kg'],
        ['Dominadas', '4x10', 'Libre'],
      ],
    },
    { type: 'todo', checked: false, text: 'Estirar al terminar' },
  ]);
  assert.equal(serializeNoteLines(parsed), raw);
});

test('parseNoteLines, serializeNoteLines, moveNoteLine y formatNotePlainText gestionan imágenes movibles', () => {
  const raw = [
    '## Apuntes',
    '![Esquema de red](kora-img://img_abc123)',
    '- [ ] Repasar tema 3',
    '![](kora-img://img_def456)',
  ].join('\n');
  const parsed = parseNoteLines(raw);
  assert.deepEqual(parsed, [
    { type: 'heading', checked: false, text: 'Apuntes' },
    { type: 'image', id: 'img_abc123', caption: 'Esquema de red' },
    { type: 'todo', checked: false, text: 'Repasar tema 3' },
    { type: 'image', id: 'img_def456', caption: '' },
  ]);
  assert.equal(serializeNoteLines(parsed), raw);

  // Mover imagen desde el índice 1 al final (índice 3)
  moveNoteLine(parsed, 1, 3);
  assert.deepEqual(parsed.map((l) => l.type === 'image' ? l.id : l.type), ['heading', 'todo', 'img_def456', 'img_abc123']);

  // Copiar texto plano omite tokens internos y conserva pies de foto legibles
  const plain = formatNotePlainText('Redes', parsed);
  assert.equal(plain.includes('kora-img://'), false);
  assert.match(plain, /\[Imagen: Esquema de red\]/);

  // Limpiar adjuntos huérfanos conserva solo los referenciados y su posición libre 2D (x, y)
  const sampleData = 'data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=';
  const pruned = pruneUnusedAttachments(parsed, {
    img_abc123: { dataUrl: sampleData, x: 64.5, y: 128 },
    img_def456: { dataUrl: sampleData, align: 'right' },
    img_orphan: { dataUrl: sampleData, x: 20, y: 40 },
  });
  assert.deepEqual(Object.keys(pruned).sort(), ['img_abc123', 'img_def456']);
  assert.equal(pruned.img_abc123.x, 64.5);
  assert.equal(pruned.img_abc123.y, 128);
  assert.equal(pruned.img_def456.x, 100);
  assert.equal(pruned.img_def456.y, 0);
  assert.equal(pruneUnusedAttachments([{ type: 'text', checked: false, text: 'hola' }], pruned), undefined);
});

test('normalizeAgenda, searchAgenda y mergeAgenda validan, buscan y sincronizan imágenes de notas', () => {
  const validImg = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a8b0AAAAASUVORK5CYII=';
  const normalized = normalizeAgenda({
    ...baseData(),
    notes: [
      {
        id: 'n-img',
        title: 'Pizarra',
        content: '![Diagrama ER](kora-img://img_1)\nResumen clase',
        color: '#4e8f74',
        icon: 'study',
        updatedAt: '2026-12-24T18:00:00.000Z',
        attachments: {
          img_1: { dataUrl: validImg, x: 37.5, y: 96 },
          img_bad: { dataUrl: 'javascript:alert(1)', x: 50 },
        },
      },
    ],
  });
  assert.equal(Object.keys(normalized.notes[0].attachments).length, 1);
  assert.equal(normalized.notes[0].attachments.img_1.x, 37.5);
  assert.equal(normalized.notes[0].attachments.img_1.y, 96);

  // El buscador indexa el pie de foto y nunca expone kora-img://
  const found = searchAgenda(normalized, { query: 'diagrama', type: 'note', status: 'all' }, '2026-12-24');
  assert.equal(found.length, 1);
  assert.equal(found[0].notes, 'Diagrama ER');

  // La fusión PC ↔ móvil conserva las imágenes de la nota más reciente
  const merged = mergeAgenda(baseData(), normalized);
  assert.equal(merged.notes.length, 1);
  assert.equal(merged.notes[0].attachments.img_1.dataUrl, validImg);
});
