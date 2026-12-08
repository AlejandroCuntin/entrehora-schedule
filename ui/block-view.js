// Ficha rápida al hacer clic en un bloque ya existente (sin el formulario pesado de horario).
import * as D from './dates.js';
import { setCategoryOptions } from './category-select.js';
import { isSubjectHiddenOn } from './agenda-overview.js';
import { subtaskAppliesToDay } from './calendar-index.js';

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 0];
const WEEKDAY_PLURAL = {
  0: 'domingos', 1: 'lunes', 2: 'martes', 3: 'miércoles',
  4: 'jueves', 5: 'viernes', 6: 'sábados',
};
const dateFormat = new Intl.DateTimeFormat('es', { dateStyle: 'full' });
const weekdayList = new Intl.ListFormat('es', { type: 'conjunction' });

const el = (tag, cls = '', txt) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (txt != null) n.textContent = txt;
  return n;
};

const CHECK_SVG = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>';
const CALENDAR_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/></svg>';
const TRASH_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/></svg>';

function repeatDescription(repeat) {
  if (!repeat) return '';
  if (repeat.unit === 'weekdays' && repeat.days?.length) {
    const days = WEEKDAYS.filter((day) => repeat.days.includes(day)).map((day) => D.DAY_LONG[day]);
    return `Cada semana: ${weekdayList.format(days)}`;
  }
  const interval = repeat.every || 1;
  if (repeat.unit === 'day') return interval === 1 ? 'Cada día' : `Cada ${interval} días`;
  return interval === 1 ? 'Cada semana' : `Cada ${interval} semanas`;
}

export function createBlockView({
  getData,
  getToday,
  onSaveBlock,
  onToggleBlockDone,
  onDeleteBlock,
  onManageSkippedDates,
  onEditSchedule,
  onAddSubtask,
  onToggleSubtask,
  onDeleteSubtask,
}) {
  const dialog = el('dialog', 'clean-dialog block-detail-dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-labelledby', 'blockDetailTitle');
  dialog.setAttribute('aria-describedby', 'blockDetailWhen');
  dialog.addEventListener('keydown', (e) => e.stopPropagation());

  let currentId = null;
  let currentDay = null;
  let titleInput = null;
  let titleBaseline = '';
  let subInput = null;
  let subtaskScope = 'day';

  function closeAndCommit() {
    if (currentId && titleInput && !titleInput.readOnly && titleInput.value !== titleBaseline) {
      const val = titleInput.value.trim();
      const b = getData().things.find((x) => x.id === currentId);
      if (b && val && val !== b.text) onSaveBlock(b, { text: val });
    }
    if (dialog.open) dialog.close();
  }

  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
  });

  function renderContent() {
    const data = getData();
    const block = data.things.find((x) => x.id === currentId);
    if (!block) { if (dialog.open) dialog.close(); return; }

    const today = getToday();
    const dayKey = currentDay || block.day || today;
    const done = D.isDone(block, dayKey);

    const categories = data.subjects.filter((subject) => !isSubjectHiddenOn(subject) || subject.id === block.subject);
    const assignedCategory = categories.find((subject) => subject.id === block.subject);
    const titleDirty = titleInput && !titleInput.readOnly && titleInput.value !== titleBaseline;
    const titleDraft = !assignedCategory && titleDirty ? titleInput.value : block.text;
    titleBaseline = block.text || '';
    const taskDraft = subInput?.value || '';
    const scrollTop = dialog.querySelector('.block-detail-body')?.scrollTop ?? 0;
    dialog.replaceChildren();
    const body = el('div', 'block-detail-body');

    const top = el('header', 'block-detail-top');
    const headerText = el('div', 'block-detail-heading');
    const heading = el('h2', '', 'Detalle del bloque');
    heading.id = 'blockDetailTitle';
    heading.tabIndex = -1;
    const date = currentDay || block.day;
    const start = block.start == null ? 'Sin hora fija' : D.hhmm(block.start);
    const end = block.start != null && block.minutes ? ` – ${D.endTimeLabel(block.start + block.minutes)}` : '';
    const when = el('p', 'block-detail-when', `${date ? `${dateFormat.format(D.fromYmd(date))} · ` : ''}${start}${end}`);
    when.id = 'blockDetailWhen';
    headerText.append(heading, when);
    const repeat = repeatDescription(block.repeat);
    if (repeat) headerText.append(el('p', 'block-detail-repeat', repeat));
    if (done) headerText.append(el('span', 'block-detail-status', 'Completado'));
    const closeX = el('button', 'add-dialog-close', '✕');
    closeX.type = 'button';
    closeX.setAttribute('aria-label', 'Cerrar');
    closeX.onclick = closeAndCommit;
    top.append(headerText, closeX);

    const nameField = el('div', 'block-meta-row block-name-field');
    const nameLabel = el('label', 'block-meta-label', 'Nombre del bloque');
    nameLabel.htmlFor = 'blockDetailName';
    titleInput = el('input', 'block-title-input');
    titleInput.id = 'blockDetailName';
    titleInput.type = 'text';
    titleInput.value = titleDraft || '';
    titleInput.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') { ev.preventDefault(); closeAndCommit(); }
    });
    nameField.append(nameLabel, titleInput);
    body.append(nameField);

    const categoryRow = el('div', 'block-meta-row block-category-row');
    const categoryLabel = el('label', 'block-meta-label', 'Categoría');
    const category = el('select', 'settings-select block-category-select');
    category.id = 'blockCategory';
    categoryLabel.htmlFor = category.id;
    setCategoryOptions(category, categories, block.subject, { allowNone: true });
    const showName = (linked) => {
      nameField.hidden = linked;
      titleInput.readOnly = linked;
      heading.textContent = block.text || 'Bloque';
    };
    showName(Boolean(assignedCategory));
    category.onchange = () => {
      const selected = categories.find((subject) => subject.id === category.value);
      onSaveBlock(block, selected ? { subject: selected.id, text: selected.name } : { subject: null });
      titleInput.value = getData().things.find((item) => item.id === currentId)?.text ?? block.text;
      titleBaseline = titleInput.value;
      showName(Boolean(selected));
    };
    categoryRow.append(categoryLabel, category);

    // --- Tareas dentro de este bloque ---
    const tasksSec = el('div', 'block-tasks-sec');
    const seriesRoot = block.seriesId ? data.things.find((x) => x.id === block.seriesId) : block;
    const isRecurring = Boolean(seriesRoot?.repeat);
    const hiddenSubjects = new Set(data.subjects.filter((s) => isSubjectHiddenOn(s, dayKey)).map((s) => s.id));
    const linked = data.things.filter((x) => x.blockId === (block.seriesId || block.id)
      && subtaskAppliesToDay(x, dayKey) && !hiddenSubjects.has(x.subject));
    const pendingLinked = linked.filter((x) => !D.isDone(x, dayKey));
    const doneLinked = linked.filter((x) => D.isDone(x, dayKey));

    const tHead = el('div', 'block-sec-label');
    tHead.append(el('h3', '', 'Tareas en este bloque'));
    if (linked.length) tHead.append(el('span', 'block-task-progress', `${doneLinked.length} de ${linked.length} hechas`));
    tasksSec.append(tHead);

    if (linked.length) {
      const ul = el('ul', 'block-sublist');
      for (const task of [...pendingLinked, ...doneLinked]) {
        const taskDone = D.isDone(task, dayKey);
        const li = el('li', `block-subitem${taskDone ? ' is-done' : ''}`);
        const chk = el('button', 'block-subchk');
        chk.type = 'button';
        chk.innerHTML = CHECK_SVG;
        chk.title = taskDone ? 'Marcar como pendiente' : 'Marcar hecha';
        chk.onclick = () => { onToggleSubtask(task, dayKey); renderContent(); };

        const txtWrap = el('div', 'task-subbody');
        const txtLine = el('div', 'block-subtxt-line');
        txtLine.append(el('span', 'block-subtxt', task.text));
        if (isRecurring) {
          if (task.repeat?.unit === 'weekdays' && task.repeat.days?.length) {
            const label = `Todos los ${WEEKDAY_PLURAL[task.repeat.days[0]] || ''}`.trim();
            txtLine.append(el('span', 'block-subscope-tag', label));
          } else if (task.day == null) {
            txtLine.append(el('span', 'block-subscope-tag', 'Toda la serie'));
          }
        }
        txtWrap.append(txtLine);
        if (task.notes) txtWrap.append(el('div', 'task-notes-body', task.notes));
        const del = el('button', 'block-subdel', '✕');
        del.type = 'button';
        del.title = 'Quitar tarea';
        del.onclick = () => onDeleteSubtask(task, renderContent);

        li.append(chk, txtWrap, del);
        ul.append(li);
      }
      tasksSec.append(ul);
    } else {
      tasksSec.append(el('p', 'block-task-empty', 'Todavía no hay tareas en este bloque.'));
    }

    let scopeChoices = [];
    if (isRecurring) {
      const dow = D.fromYmd(dayKey).getDay();
      const rep = seriesRoot.repeat;
      const isMulti = rep.unit === 'weekdays' && Array.isArray(rep.days) && rep.days.length > 1;
      const isSingle = rep.unit === 'week' || (rep.unit === 'weekdays' && rep.days?.length === 1);
      scopeChoices.push({ id: 'day', label: 'Solo este día' });
      if (isMulti || isSingle) scopeChoices.push({ id: 'weekday', label: `Todos los ${WEEKDAY_PLURAL[dow]}` });
      if (isMulti || rep.unit === 'day') scopeChoices.push({ id: 'all', label: 'Toda la serie' });
      if (!scopeChoices.some((c) => c.id === subtaskScope)) subtaskScope = 'day';
    } else {
      subtaskScope = 'day';
    }

    const addForm = el('form', 'block-subadd');
    subInput = el('input');
    subInput.type = 'text';
    subInput.value = taskDraft;
    subInput.placeholder = 'Añadir tarea…';
    subInput.setAttribute('aria-label', 'Añadir tarea a este bloque');
    const subBtn = el('button', 'task-action', 'Añadir');
    subBtn.type = 'submit';
    subBtn.setAttribute('aria-label', 'Añadir tarea al bloque');
    addForm.append(subInput, subBtn);
    addForm.onsubmit = (ev) => {
      ev.preventDefault();
      const text = subInput.value.trim();
      if (!text) return;
      onAddSubtask(block, text, dayKey, isRecurring ? subtaskScope : 'day');
      subInput.value = '';
      renderContent();
      subInput.focus();
    };
    tasksSec.append(addForm);

    if (scopeChoices.length > 1) {
      const scopeRow = el('div', 'block-subscope-row');
      scopeRow.setAttribute('role', 'group');
      scopeRow.setAttribute('aria-label', 'Alcance de la nueva tarea');
      for (const { id, label } of scopeChoices) {
        const chip = el('button', `block-subscope-chip${subtaskScope === id ? ' active' : ''}`, label);
        chip.type = 'button';
        chip.setAttribute('aria-pressed', String(subtaskScope === id));
        chip.onclick = () => {
          subtaskScope = id;
          for (const btn of scopeRow.children) {
            const on = btn === chip;
            btn.classList.toggle('active', on);
            btn.setAttribute('aria-pressed', String(on));
          }
        };
        scopeRow.append(chip);
      }
      tasksSec.append(scopeRow);
    }

    // --- Tipo y fechas omitidas ---
    const metaSec = el('div', 'block-meta-sec');

    const currentKind = block.kind === 'examen' ? 'examen' : block.kind === 'entrega' ? 'entrega' : 'tarea';
    const kindRow = el('div', 'block-meta-row');
    kindRow.append(el('span', 'block-meta-label', 'Tipo'));
    const kindChips = el('div', 'add-chips');
    kindChips.setAttribute('role', 'group');
    kindChips.setAttribute('aria-label', 'Tipo de bloque');
    for (const [id, label, dot] of [
      ['tarea', 'Normal', 'var(--accent)'],
      ['entrega', 'Prioritario', 'var(--amber)'],
      ['examen', 'Examen', 'var(--lacre)'],
    ]) {
      const b = el('button', `add-chip add-kind-chip kind-${id}${id === currentKind ? ' active' : ''}`);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(id === currentKind));
      const d = el('span', 'task-subject-dot');
      d.style.background = dot;
      b.append(d, document.createTextNode(label));
      b.onclick = () => {
        onSaveBlock(block, { kind: id, ink: block.start != null || id === 'entrega' || id === 'examen' });
        renderContent();
        dialog.querySelector('.block-meta-sec .add-kind-chip.active')?.focus({ preventScroll: true });
      };
      kindChips.append(b);
    }
    kindRow.append(kindChips);
    metaSec.append(categoryRow, kindRow);

    if (block.repeat && block.skippedDates?.length) {
      const manage = el('button', 'task-action block-skipped-dates', `Fechas omitidas (${new Set(block.skippedDates).size})`);
      manage.type = 'button';
      manage.setAttribute('aria-haspopup', 'dialog');
      manage.onclick = () => onManageSkippedDates(block);
      metaSec.append(manage);
    }
    body.append(metaSec);
    body.append(tasksSec);

    const footer = el('footer', 'block-detail-footer');
    const delBtn = el('button', 'add-delete-btn block-action-danger');
    delBtn.type = 'button';
    delBtn.innerHTML = TRASH_SVG;
    delBtn.title = block.repeat ? 'Eliminar fecha o serie' : 'Eliminar bloque';
    delBtn.append(document.createTextNode('Eliminar'));
    delBtn.onclick = () => {
      dialog.close();
      onDeleteBlock(block, currentDay);
    };

    const right = el('div', 'block-detail-actions');
    const editSchedule = el('button', 'add-cancel-btn', 'Horario');
    editSchedule.type = 'button';
    editSchedule.title = 'Editar fecha u hora';
    editSchedule.insertAdjacentHTML('afterbegin', CALENDAR_SVG);
    editSchedule.onclick = () => {
      closeAndCommit();
      onEditSchedule(block);
    };
    const doneBtn = el('button', `add-cancel-btn block-toggle-done${done ? ' is-completed' : ''}`);
    doneBtn.type = 'button';
    doneBtn.innerHTML = CHECK_SVG;
    doneBtn.append(document.createTextNode(done ? 'Hecho' : 'Marcar hecho'));
    doneBtn.onclick = () => {
      onToggleBlockDone(block, dayKey);
      renderContent();
      dialog.querySelector('.block-toggle-done').focus({ preventScroll: true });
    };
    const okBtn = el('button', 'primary-btn block-action-close', 'Listo');
    okBtn.type = 'button';
    okBtn.onclick = closeAndCommit;
    right.append(editSchedule, doneBtn, okBtn);
    footer.append(delBtn, right);
    dialog.append(top, body, footer);
    body.scrollTop = scrollTop;
  }

  document.body.append(dialog);

  return {
    refresh() {
      if (dialog.open) renderContent();
    },
    open(block, day) {
      if (!block?.id) return;
      currentId = block.id;
      currentDay = day || block.day || null;
      titleInput = null;
      subInput = null;
      subtaskScope = 'day';
      renderContent();
      if (!dialog.open) dialog.showModal();
      dialog.querySelector('#blockDetailTitle').focus({ preventScroll: true });
    },
  };
}
