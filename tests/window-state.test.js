import test from 'node:test';
import assert from 'node:assert/strict';
import { fitWindow } from '../main/window-state.js';

test('recupera ventanas de un monitor desconectado y cabe en pantallas pequeñas', () => {
  const displays = [{ workArea: { x: 0, y: 0, width: 800, height: 600 } }];
  const bounds = fitWindow({ x: 3000, y: -900, width: 1320, height: 860 }, displays);
  assert.deepEqual(bounds, { x: 0, y: 0, width: 800, height: 600 });
});
