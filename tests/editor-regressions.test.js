import { fileURLToPath } from 'node:url';

async function checkEditors() {
  const { createAddModal } = await import('../ui/add-modal.js');
  const { createBlockView } = await import('../ui/block-view.js');
  const results = [];
  const check = (condition, message) => { if (!condition) throw new Error(message); };
  const same = (actual, expected, message) =>
    check(JSON.stringify(actual) === JSON.stringify(expected), message);
  const run = (name, fn) => {
    document.body.replaceChildren();
    try { fn(); results.push({ name, ok: true }); }
    catch (error) { results.push({ name, ok: false, error: error.stack }); }
  };
  const click = (selector) => document.querySelector(selector).click();

  run('nombre oculto no bloquea la validación nativa al elegir categoría', () => {
    let saved;
    const modal = createAddModal({
      getSubjects: () => [{ id: 's', name: 'Física' }],
      onSave: (payload) => { saved = payload; },
    });
    modal.open({ day: '2026-12-07' });
    click('[data-source="custom"]');
    const input = document.querySelector('#addModalText');
    input.value = '   ';
    check(!input.checkValidity() && input.validity.patternMismatch, 'El nombre libre vacío debe ser inválido');
    click('[data-source="activity"]');
    document.querySelector('#addModalCategory').value = 's';
    const form = document.querySelector('form');
    check(input.disabled && !input.willValidate && form.checkValidity(), 'El nombre oculto sigue validándose');
    form.requestSubmit();
    same([saved?.text, saved?.subject], ['Física', 's'], 'No se guardó la categoría');
    modal.open();
    click('[data-source="custom"]');
    check(!input.disabled && input.required, 'El nombre libre debe volver a validarse');
  });

  for (const [repeat, label] of [
    [{ unit: 'day', every: 2 }, 'Cada 2 días'],
    [{ unit: 'week', every: 2 }, 'Cada 2 semanas'],
  ]) {
    run(`describe y conserva ${label.toLowerCase()} hasta editar sus días`, () => {
      let saved;
      const modal = createAddModal({ getSubjects: () => [], onSave: (payload) => { saved = payload; } });
      const original = { id: 'b', text: 'Serie', kind: 'tarea', day: '2026-12-07', repeat };
      modal.open(original);
      check(document.querySelector('[data-mode="repeat"]').textContent === label, 'Etiqueta incorrecta');
      check([...document.querySelectorAll('.add-hint')].some((hint) =>
        !hint.hidden && hint.textContent.includes(label.toLowerCase())), 'Falta explicación de la regla');
      document.querySelector('#addModalText').value = 'Serie editada';
      document.querySelector('form').requestSubmit();
      same(saved?.repeat, repeat, 'Editar el nombre transformó la recurrencia');
      modal.open(original);
      click('.add-weekday-btn[aria-label="Martes"]');
      check(document.querySelector('[data-mode="repeat"]').textContent === 'Repetir cada semana',
        'La etiqueta no refleja la nueva regla');
      document.querySelector('form').requestSubmit();
      same(saved?.repeat, { unit: 'weekdays', days: repeat.unit === 'day' ? [1, 3, 4, 5, 6, 0] : [1, 2] },
        'Cambiar días no genera la regla semanal elegida');
    });
  }

  const blockHarness = () => {
    const data = { subjects: [], things: [{ id: 'b', text: 'Nombre inicial', kind: 'tarea', day: '2026-12-07' }] };
    const saves = [];
    const additions = [];
    const view = createBlockView({
      getData: () => data, getToday: () => '2026-12-07',
      onSaveBlock: (block, patch) => { saves.push(patch); Object.assign(block, patch); },
      onAddSubtask: (...args) => additions.push(args),
    });
    view.open(data.things[0], '2026-12-07');
    return { data, saves, additions, view };
  };
  run('refresh refleja undo externo y cerrar no regraba el nombre anterior', () => {
    const { data, saves, view } = blockHarness();
    data.things[0] = { ...data.things[0], text: 'Nombre deshecho' };
    view.refresh();
    check(document.querySelector('#blockDetailName').value === 'Nombre deshecho', 'El título limpio quedó obsoleto');
    click('.block-action-close');
    check(saves.length === 0, 'Cerrar regrabó el título deshecho');
    view.open(data.things[0]);
    data.things[0].text = 'Cambio sin refresh';
    click('.block-action-close');
    check(saves.length === 0, 'Cerrar un campo limpio pisó un cambio externo');
  });
  run('refresh conserva borradores reales y deja de conservarlos al revertir la edición', () => {
    const { data, saves, view } = blockHarness();
    const input = document.querySelector('#blockDetailName');
    input.value = 'Mi borrador';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    data.things[0].text = 'Cambio externo';
    view.refresh();
    check(document.querySelector('#blockDetailName').value === 'Mi borrador', 'Se perdió el borrador');
    click('.block-action-close');
    same(saves, [{ text: 'Mi borrador' }], 'No se guardó el borrador');
    view.open(data.things[0]);
    document.querySelector('#blockDetailName').value = 'Otro';
    document.querySelector('#blockDetailName').value = 'Mi borrador';
    data.things[0].text = 'Nuevo modelo';
    view.refresh();
    check(document.querySelector('#blockDetailName').value === 'Nuevo modelo', 'Una edición revertida se consideró sucia');
  });
  run('las subtareas conservan el filtro de aparición y el día al añadir', () => {
    const { data, additions, view } = blockHarness();
    data.things.push(
      { id: 'all', blockId: 'b', text: 'Todas' },
      { id: 'today', blockId: 'b', text: 'Hoy', day: '2026-12-07' },
      { id: 'later', blockId: 'b', text: 'Mañana', day: '2026-12-08' },
    );
    view.refresh();
    same([...document.querySelectorAll('.block-subtxt')].map((node) => node.textContent), ['Todas', 'Hoy'],
      'Se mezclaron apariciones');
    document.querySelector('.block-subadd input').value = 'Nueva';
    document.querySelector('.block-subadd').requestSubmit();
    same([additions[0]?.[0].id, additions[0]?.[1], additions[0]?.[2]], ['b', 'Nueva', '2026-12-07'],
      'Se perdió el día al añadir');
  });
  return results;
}

if (process.versions.electron) {
  const { app, BrowserWindow } = await import('electron');
  app.disableHardwareAcceleration();
  // Un await de app.whenReady() en el nivel superior bloquea el arranque de Electron.
  app.whenReady().then(async () => {
    try {
      const window = new BrowserWindow({ show: false });
      window.webContents.session.webRequest.onBeforeRequest((details, callback) =>
        callback({ cancel: details.url.endsWith('/ui/app.js') }));
      await window.loadFile(fileURLToPath(new URL('../ui/index.html', import.meta.url)));
      const results = await window.webContents.executeJavaScript(`(${checkEditors.toString()})()`);
      console.log(`EDITOR_RESULTS:${JSON.stringify(results)}`);
      app.exit(0);
    } catch (error) {
      console.error(error);
      app.exit(1);
    }
  });
} else {
  const { default: test } = await import('node:test');
  const { default: assert } = await import('node:assert/strict');
  const { spawnSync } = await import('node:child_process');
  const { createRequire } = await import('node:module');
  const fs = await import('node:fs');
  const path = await import('node:path');
  const os = await import('node:os');
  test('regresiones de editores con validación y eventos DOM nativos de Electron', async (t) => {
    const env = { ...process.env };
    delete env.ELECTRON_RUN_AS_NODE;
    const require = createRequire(import.meta.url);
    let executable = require('electron');
    const original = path.dirname(executable);
    if (fs.existsSync(path.join(original, 'resources', 'app'))) {
      const runtime = path.join(process.env.LOCALAPPDATA || os.tmpdir(), 'Temp', 'opencode',
        `entrehora-electron-${require('electron/package.json').version}`);
      executable = path.join(runtime, path.basename(executable));
      if (!fs.existsSync(executable)) fs.cpSync(original, runtime, {
        recursive: true,
        filter: (source) => source !== path.join(original, 'resources', 'app'),
      });
    }
    const child = spawnSync(executable, [fileURLToPath(import.meta.url)], {
      env, encoding: 'utf8', timeout: 60_000,
    });
    assert.equal(child.status, 0, child.error?.message || child.stderr || child.stdout);
    const resultLine = child.stdout.split(/\r?\n/).find((line) => line.startsWith('EDITOR_RESULTS:'));
    assert.ok(resultLine, child.stdout);
    const results = JSON.parse(resultLine.slice('EDITOR_RESULTS:'.length));
    assert.equal(results.length, 6);
    for (const result of results) {
      await t.test(result.name, () => assert.equal(result.ok, true, result.error));
    }
  });
}
