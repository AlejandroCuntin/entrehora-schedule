import test from 'node:test';
import assert from 'node:assert/strict';
import { createCalendarIndex } from '../ui/calendar-index.js';
import { occursOn, timedSegments, addDaysYmd } from '../ui/dates.js';
import { agendaContext } from '../ui/agenda-overview.js';

test('el índice conserva apariciones, tramos nocturnos, exclusiones y categorías archivadas', () => {
  const data = {
    subjects: [{ id: 'hidden', active: false }],
    things: [
      { id: 'long', day: '2026-12-01', start: 1380, minutes: 2880 },
      { id: 'repeat', day: '2026-12-01', start: 600, minutes: 60, repeat: { unit: 'day' }, skippedDates: ['2026-12-04'] },
      { id: 'hidden', subject: 'hidden', day: '2026-12-02', start: 600, minutes: 60 },
      { id: 'child', blockId: 'repeat', text: 'Subtarea' },
      { id: 'all', day: '2026-12-03' },
      { id: 'note', kind: 'nota', day: '2026-12-03' },
      { id: 'week', start: 900, minutes: 60, repeat: { unit: 'weekdays', days: [1, 3, 5] } },
    ],
  };
  const index = createCalendarIndex(data);
  const { isArchived } = agendaContext(data);
  const key = ({ thing, occurrenceDay, from }) => `${thing.id}:${occurrenceDay}:${from ?? ''}`;
  for (let i = 0; i < 10; i++) {
    const day = addDaysYmd('2026-12-01', i);
    const expected = data.things.filter((item) => !item.blockId && !['habito', 'nota', 'objetivo'].includes(item.kind) && !isArchived(item))
      .flatMap((thing) => thing.start == null
        ? occursOn(thing, day) ? [{ thing, occurrenceDay: day, from: null }] : []
        : timedSegments(thing, day).map((segment) => ({ thing, ...segment })));
    assert.deepEqual(index.entries(day).map(key).sort(), expected.map(key).sort());
  }
  assert.equal(index.children.get('repeat')[0].id, 'child');
});
