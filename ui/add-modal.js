import * as D from './dates.js';
import { setCategoryOptions } from './category-select.js';
import { isSubjectHiddenOn } from './agenda-overview.js';
import { createDatePicker } from './date-picker.js';

const WEEKDAYS = [
  { dow: 1, label: 'Lun', name: 'Lunes' },
  { dow: 2, label: 'Mar', name: 'Martes' },
  { dow: 3, label: 'Mié', name: 'Miércoles' },
  { dow: 4, label: 'Jue', name: 'Jueves' },
  { dow: 5, label: 'Vie', name: 'Viernes' },
  { dow: 6, label: 'Sáb', name: 'Sábado' },
  { dow: 0, label: 'Dom', name: 'Domingo' },
];

const DURATIONS = [
  { minutes: 30, label: '30 min' },
  { minutes: 60, label: '1 h' },
  { minutes: 90, label: '1 h 30' },
  { minutes: 120, label: '2 h' },
  { minutes: 180, label: '3 h' },
];

const BLOCK_COLOR_PRESETS = ['#4C86B8', '#4E8F74', '#6E75C4', '#9E5A7B', '#4A8C96', '#8B7355'];

const KINDS = [
  { id: 'tarea', label: 'Normal', dot: 'var(--normal-color)', hint: 'Clase, estudio, gimnasio o cita habitual' },
  { id: 'entrega', label: 'Prioritario', dot: 'var(--amber)', hint: 'Entrega o bloque prioritario (se destaca en ámbar y avisa al abrir)' },
  { id: 'examen', label: 'Examen', dot: 'var(--lacre)', hint: 'Examen o evaluación (se destaca en rojo y avisa al abrir)' },
];

const DAY_MAX = 24 * 60;

const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
};

const fmtMin = (m) => (m === 1440 ? '24:00' : D.hhmm(m));

function extractRepeatDays(thing) {
  const rep = thing?.repeat;
  if (!rep) return [];
  if (rep.unit === 'weekdays' && Array.isArray(rep.days)) {
    return rep.days.map(Number);
  }
  if (rep.unit === 'day') return [1, 2, 3, 4, 5, 6, 0];
  if (rep.unit === 'week' && thing.day) return [D.fromYmd(thing.day).getDay()];
  return [];
}

export function createAddModal({ getSubjects, getDefaultMinutes = () => 60, onSave, onDelete }) {
  const dialog = el('dialog', 'clean-dialog add-dialog schedule-block-dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.addEventListener('keydown', (e) => e.stopPropagation());
  let returnFocus = null;
  dialog.addEventListener('close', () => {
    if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
  });

  const form = el('form', 'add-dialog-form');
  form.method = 'dialog';

  const head = el('header', 'block-detail-top');
  const heading = el('div', 'block-detail-heading');
  const titleEl = el('h2', '', 'Añadir al horario');
  titleEl.id = 'addDialogTitle';
  titleEl.tabIndex = -1;
  dialog.setAttribute('aria-labelledby', titleEl.id);
  const description = el('p', 'block-detail-repeat', 'Programa un bloque para un día concreto o repítelo cada semana.');
  description.id = 'addDialogDescription';
  dialog.setAttribute('aria-describedby', description.id);
  const closeX = el('button', 'add-dialog-close', '✕');
  closeX.type = 'button';
  closeX.setAttribute('aria-label', 'Cerrar');
  closeX.addEventListener('click', () => dialog.close());
  heading.append(titleEl, description);
  head.append(heading, closeX);
  const body = el('div', 'block-detail-body add-editor-body');
  form.append(head, body);

  const sourceGroup = el('section', 'add-field add-editor-section');
  sourceGroup.append(el('h3', '', 'Nombre del bloque'));
  const sourceBar = el('div', 'add-segmented add-segmented-2');
  sourceBar.setAttribute('role', 'group');
  sourceBar.setAttribute('aria-label', 'Origen del nombre');
  const sourceBtns = new Map();
  for (const [id, label] of [
    ['activity', 'De mis categorías'],
    ['custom', 'Nombre libre'],
  ]) {
    const btn = el('button', 'add-seg-btn', label);
    btn.type = 'button';
    btn.dataset.source = id;
    btn.addEventListener('click', () => {
      setSource(id);
      if (id === 'custom') textInput.focus();
    });
    sourceBtns.set(id, btn);
    sourceBar.append(btn);
  }
  sourceGroup.append(sourceBar);

  const subjectPanel = el('div', 'add-mode-panel');
  const subjectField = el('div', 'block-meta-row');
  const subjectLabel = el('label', 'block-meta-label', 'Categoría');
  const subjectSelect = el('select', 'settings-select block-category-select');
  subjectSelect.id = 'addModalCategory';
  subjectLabel.htmlFor = subjectSelect.id;
  subjectField.append(subjectLabel, subjectSelect);

  const subjectEmpty = el('p', 'add-hint', 'No tienes categorías activas. Puedes crearlas en Categorías o usar «Nombre libre».');
  subjectEmpty.hidden = true;
  const subjectError = el('p', 'add-error', 'Elige una categoría o cambia a «Nombre libre».');
  subjectError.setAttribute('role', 'alert');
  subjectError.hidden = true;
  subjectSelect.addEventListener('change', () => { subjectError.hidden = true; });
  subjectPanel.append(subjectField, subjectEmpty, subjectError);

  const customPanel = el('div', 'block-meta-row');
  const textLabel = el('label', 'block-meta-label', 'Nombre');
  const textInput = el('input', 'add-input');
  textInput.id = 'addModalText';
  textInput.type = 'text';
  textInput.pattern = '.*\\S.*';
  textLabel.htmlFor = textInput.id;
  customPanel.append(textLabel, textInput);

  sourceGroup.append(subjectPanel, customPanel);
  body.append(sourceGroup);

  const whenGroup = el('section', 'add-field add-editor-section add-editor-when');
  whenGroup.append(el('h3', '', 'Fecha y hora'));

  const modeBar = el('div', 'add-segmented add-segmented-2');
  modeBar.setAttribute('role', 'group');
  modeBar.setAttribute('aria-label', 'Repetición del bloque');
  const modeBtns = new Map();
  for (const [id, label] of [
    ['day', 'Un día concreto'],
    ['repeat', 'Repetir cada semana'],
  ]) {
    const btn = el('button', 'add-seg-btn', label);
    btn.type = 'button';
    btn.dataset.mode = id;
    btn.addEventListener('click', () => setMode(id));
    modeBtns.set(id, btn);
    modeBar.append(btn);
  }
  whenGroup.append(modeBar);

  const dayRow = el('div', 'add-date-row');
  const dateField = el('div', 'block-meta-row add-date-field');
  const quickDates = el('div', 'add-chips add-quick-dates');
  quickDates.setAttribute('role', 'group');
  quickDates.setAttribute('aria-label', 'Fechas rápidas');
  const quickToday = el('button', 'add-chip', 'Hoy');
  quickToday.type = 'button';
  const quickTomorrow = el('button', 'add-chip', 'Mañana');
  quickTomorrow.type = 'button';
  const dateInput = createDatePicker({
    id: 'addModalDate',
    className: 'add-input add-date-input',
    placeholder: 'Elegir fecha',
    allowClear: false,
    onChange: () => syncQuickDates(),
  });
  const dateLabel = el('label', 'block-meta-label', 'Fecha');
  dateLabel.htmlFor = dateInput.trigger.id;
  dateField.append(dateLabel, dateInput.trigger);
  dialog.addEventListener('close', () => dateInput.close());
  quickDates.append(quickToday, quickTomorrow);
  dayRow.append(dateField, quickDates);

  const repeatPanel = el('div', 'block-meta-row');
  repeatPanel.append(el('span', 'block-meta-label', 'Días de la semana'));
  const repeatWeekdays = el('div', 'add-weekdays');
  repeatWeekdays.setAttribute('role', 'group');
  repeatWeekdays.setAttribute('aria-label', 'Días de repetición');
  const weekdayBtns = new Map();
  for (const { dow, label, name } of WEEKDAYS) {
    const btn = el('button', 'add-weekday-btn', label);
    btn.type = 'button';
    btn.title = name;
    btn.setAttribute('aria-label', name);
    btn.setAttribute('aria-pressed', 'false');
    btn.addEventListener('click', () => {
      if (state.repeatDays.has(dow)) state.repeatDays.delete(dow);
      else state.repeatDays.add(dow);
      repeatError.hidden = true;
      syncWeekdays();
    });
    weekdayBtns.set(dow, btn);
    repeatWeekdays.append(btn);
  }
  const repeatError = el('p', 'add-error', 'Elige al menos un día de la semana.');
  repeatError.setAttribute('role', 'alert');
  repeatError.hidden = true;
  const repeatHint = el('p', 'add-hint');
  repeatHint.hidden = true;

  const repeatUntilLabel = el('label', 'block-meta-label', 'Repetir hasta (opcional)');
  repeatUntilLabel.htmlFor = 'addModalRepeatUntil';
  const repeatUntilRow = el('div', 'category-until-row');
  const repeatUntilClear = el('button', 'add-cancel-btn category-until-clear', 'Sin límite');
  repeatUntilClear.type = 'button';
  const repeatUntilInput = createDatePicker({
    id: 'addModalRepeatUntil',
    className: 'add-input add-date-input',
    placeholder: 'Sin fecha límite',
    allowClear: true,
    onChange: () => syncRepeatUntilClear(),
  });
  const syncRepeatUntilClear = () => { repeatUntilClear.hidden = !repeatUntilInput.value; };
  repeatUntilClear.onclick = () => {
    repeatUntilInput.value = '';
    syncRepeatUntilClear();
    repeatUntilInput.focus();
  };
  repeatUntilRow.append(repeatUntilInput.trigger, repeatUntilClear);
  dialog.addEventListener('close', () => repeatUntilInput.close());

  repeatPanel.append(repeatWeekdays, repeatHint, repeatError, repeatUntilLabel, repeatUntilRow);

  const timePanel = el('div', 'add-time-panel');
  const timeGrid = el('div', 'add-time-grid');

  const startWrap = el('div', 'add-time-col');
  const startLabel = el('label', 'add-sublabel', 'Desde');
  startLabel.htmlFor = 'addModalStart';
  const startSelect = el('select', 'add-input add-select');
  startSelect.id = 'addModalStart';
  startWrap.append(startLabel, startSelect);

  const endWrap = el('div', 'add-time-col');
  const endLabel = el('label', 'add-sublabel', 'Hasta');
  endLabel.htmlFor = 'addModalEnd';
  const endSelect = el('select', 'add-input add-select');
  endSelect.id = 'addModalEnd';
  endWrap.append(endLabel, endSelect);

  timeGrid.append(startWrap, endWrap);
  timePanel.append(timeGrid);

  const durWrap = el('div', 'add-dur-field');
  durWrap.append(el('span', 'add-sublabel', 'Duración rápida'));
  const durChips = el('div', 'add-chips');
  const durBtns = new Map();
  for (const { minutes, label } of DURATIONS) {
    const btn = el('button', 'add-chip', label);
    btn.type = 'button';
    btn.addEventListener('click', () => {
      state.minutes = minutes;
      syncTimeControls();
    });
    durBtns.set(minutes, btn);
    durChips.append(btn);
  }
  durWrap.append(durChips);
  timePanel.append(durWrap);

  whenGroup.append(dayRow, repeatPanel, timePanel);

  const kindGroup = el('section', 'add-field add-editor-section');
  kindGroup.append(el('h3', '', 'Tipo de bloque'));
  const kindChips = el('div', 'add-chips');
  kindChips.setAttribute('role', 'group');
  kindChips.setAttribute('aria-label', 'Tipo de bloque');
  const kindBtns = new Map();
  const kindHint = el('p', 'add-hint', '');
  for (const { id, label, dot, hint } of KINDS) {
    const btn = el('button', `add-chip add-kind-chip kind-${id}`);
    btn.type = 'button';
    btn.title = hint;
    const d = el('span', 'task-subject-dot');
    d.style.background = dot;
    btn.append(d, document.createTextNode(label));
    btn.addEventListener('click', () => {
      state.kind = id;
      syncKinds();
    });
    kindBtns.set(id, btn);
    kindChips.append(btn);
  }
  const blockColorWrap = el('div', 'block-meta-row block-color-inline');
  blockColorWrap.append(el('span', 'block-meta-label', 'Color (opcional)'));
  const blockColorSwatches = el('div', 'settings-color-swatches');
  blockColorSwatches.setAttribute('role', 'group');
  blockColorSwatches.setAttribute('aria-label', 'Color del bloque');

  const blockColorDefault = el('button', 'act-swatch settings-normal-swatch settings-block-default');
  blockColorDefault.type = 'button';
  blockColorDefault.title = 'Por defecto (categoría o color Normal)';
  blockColorDefault.setAttribute('aria-label', 'Color por defecto');
  blockColorDefault.onclick = () => { state.color = null; syncBlockColor(); };
  blockColorSwatches.append(blockColorDefault);

  const blockColorBtns = new Map();
  for (const hex of BLOCK_COLOR_PRESETS) {
    const sw = el('button', 'act-swatch settings-normal-swatch');
    sw.type = 'button';
    sw.style.background = hex;
    sw.title = hex;
    sw.setAttribute('aria-label', `Color ${hex}`);
    sw.onclick = () => { state.color = hex.toLowerCase(); syncBlockColor(); };
    blockColorBtns.set(hex.toLowerCase(), sw);
    blockColorSwatches.append(sw);
  }

  const blockColorInput = el('input', 'act-swatch-custom-input');
  blockColorInput.type = 'color';
  blockColorInput.id = 'addModalBlockColor';
  blockColorInput.setAttribute('aria-label', 'Color personalizado del bloque');
  const blockColorCustom = el('label', 'act-swatch-custom-btn settings-normal-custom');
  blockColorCustom.htmlFor = blockColorInput.id;
  blockColorCustom.title = 'Elegir color personalizado';
  blockColorCustom.setAttribute('aria-label', 'Elegir color personalizado');
  const blockColorPlus = el('span', 'act-swatch-custom-icon', '+');
  blockColorPlus.setAttribute('aria-hidden', 'true');
  blockColorCustom.append(blockColorPlus, blockColorInput);
  blockColorInput.oninput = () => { state.color = blockColorInput.value.toLowerCase(); syncBlockColor(); };
  blockColorSwatches.append(blockColorCustom);
  blockColorWrap.append(blockColorSwatches);

  function syncBlockColor() {
    const c = state.color;
    const isDef = !c;
    blockColorDefault.classList.toggle('active', isDef);
    blockColorDefault.setAttribute('aria-pressed', String(isDef));
    let matched = false;
    for (const [hex, btn] of blockColorBtns) {
      const selected = c === hex;
      if (selected) matched = true;
      btn.classList.toggle('active', selected);
      btn.setAttribute('aria-pressed', String(selected));
    }
    const isCustom = Boolean(c && !matched);
    blockColorCustom.classList.toggle('active', isCustom);
    blockColorCustom.style.background = isCustom ? c : '';
    blockColorPlus.hidden = isCustom;
    if (c) blockColorInput.value = c;
  }

  kindGroup.append(kindChips, kindHint, blockColorWrap);
  body.append(kindGroup, whenGroup);

  const footer = el('footer', 'block-detail-footer');
  const deleteBtn = el('button', 'add-delete-btn block-action-danger', 'Eliminar bloque');
  deleteBtn.type = 'button';
  deleteBtn.setAttribute('aria-haspopup', 'dialog');
  deleteBtn.addEventListener('click', () => {
    if (state.editing) {
      const target = state.editing;
      dialog.close();
      onDelete?.(target);
    }
  });

  const rightActs = el('div', 'block-detail-actions add-editor-actions');
  const cancelBtn = el('button', 'add-cancel-btn', 'Cancelar');
  cancelBtn.type = 'button';
  cancelBtn.addEventListener('click', () => dialog.close());
  const saveBtn = el('button', 'primary-btn', 'Añadir bloque');
  saveBtn.type = 'submit';
  rightActs.append(cancelBtn, saveBtn);
  footer.append(deleteBtn, rightActs);
  form.append(footer);

  dialog.append(form);
  document.body.append(dialog);

  // --- Estado interno ---
  const state = {
    editing: null,
    source: 'activity',
    mode: 'day',
    start: null,
    minutes: 60,
    kind: 'tarea',
    repeatDays: new Set(),
  };

  function syncQuickDates() {
    const today = D.ymd(new Date());
    const tomorrow = D.addDaysYmd(today, 1);
    for (const [button, day] of [[quickToday, today], [quickTomorrow, tomorrow]]) {
      const active = dateInput.value === day;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    }
    syncRepeatDescription();
  }

  quickToday.addEventListener('click', () => {
    dateInput.value = D.ymd(new Date());
    syncQuickDates();
  });
  quickTomorrow.addEventListener('click', () => {
    dateInput.value = D.addDaysYmd(D.ymd(new Date()), 1);
    syncQuickDates();
  });

  function rebuildStartOptions() {
    startSelect.replaceChildren();
    const optNoTime = el('option', '', 'Sin hora fija');
    optNoTime.value = '';
    startSelect.append(optNoTime);
    for (let m = 0; m < DAY_MAX; m += 15) {
      const opt = el('option', '', fmtMin(m));
      opt.value = String(m);
      startSelect.append(opt);
    }
    if (state.start != null && state.start % 15) {
      startSelect.add(new Option(fmtMin(state.start), String(state.start)), Math.ceil(state.start / 15) + 1);
    }
  }

  function rebuildEndOptions() {
    endSelect.replaceChildren();
    if (state.start == null) return;
    const targetEnd = state.start + (state.minutes || getDefaultMinutes());
    const max = Math.max(state.start + DAY_MAX, targetEnd);
    const ends = new Set([targetEnd]);
    for (let end = Math.ceil((state.start + 15) / 15) * 15; end <= max; end += 15) ends.add(end);
    for (const end of [...ends].sort((a, b) => a - b)) {
      const mins = end - state.start;
      const hrs = Math.floor(mins / 60);
      const rem = mins % 60;
      const durTxt = hrs ? `${hrs}h${rem ? ` ${rem}m` : ''}` : `${mins}m`;
      const opt = el('option', '', `${D.endTimeLabel(end)} (${durTxt})`);
      opt.value = String(end);
      endSelect.append(opt);
    }
    endSelect.value = String(targetEnd);
  }

  function syncTimeControls() {
    rebuildStartOptions();
    if (state.start == null) {
      startSelect.value = '';
      endWrap.hidden = true;
      durWrap.hidden = true;
    } else {
      if (!state.minutes) state.minutes = getDefaultMinutes();
      startSelect.value = String(state.start);
      endWrap.hidden = false;
      durWrap.hidden = false;
      rebuildEndOptions();
      syncDurationButtons();
    }
  }

  startSelect.addEventListener('change', () => {
    if (!startSelect.value) {
      state.start = null;
      state.minutes = 0;
    } else {
      const prevDur = state.minutes > 0 ? state.minutes : getDefaultMinutes();
      state.start = Number(startSelect.value);
      state.minutes = prevDur;
    }
    syncTimeControls();
  });

  endSelect.addEventListener('change', () => {
    if (state.start != null && endSelect.value) {
      state.minutes = Number(endSelect.value) - state.start;
      syncDurationButtons();
    }
  });

  function syncDurationButtons() {
    for (const [mins, btn] of durBtns) {
      const active = state.minutes === mins;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    }
  }

  function syncWeekdays() {
    for (const [dow, btn] of weekdayBtns) {
      const active = state.repeatDays.has(dow);
      btn.classList.toggle('on', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
    syncRepeatDescription();
  }

  function preservedRepeat() {
    const previous = state.editing?.repeat;
    if (!previous) return null;
    const oldDays = extractRepeatDays(state.editing);
    const sameDays = oldDays.length === state.repeatDays.size
      && oldDays.every((dow) => state.repeatDays.has(dow));
    const preservesWeeklyDay = previous.unit !== 'week'
      || D.fromYmd(dateInput.value || D.ymd(new Date())).getDay() === oldDays[0];
    return sameDays && preservesWeeklyDay ? previous : null;
  }

  function syncRepeatDescription() {
    const repeat = preservedRepeat();
    const interval = repeat?.every || 1;
    const label = repeat?.unit === 'day'
      ? interval === 1 ? 'Cada día' : `Cada ${interval} días`
      : repeat?.unit === 'week' && interval > 1 ? `Cada ${interval} semanas` : '';
    modeBtns.get('repeat').textContent = label || 'Repetir cada semana';
    repeatHint.hidden = state.mode !== 'repeat' || !label;
    repeatHint.textContent = label
      ? `Regla actual: ${label.toLowerCase()}. Se conserva al guardar. Si cambias los días seleccionados, se usará una repetición semanal.`
      : '';
  }

  function syncKinds() {
    const effective = state.kind === 'examen' ? 'examen' : state.kind === 'entrega' ? 'entrega' : 'tarea';
    for (const [id, btn] of kindBtns) {
      const active = id === effective;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    }
    const found = KINDS.find((k) => k.id === effective);
    kindHint.textContent = found ? found.hint : '';
    blockColorWrap.hidden = effective !== 'tarea';
  }

  function setSource(src) {
    state.source = src;
    for (const [id, btn] of sourceBtns) {
      const active = id === src;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    }
    subjectPanel.hidden = src !== 'activity';
    customPanel.hidden = src !== 'custom';
    textInput.required = src === 'custom';
    textInput.disabled = src !== 'custom';
    subjectError.hidden = true;
  }

  function setMode(mode) {
    state.mode = mode;
    for (const [id, btn] of modeBtns) {
      const active = id === mode;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    }
    dateLabel.textContent = mode === 'repeat' ? 'Repetir desde' : 'Fecha';
    repeatPanel.hidden = mode !== 'repeat';
    repeatError.hidden = true;
    syncRepeatDescription();
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let text = '';
    let subjectId = null;
    if (state.source === 'activity') {
      const activeSubject = (getSubjects?.() || []).find((s) => s.id === subjectSelect.value);
      if (!activeSubject) {
        subjectError.hidden = false;
        sourceBtns.get('custom').focus();
        return;
      }
      text = state.editing?.subject === activeSubject.id ? state.editing.text : activeSubject.name;
      subjectId = activeSubject.id;
    } else {
      text = textInput.value.trim();
      if (!text) {
        textInput.focus();
        return;
      }
      subjectId = null;
    }

    const today = D.ymd(new Date());
    let day = null;
    let repeat = null;
    const start = state.start;
    const minutes = start != null ? state.minutes || getDefaultMinutes() : 0;

    if (state.mode === 'day') {
      day = dateInput.value || today;
    } else {
      if (state.repeatDays.size === 0) {
        repeatError.hidden = false;
        repeatWeekdays.querySelector('button').focus();
        return;
      }
      const order = [1, 2, 3, 4, 5, 6, 0];
      const days = order.filter((d) => state.repeatDays.has(d));
      const previous = state.editing?.repeat;
      const baseRepeat = preservedRepeat() || { unit: 'weekdays', days };
      repeat = { ...baseRepeat };
      if (repeatUntilInput.value) repeat.until = repeatUntilInput.value;
      else delete repeat.until;
      day = previous && !state.editing.day && dateInput.value === state.initialDate
        ? null : dateInput.value || today;
    }

    const kind = state.kind;
    const payload = {
      text,
      kind,
      ink: start != null || kind === 'entrega' || kind === 'examen',
      protected: kind === 'hueco' || (state.editing?.kind === kind && Boolean(state.editing.protected)),
      day,
      start,
      minutes,
      repeat,
      remindAt: state.editing?.remindAt ?? null,
      subject: subjectId,
      color: kind === 'tarea' ? (state.color || null) : null,
    };
    if (state.editing?.id) {
      payload.id = state.editing.id;
    }

    onSave?.(payload);
    dialog.close();
  });

  function open(existingThingOrOpts) {
    if (!dialog.open) returnFocus = document.activeElement;
    const opts = existingThingOrOpts || {};
    const isEditing = Boolean(opts.id);
    const today = D.ymd(new Date());

    state.editing = isEditing ? opts : null;
    const unscheduledTask = isEditing && opts.kind === 'tarea' && !opts.day && !opts.repeat;
    const editingSeries = isEditing && Boolean(opts.repeat);
    titleEl.textContent = unscheduledTask ? 'Poner tarea en el horario'
      : editingSeries ? 'Editar serie' : isEditing ? 'Editar bloque' : 'Añadir al horario';
    description.textContent = editingSeries
      ? 'Los cambios de este formulario se aplican a la serie.'
      : 'Programa un bloque para un día concreto o repítelo cada semana.';
    saveBtn.textContent = isEditing ? 'Guardar cambios' : 'Añadir bloque';
    deleteBtn.textContent = unscheduledTask ? 'Eliminar tarea' : editingSeries ? 'Eliminar serie' : 'Eliminar bloque';
    deleteBtn.hidden = !isEditing;

    textInput.value = opts.text || '';

    const mode = opts.repeat ? 'repeat' : 'day';
    dateInput.value = opts.day || today;
    state.initialDate = dateInput.value;
    syncQuickDates();

    state.start = opts.start != null ? Number(opts.start) : null;
    state.minutes = opts.minutes != null ? Number(opts.minutes) : (state.start != null ? getDefaultMinutes() : 0);
    syncTimeControls();

    const repDays = extractRepeatDays(opts);
    const fallbackDow = D.fromYmd(opts.day || today).getDay();
    state.repeatDays = new Set(repDays.length ? repDays : [fallbackDow]);
    repeatUntilInput.value = opts.repeat?.until || '';
    syncRepeatUntilClear();
    syncWeekdays();

    state.kind = opts.kind || 'tarea';
    state.color = /^#[0-9a-f]{6}$/i.test(opts.color || '') ? opts.color.toLowerCase() : null;
    syncBlockColor();
    syncKinds();

    const categories = (getSubjects?.() || []).filter((subject) =>
      !isSubjectHiddenOn(subject) || subject.id === state.editing?.subject,
    );
    setCategoryOptions(subjectSelect, categories, opts.subject);
    subjectField.hidden = categories.length === 0;
    subjectEmpty.hidden = categories.length !== 0;

    const initialSource = isEditing
      ? (categories.some((subject) => subject.id === opts.subject) ? 'activity' : 'custom')
      : (categories.length ? 'activity' : 'custom');
    setSource(initialSource);
    setMode(mode);

    if (!dialog.open) dialog.showModal();
    body.scrollTop = 0;
    (initialSource === 'custom' && !isEditing ? textInput : titleEl).focus({ preventScroll: true });
  }

  return { open };
}
