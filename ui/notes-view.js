const DOC_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="8" y1="13" x2="16" y2="13"></line><line x1="8" y1="17" x2="13" y2="17"></line></svg>';
const LIST_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"></rect><line x1="3" y1="10" x2="21" y2="10"></line><line x1="3" y1="15" x2="21" y2="15"></line><line x1="9" y1="10" x2="9" y2="20"></line></svg>';
const BACK_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg>';
const EDIT_SVG = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>';
const TRASH_SVG = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path></svg>';

export const NOTE_COLORS = [
  '#ebd08a', // Ámbar pastel
  '#c97a7a', // Coral suave
  '#7aa8c9', // Azul claro
  '#78b08a', // Verde salvia
  '#a58ad4', // Lila
  '#c284a8', // Rosa malva
  '#6fa8ad', // Turquesa
  '#b5997a', // Arena
];

export function normalizeNoteColor(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().toLowerCase();
  return /^#[0-9a-f]{6}$/.test(trimmed) ? trimmed : null;
}

export function createNoteRecord({ id, title, color = null, icon = 'doc', now = new Date().toISOString() }) {
  return {
    id,
    title: String(title || '').trim(),
    content: '',
    color: normalizeNoteColor(color),
    icon: icon === 'list' ? 'list' : 'doc',
    createdAt: now,
    updatedAt: now,
  };
}

const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
};

function iconMarkup(icon) {
  return icon === 'list' ? LIST_SVG : DOC_SVG;
}

function formatUpdatedDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
}

export function buildNoteColorCapsule({ currentColor, onSelect }) {
  const wrap = el('div', 'settings-color-swatches note-color-capsule');
  wrap.setAttribute('role', 'group');
  wrap.setAttribute('aria-label', 'Color de la nota');

  let selected = normalizeNoteColor(currentColor);
  const presetBtns = new Map();

  const defaultBtn = el('button', 'act-swatch settings-normal-swatch settings-block-default');
  defaultBtn.type = 'button';
  defaultBtn.title = 'Sin color (neutro)';
  defaultBtn.setAttribute('aria-label', 'Sin color (neutro)');
  wrap.append(defaultBtn);

  for (const hex of NOTE_COLORS) {
    const btn = el('button', 'act-swatch settings-normal-swatch');
    btn.type = 'button';
    btn.style.background = hex;
    btn.title = hex;
    btn.setAttribute('aria-label', `Color ${hex}`);
    presetBtns.set(hex.toLowerCase(), btn);
    wrap.append(btn);
  }

  const customInput = el('input', 'act-swatch-custom-input');
  customInput.type = 'color';
  customInput.setAttribute('aria-label', 'Elegir color personalizado');
  const customBtn = el('label', 'act-swatch-custom-btn settings-normal-custom');
  customBtn.title = 'Elegir color personalizado';
  const customPlus = el('span', 'act-swatch-custom-icon', '+');
  customBtn.append(customPlus, customInput);
  wrap.append(customBtn);

  const sync = (next) => {
    selected = normalizeNoteColor(next);
    const isPreset = Boolean(selected && presetBtns.has(selected));
    const isCustom = Boolean(selected && !isPreset);
    defaultBtn.classList.toggle('is-selected', !selected);
    defaultBtn.setAttribute('aria-pressed', String(!selected));
    for (const [hex, btn] of presetBtns) {
      const on = selected === hex;
      btn.classList.toggle('is-selected', on);
      btn.setAttribute('aria-pressed', String(on));
    }
    customBtn.classList.toggle('is-selected', isCustom);
    customBtn.style.background = isCustom ? selected : '';
    customPlus.hidden = isCustom;
    if (selected) customInput.value = selected;
  };

  defaultBtn.onclick = () => {
    sync(null);
    onSelect?.(null);
  };
  for (const [hex, btn] of presetBtns) {
    btn.onclick = () => {
      sync(hex);
      onSelect?.(hex);
    };
  }
  customInput.oninput = () => {
    const val = normalizeNoteColor(customInput.value);
    if (!val) return;
    sync(val);
    onSelect?.(val);
  };

  sync(selected);
  return { element: wrap, sync, getValue: () => selected };
}

export function renderNotesView(container, ctx) {
  if (!container) return;
  const {
    data,
    activeNoteId = null,
    focusBodyOnOpen = false,
    onOpenNote,
    onCloseNote,
    onCreateDialog,
    onEditDialog,
    onUpdateNote,
    onDeleteNote,
  } = ctx;

  const notes = Array.isArray(data?.notes) ? data.notes : [];
  const activeNote = activeNoteId ? notes.find((n) => n.id === activeNoteId) || null : null;

  const wrap = el('div', 'tasks-view notes-view');

  if (activeNote) {
    const topBar = el('header', 'note-editor-bar');

    const backBtn = el('button', 'note-back-btn');
    backBtn.type = 'button';
    backBtn.innerHTML = BACK_SVG;
    backBtn.append(el('span', '', 'Notas'));
    backBtn.onclick = () => onCloseNote?.();

    const tools = el('div', 'note-editor-tools');

    const iconGroup = el('div', 'note-icon-toggle');
    iconGroup.setAttribute('role', 'group');
    iconGroup.setAttribute('aria-label', 'Icono de la nota');
    const docBtn = el('button', `note-icon-choice${activeNote.icon !== 'list' ? ' is-active' : ''}`);
    docBtn.type = 'button';
    docBtn.title = 'Icono de documento';
    docBtn.innerHTML = DOC_SVG;
    const listBtn = el('button', `note-icon-choice${activeNote.icon === 'list' ? ' is-active' : ''}`);
    listBtn.type = 'button';
    listBtn.title = 'Icono de lista o tabla';
    listBtn.innerHTML = LIST_SVG;

    const setIcon = (nextIcon) => {
      if (activeNote.icon === nextIcon) return;
      docBtn.classList.toggle('is-active', nextIcon !== 'list');
      listBtn.classList.toggle('is-active', nextIcon === 'list');
      onUpdateNote?.(activeNote.id, { icon: nextIcon }, { immediate: true });
    };
    docBtn.onclick = () => setIcon('doc');
    listBtn.onclick = () => setIcon('list');
    iconGroup.append(docBtn, listBtn);

    const titleInput = el('input', 'note-editor-title');
    titleInput.type = 'text';
    titleInput.value = activeNote.title;
    titleInput.placeholder = 'Título de la nota';
    titleInput.setAttribute('aria-label', 'Título de la nota');
    if (activeNote.color) titleInput.style.color = activeNote.color;

    const colorCapsule = buildNoteColorCapsule({
      currentColor: activeNote.color,
      onSelect: (hex) => {
        titleInput.style.color = hex || '';
        onUpdateNote?.(activeNote.id, { color: hex }, { immediate: true });
      },
    });

    const delBtn = el('button', 'note-editor-del');
    delBtn.type = 'button';
    delBtn.title = 'Eliminar nota';
    delBtn.setAttribute('aria-label', 'Eliminar nota');
    delBtn.innerHTML = TRASH_SVG;
    delBtn.onclick = () => onDeleteNote?.(activeNote);

    tools.append(iconGroup, colorCapsule.element, delBtn);
    topBar.append(backBtn, tools);

    const canvas = el('div', 'note-editor-canvas');
    const body = el('textarea', 'note-editor-body');
    body.value = activeNote.content || '';
    body.placeholder = 'Escribe aquí tus ideas, listas, apuntes…';
    body.setAttribute('aria-label', 'Contenido de la nota');

    const saveStatus = el('span', 'note-editor-status', 'Guardado automáticamente');

    titleInput.oninput = () => {
      saveStatus.textContent = 'Guardando…';
      onUpdateNote?.(activeNote.id, { title: titleInput.value }, {
        onSaved: () => { saveStatus.textContent = 'Guardado automáticamente'; },
      });
    };
    titleInput.onblur = () => {
      const cleaned = titleInput.value.trim();
      if (!cleaned) {
        titleInput.value = activeNote.title || 'Sin título';
      }
      onUpdateNote?.(activeNote.id, { title: titleInput.value.trim() || 'Sin título' }, {
        immediate: true,
        onSaved: () => { saveStatus.textContent = 'Guardado automáticamente'; },
      });
    };

    body.oninput = () => {
      saveStatus.textContent = 'Guardando…';
      onUpdateNote?.(activeNote.id, { content: body.value }, {
        onSaved: () => { saveStatus.textContent = 'Guardado automáticamente'; },
      });
    };
    body.onblur = () => {
      onUpdateNote?.(activeNote.id, { content: body.value }, {
        immediate: true,
        onSaved: () => { saveStatus.textContent = 'Guardado automáticamente'; },
      });
    };

    const titleWrap = el('div', 'note-editor-title-wrap');
    titleWrap.append(titleInput, saveStatus);

    canvas.append(titleWrap, body);
    wrap.append(topBar, canvas);
    container.replaceChildren(wrap);

    if (focusBodyOnOpen) {
      requestAnimationFrame(() => body.focus());
    }
    return;
  }

  // Vista de índice (lista de notas)
  const header = el('header', 'tasks-header');
  const titleBox = el('div', 'tasks-header-title');
  titleBox.append(
    el('h2', '', 'Notas'),
    el('p', 'tasks-subtitle', 'Tus documentos y listas personales en local.'),
  );
  const addBtn = el('button', 'primary-btn');
  addBtn.type = 'button';
  addBtn.id = 'newNoteBtn';
  addBtn.append(el('span', '', '+'), ' Nueva nota');
  addBtn.onclick = () => onCreateDialog?.();
  header.append(titleBox, addBtn);
  wrap.append(header);

  const card = el('section', 'notes-list-card');
  if (!notes.length) {
    const empty = el('p', 'notes-empty', 'Todavía no tienes notas. Pulsa «+ Nueva nota» para crear tu primer archivo.');
    card.append(empty);
  } else {
    const list = el('div', 'notes-list');
    list.setAttribute('role', 'list');
    for (const note of notes) {
      const row = el('div', 'note-list-row');
      row.setAttribute('role', 'listitem');
      row.dataset.noteId = note.id;

      const openBtn = el('button', 'note-row-open');
      openBtn.type = 'button';
      const iconSpan = el('span', 'note-row-icon');
      iconSpan.innerHTML = iconMarkup(note.icon);
      const titleSpan = el('span', 'note-row-title', note.title || 'Sin título');
      if (note.color) {
        titleSpan.style.color = note.color;
        titleSpan.style.setProperty('--note-underline', note.color);
      }
      openBtn.append(iconSpan, titleSpan);
      openBtn.onclick = () => onOpenNote?.(note.id);

      const actions = el('div', 'note-row-actions');
      const updated = formatUpdatedDate(note.updatedAt || note.createdAt);
      if (updated) actions.append(el('span', 'note-row-date', updated));

      const editBtn = el('button', 'note-row-action');
      editBtn.type = 'button';
      editBtn.title = 'Cambiar nombre o color';
      editBtn.setAttribute('aria-label', `Editar ${note.title}`);
      editBtn.innerHTML = EDIT_SVG;
      editBtn.onclick = (ev) => {
        ev.stopPropagation();
        onEditDialog?.(note);
      };

      const delBtn = el('button', 'note-row-action note-row-del');
      delBtn.type = 'button';
      delBtn.title = 'Eliminar nota';
      delBtn.setAttribute('aria-label', `Eliminar ${note.title}`);
      delBtn.innerHTML = TRASH_SVG;
      delBtn.onclick = (ev) => {
        ev.stopPropagation();
        onDeleteNote?.(note);
      };

      actions.append(editBtn, delBtn);
      row.append(openBtn, actions);
      list.append(row);
    }
    card.append(list);
  }

  wrap.append(card);
  container.replaceChildren(wrap);
}
