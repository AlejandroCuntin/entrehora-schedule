import test from 'node:test';
import assert from 'node:assert/strict';
import { diagnosticReport } from '../main/diagnostics.js';

test('el diagnóstico no exporta contenido ni rutas privadas', () => {
  const report = diagnosticReport({
    version: '0.1.0',
    data: { version: 1, settings: { name: 'PRIVATE_NAME' }, things: [{ text: 'PRIVATE_NOTE' }], subjects: [{ name: 'PRIVATE_CATEGORY' }] },
    metrics: [{ type: 'Browser', name: 'PRIVATE_PROCESS', cpu: {}, memory: {} }],
    backupError: 'PRIVATE_PATH',
  });
  assert.equal(JSON.stringify(report).includes('PRIVATE_'), false);
  assert.equal(report.agenda.items, 1);
  assert.equal(report.backup.error, true);
});
