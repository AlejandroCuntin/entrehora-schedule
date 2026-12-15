import * as D from './dates.js';
import { isSubjectHiddenOn } from './agenda-overview.js';
import { createDatePicker } from './date-picker.js';

const PALETTE = [
  '#D99B43', '#4E8F74', '#6E75C4', '#C46851', '#4C86B8',
  '#9E5A7B', '#4A8C96', '#8B7355', '#5C9A5E', '#B8524C',
];
const shortDateFmt = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short' });
const formatShortYmd = (day) => (day ? shortDateFmt.format(D.fromYmd(day)) : '');

const el = (tag, cls = '', txt) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (txt != null) e.textContent = txt;
  return e;
};

const TRASH_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path></svg>';

export function renderSubjectsSection(container, { subjects, things = [], today = D.ymd(new Date()), onSave, onToggleActive, onDelete }) {
  const prevHiddenOpen = container.querySelector('.act-hidden-details')?.open ?? false;

  const root = el('div', 'activities-view');

  const activeList = subjects.filter((s) => !isSubjectHiddenOn(s, today));
  const hiddenList = subjects.filter((s) => isSubjectHiddenOn(s, today));

  // --- Cabecera ---
  const header = el('header', 'tasks-header');
  const titleWrap = el('div', 'tasks-header-title');
  titleWrap.append(
    el('h2', '', 'Categorías'),
    el('p', 'tasks-subtitle', 'Define tus categorías con color para usarlas en el horario.'),
  );
  const add = el('button', 'tasks-add-btn', '+ Nueva categoría');
  add.id = 'addCategoryBtn';
  add.type = 'button';
  add.setAttribute('aria-haspopup', 'dialog');
  add.onclick = () => openEditor();
  header.append(titleWrap, add);
  root.append(header);

  document.getElementById('categoryDialog')?.remove();
  const dialog = el('dialog', 'clean-dialog edit-dialog');
  dialog.id = 'categoryDialog';
  dialog.setAttribute('aria-labelledby', 'categoryDialogTitle');
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    dialog.close();
  });
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  const form = el('form', 'clean-dialog-body');
  const title = el('h2', '', 'Nueva categoría');
  title.id = 'categoryDialogTitle';
  const nameLabel = el('label', '', 'Nombre');
  nameLabel.htmlFor = 'categoryName';
  const nameInput = el('input', 'settings-input');
  nameInput.id = 'categoryName';
  nameInput.type = 'text';
  nameInput.required = true;
  nameInput.pattern = '.*\\S.*';
  nameInput.autofocus = true;

  const shortLabel = el('label', '', 'Siglas (opcional)');
  shortLabel.htmlFor = 'categoryShort';
  const shortInput = el('input', 'settings-input');
  shortInput.id = 'categoryShort';
  shortInput.type = 'text';
  shortInput.maxLength = 6;

  const colorField = el('fieldset', 'category-colors');
  colorField.append(el('legend', '', 'Color'));
  const colorTrigger = el('button', 'mobile-color-trigger');
  colorTrigger.type = 'button';
  colorTrigger.setAttribute('aria-expanded', 'false');
  const colorTriggerDot = el('span', 'mobile-color-trigger-dot');
  const colorTriggerLabel = el('span', 'mobile-color-trigger-label', 'Color');
  const colorTriggerChevron = el('span', 'mobile-color-trigger-chevron');
  colorTriggerChevron.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>';
  colorTrigger.append(colorTriggerDot, colorTriggerLabel, colorTriggerChevron);

  const swatches = el('div', 'act-swatches');
  const setColorsOpen = (open) => {
    swatches.classList.toggle('is-open', open);
    colorTrigger.setAttribute('aria-expanded', String(open));
  };
  colorTrigger.onclick = () => setColorsOpen(!swatches.classList.contains('is-open'));

  const swatchBtns = new Map();
  const customColor = el('input', 'act-swatch-custom-input');
  customColor.type = 'color';
  customColor.id = 'categoryColor';
  customColor.setAttribute('aria-label', 'Color personalizado');

  const customBtn = el('label', 'act-swatch-custom-btn');
  customBtn.htmlFor = customColor.id;
  customBtn.title = 'Elegir color personalizado';
  customBtn.setAttribute('aria-label', 'Elegir color personalizado');
  const customPlus = el('span', 'act-swatch-custom-icon', '+');
  customPlus.setAttribute('aria-hidden', 'true');
  customBtn.append(customPlus, customColor);

  const setColor = (hex, closeAfter = false) => {
    customColor.value = hex;
    colorTriggerDot.style.background = hex;
    colorTriggerLabel.textContent = hex.toUpperCase();
    let matchedPalette = false;
    for (const [color, button] of swatchBtns) {
      const selected = color.toLowerCase() === customColor.value;
      if (selected) matchedPalette = true;
      button.classList.toggle('active', selected);
      button.setAttribute('aria-pressed', String(selected));
    }
    const isCustom = !matchedPalette;
    customBtn.classList.toggle('active', isCustom);
    customBtn.style.background = isCustom ? customColor.value : '';
    customPlus.hidden = isCustom;
    if (closeAfter) setColorsOpen(false);
  };
  customColor.oninput = () => setColor(customColor.value);
  for (const hex of PALETTE) {
    const sw = el('button', 'act-swatch');
    sw.type = 'button';
    sw.style.background = hex;
    sw.setAttribute('aria-label', `Color ${hex}`);
    sw.onclick = () => setColor(hex, true);
    swatchBtns.set(hex, sw);
    swatches.append(sw);
  }
  swatches.append(customBtn);
  colorField.append(colorTrigger, swatches);

  const untilLabel = el('label', '', 'Activa hasta (opcional)');
  untilLabel.htmlFor = 'categoryActiveUntil';
  const untilRow = el('div', 'category-until-row');
  const untilClear = el('button', 'add-cancel-btn category-until-clear', 'Sin límite');
  untilClear.type = 'button';
  const untilInput = createDatePicker({
    id: 'categoryActiveUntil',
    className: 'settings-input',
    placeholder: 'Sin fecha límite',
    allowClear: true,
    onChange: () => syncUntilClear(),
  });
  const syncUntilClear = () => { untilClear.hidden = !untilInput.value; };
  untilClear.onclick = () => {
    untilInput.value = '';
    syncUntilClear();
    untilInput.focus();
  };
  untilRow.append(untilInput.trigger, untilClear);
  const untilHint = el('p', 'category-until-hint', 'Conserva tus días anteriores; a partir del día siguiente deja de salir y pasa a Ocultas.');
  dialog.addEventListener('close', () => untilInput.close());

  const footer = el('div', 'clean-dialog-footer');
  const cancel = el('button', 'add-cancel-btn', 'Cancelar');
  cancel.type = 'button';
  cancel.onclick = () => dialog.close();
  const submitBtn = el('button', 'primary-btn', 'Añadir categoría');
  submitBtn.type = 'submit';
  footer.append(cancel, submitBtn);
  form.append(title, nameLabel, nameInput, shortLabel, shortInput, colorField, untilLabel, untilRow, untilHint, footer);
  dialog.append(form);
  document.body.append(dialog);

  function openEditor(category) {
    title.textContent = category ? 'Editar categoría' : 'Nueva categoría';
    submitBtn.textContent = category ? 'Guardar cambios' : 'Añadir categoría';
    nameInput.value = category?.name ?? '';
    const aliases = Array.isArray(category?.short) ? category.short : category?.short ? [category.short] : [];
    shortInput.value = aliases[0] ?? '';
    untilInput.value = category?.activeUntil ?? '';
    syncUntilClear();
    const defaultColor = PALETTE[subjects.length % PALETTE.length];
    setColor(/^#[0-9a-f]{6}$/i.test(category?.color ?? '') ? category.color : defaultColor, true);
    const initialColor = customColor.value;

    form.onsubmit = (event) => {
      event.preventDefault();
      const name = nameInput.value.trim();
      if (!name) {
        nameInput.focus();
        return;
      }
      const short = shortInput.value.trim();
      const nextAliases = short === (aliases[0] ?? '') ? aliases
        : short ? [...new Set([short.toUpperCase(), ...aliases.slice(1)])] : [];
      const color = customColor.value === initialColor ? category?.color ?? initialColor : customColor.value;
      const activeUntil = untilInput.value || null;
      dialog.close();
      onSave(category, { name, short: nextAliases, color, activeUntil });
    };
    dialog.showModal();
  }

  const counts = new Map();
  for (const t of things) {
    if (t.struck || !t.subject) continue;
    if (!counts.has(t.subject)) counts.set(t.subject, { blocks: 0, tasks: 0 });
    const stats = counts.get(t.subject);
    if (t.blockId || (!t.day && !t.repeat && t.kind !== 'entrega' && t.kind !== 'examen')) stats.tasks += 1;
    else if (t.kind !== 'habito') stats.blocks += 1;
  }
  const countStats = (s, isHidden) => {
    const { blocks = 0, tasks = 0 } = counts.get(s.id) || {};
    const bits = [];
    if (isHidden && s.active !== false && s.activeUntil) {
      bits.push(`Finalizó el ${formatShortYmd(s.activeUntil)}`);
    } else {
      if (blocks) bits.push(`${blocks} en horario`);
      if (tasks) bits.push(`${tasks} ${tasks === 1 ? 'tarea' : 'tareas'}`);
      if (!isHidden && s.activeUntil) bits.push(`Hasta ${formatShortYmd(s.activeUntil)}`);
    }
    return bits.length ? bits.join(' · ') : 'Sin sesiones activas';
  };

  const makeRow = (s, isHidden) => {
    const card = el('article', `act-card${isHidden ? ' is-hidden' : ''}`);
    card.dataset.subjectId = s.id;
    card.tabIndex = -1;
    card.style.setProperty('--act-color', s.color || '#4C86B8');

    const swatch = el('span', 'act-color-indicator');
    swatch.style.background = s.color || '#4C86B8';

    const body = el('div', 'act-body');
    const titleLine = el('div', 'act-name-line');
    titleLine.append(el('span', 'act-name', s.name));
    if (s.short?.[0]) titleLine.append(el('span', 'act-code', s.short[0]));
    body.append(titleLine);

    const meta = el('span', 'act-meta-right', countStats(s, isHidden));

    const actions = el('div', 'act-actions');
    const edit = el('button', 'task-action act-edit-btn', 'Editar');
    edit.type = 'button';
    edit.setAttribute('aria-label', `Editar «${s.name}»`);
    edit.setAttribute('aria-haspopup', 'dialog');
    edit.onclick = () => openEditor(s);
    const toggleBtn = el('button', 'task-action', isHidden ? 'Activar' : 'Ocultar');
    toggleBtn.type = 'button';
    toggleBtn.onclick = () => onToggleActive(s.id);

    const delBtn = el('button', 'trash-icon-btn');
    delBtn.type = 'button';
    delBtn.title = `Eliminar «${s.name}»`;
    delBtn.setAttribute('aria-label', delBtn.title);
    delBtn.innerHTML = TRASH_SVG;
    delBtn.onclick = () => onDelete(s);

    actions.append(edit, toggleBtn, delBtn);
    card.append(swatch, body, meta, actions);
    return card;
  };

  // --- Categorías activas ---
  const secActive = el('section', 'tasks-section');
  const activeHead = el('div', 'tasks-section-head');
  activeHead.append(el('h3', '', 'Activas'));
  if (activeList.length) activeHead.append(el('span', 'tasks-count', String(activeList.length)));
  secActive.append(activeHead);

  if (!activeList.length) {
    secActive.append(el('p', 'tasks-empty', 'No tienes categorías activas. Añade una o reactiva alguna oculta.'));
  } else {
    const list = el('div', 'act-list-table');
    for (const s of activeList) list.append(makeRow(s, false));
    secActive.append(list);
  }
  root.append(secActive);

  // --- Categorías ocultas ---
  if (hiddenList.length) {
    const details = el('details', 'tasks-section act-hidden-details');
    if (prevHiddenOpen) details.open = true;
    const summary = el('summary', 'tasks-completed-summary');
    summary.append(el('span', '', 'Archivadas / Ocultas'), el('span', 'tasks-count', String(hiddenList.length)));
    details.append(summary);

    const list = el('div', 'act-list-table');
    const populate = () => {
      if (details.open && !list.childElementCount) {
        for (const s of hiddenList) list.append(makeRow(s, true));
      }
    };
    details.addEventListener('toggle', populate);
    populate();
    details.append(list);
    root.append(details);
  }

  container.replaceChildren(root);
}
