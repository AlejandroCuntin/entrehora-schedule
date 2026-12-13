const stripSync = (value) => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
  const copy = { ...value };
  delete copy.updatedAt;
  return copy;
};
const same = (left, right) => JSON.stringify(stripSync(left)) === JSON.stringify(stripSync(right));

export function recordChanges(before, after) {
  const former = new Map(before.map((thing, index) => [thing.id, { thing, index }]));
  const current = new Map(after.map((thing) => [thing.id, thing]));
  const changes = [];
  for (const [id, { thing, index }] of former) {
    const newer = current.get(id);
    if (!same(thing, newer)) changes.push({ id, before: thing, after: newer, index });
  }
  for (const [id, thing] of current) {
    if (!former.has(id)) changes.push({ id, after: thing });
  }
  return structuredClone(changes);
}

export function undoRecordChanges(records, changes) {
  const current = new Map(records.map((record) => [record.id, record]));
  if (changes.some(({ id, after }) => !same(current.get(id), after))) return null;
  const updates = new Map(changes.map(({ id, before }) => [id, before]));
  const restored = records.filter(({ id }) => !updates.has(id) || updates.get(id))
    .map((record) => updates.get(record.id) ?? record);
  for (const { before, after, index } of changes) {
    if (before && !after) restored.splice(index, 0, before);
  }
  return restored;
}
