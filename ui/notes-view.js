const BACK_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg>';
const TRASH_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path></svg>';
const CHECK_BOX_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"></rect><polyline points="8.5 12.5 11 15 16 9.5"></polyline></svg>';
const HEADING_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4v16"></path><path d="M18 4v16"></path><path d="M6 12h12"></path></svg>';
const BULLET_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="9" y1="6" x2="20" y2="6"></line><line x1="9" y1="12" x2="20" y2="12"></line><line x1="9" y1="18" x2="20" y2="18"></line><circle cx="4.5" cy="6" r="1.2" fill="currentColor" stroke="none"></circle><circle cx="4.5" cy="12" r="1.2" fill="currentColor" stroke="none"></circle><circle cx="4.5" cy="18" r="1.2" fill="currentColor" stroke="none"></circle></svg>';
const DIVIDER_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><line x1="3" y1="12" x2="21" y2="12"></line></svg>';
const TABLE_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"></rect><line x1="3" y1="10" x2="21" y2="10"></line><line x1="3" y1="15" x2="21" y2="15"></line><line x1="9" y1="4" x2="9" y2="20"></line><line x1="15" y1="4" x2="15" y2="20"></line></svg>';
const COPY_SVG = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>';
const TICK_SVG = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>';

export const NOTE_TYPES = [
  {
    id: 'doc',
    label: 'Nota',
    svg: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="8" y1="13" x2="16" y2="13"></line><line x1="8" y1="17" x2="13" y2="17"></line></svg>',
  },
  {
    id: 'list',
    label: 'Lista',
    svg: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="9" y1="6" x2="20" y2="6"></line><line x1="9" y1="12" x2="20" y2="12"></line><line x1="9" y1="18" x2="20" y2="18"></line><polyline points="3.5 6 4.8 7.3 7 4.8"></polyline><polyline points="3.5 12 4.8 13.3 7 10.8"></polyline><polyline points="3.5 18 4.8 19.3 7 16.8"></polyline></svg>',
  },
  {
    id: 'goals',
    label: 'Objetivos',
    svg: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><circle cx="12" cy="12" r="5"></circle><circle cx="12" cy="12" r="1.5" fill="currentColor"></circle></svg>',
  },
  {
    id: 'movies',
    label: 'Películas',
    svg: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="4.5" width="19" height="15" rx="3"></rect><polygon points="10 9 15.5 12 10 15 10 9"></polygon></svg>',
  },
  {
    id: 'gym',
    label: 'Deporte',
    svg: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 6.5v11"></path><path d="M17.5 6.5v11"></path><path d="M3 9v6"></path><path d="M21 9v6"></path><line x1="6.5" y1="12" x2="17.5" y2="12"></line></svg>',
  },
  {
    id: 'food',
    label: 'Comida',
    svg: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 3v7a3 3 0 0 0 6 0V3"></path><line x1="7" y1="3" x2="7" y2="21"></line><path d="M15 3v18"></path><path d="M15 3a4 4 0 0 1 4 4v5h-4"></path></svg>',
  },
  {
    id: 'shopping',
    label: 'Compras',
    svg: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 7h12l-1 13H7L6 7z"></path><path d="M9 7V6a3 3 0 0 1 6 0v1"></path></svg>',
  },
  {
    id: 'study',
    label: 'Estudio',
    svg: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 3 2 8.5 12 14 22 8.5 12 3"></polygon><path d="M6 11v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"></path></svg>',
  },
  {
    id: 'work',
    label: 'Proyecto',
    svg: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"></path></svg>',
  },
  {
    id: 'ideas',
    label: 'Ideas',
    svg: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6"></path><path d="M10 22h4"></path><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2h6c0-.8.4-1.5 1-2A7 7 0 0 0 12 2z"></path></svg>',
  },
  {
    id: 'books',
    label: 'Lectura',
    svg: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H2V4z"></path><path d="M22 4h-7a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h8V4z"></path></svg>',
  },
  {
    id: 'travel',
    label: 'Viajes',
    svg: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 1 1 13 0c0 5.4-6.5 11-6.5 11z"></path><circle cx="12" cy="10" r="2.2"></circle></svg>',
  },
];

const NOTE_TYPE_MAP = new Map(NOTE_TYPES.map((t) => [t.id, t]));

export function getNoteType(id) {
  return NOTE_TYPE_MAP.get(id) || NOTE_TYPES[0];
}

export function normalizeNoteType(id) {
  return NOTE_TYPE_MAP.has(id) ? id : 'doc';
}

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
    icon: normalizeNoteType(icon),
    createdAt: now,
    updatedAt: now,
  };
}

const TODO_LINE_RE = /^-\s*\[([ xX])\]\s?(.*)$/;
const HEADING_LINE_RE = /^#{1,3}\s+(.*)$/;
const BULLET_LINE_RE = /^[-*]\s+(.*)$/;
const DIVIDER_LINE_RE = /^-{3,}$/;
const TABLE_ROW_RE = /^\|.*\|$/;
const TABLE_SEP_RE = /^\|(?:\s*:?-{2,}:?\s*\|)+$/;

const TODO_SHORTCUT_RE = /^(?:-\s*)?\[\s?\]\s(.*)$/;
const HEADING_SHORTCUT_RE = /^#{1,3}\s(.*)$/;
const BULLET_SHORTCUT_RE = /^[-*]\s(.*)$/;

function splitTableRow(line) {
  const inner = line.trim().slice(1, -1);
  const cells = [];
  let current = '';
  for (let i = 0; i < inner.length; i += 1) {
    if (inner[i] === '\\' && inner[i + 1] === '|') {
      current += '|';
      i += 1;
    } else if (inner[i] === '|') {
      cells.push(current.trim().replace(/<br\s*\/?>/gi, '\n'));
      current = '';
    } else {
      current += inner[i];
    }
  }
  cells.push(current.trim().replace(/<br\s*\/?>/gi, '\n'));
  return cells;
}

function escapeTableCell(value) {
  return String(value ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, '<br>');
}

export function parseNoteLines(content) {
  const raw = String(content ?? '');
  if (!raw) return [{ type: 'text', checked: false, text: '' }];
  const rawLines = raw.split(/\r?\n/);
  const result = [];
  for (let i = 0; i < rawLines.length; i += 1) {
    const line = rawLines[i];
    if (TABLE_ROW_RE.test(line.trim())) {
      const rows = [];
      let j = i;
      while (j < rawLines.length && TABLE_ROW_RE.test(rawLines[j].trim())) {
        const trimmed = rawLines[j].trim();
        if (!TABLE_SEP_RE.test(trimmed)) {
          rows.push(splitTableRow(trimmed));
        }
        j += 1;
      }
      if (rows.length) {
        const cols = Math.max(1, ...rows.map((r) => r.length));
        const normalized = rows.map((r) => {
          const copy = r.slice(0, cols);
          while (copy.length < cols) copy.push('');
          return copy;
        });
        result.push({ type: 'table', rows: normalized });
        i = j - 1;
        continue;
      }
    }
    const todo = TODO_LINE_RE.exec(line);
    if (todo) { result.push({ type: 'todo', checked: todo[1].toLowerCase() === 'x', text: todo[2] }); continue; }
    if (DIVIDER_LINE_RE.test(line.trim())) { result.push({ type: 'divider', checked: false, text: '' }); continue; }
    const heading = HEADING_LINE_RE.exec(line);
    if (heading) { result.push({ type: 'heading', checked: false, text: heading[1] }); continue; }
    const bullet = BULLET_LINE_RE.exec(line);
    if (bullet) { result.push({ type: 'bullet', checked: false, text: bullet[1] }); continue; }
    result.push({ type: 'text', checked: false, text: line });
  }
  return result.length ? result : [{ type: 'text', checked: false, text: '' }];
}

export function serializeNoteLines(lines) {
  if (!Array.isArray(lines) || !lines.length) return '';
  return lines.map((line) => {
    if (line.type === 'table') {
      const rows = Array.isArray(line.rows) && line.rows.length ? line.rows : [['', '']];
      const cols = Math.max(1, ...rows.map((r) => r.length));
      const padRow = (r) => Array.from({ length: cols }, (_, c) => escapeTableCell(r[c] ?? ''));
      const header = `| ${padRow(rows[0]).join(' | ')} |`;
      const sep = `| ${Array.from({ length: cols }, () => '---').join(' | ')} |`;
      const body = rows.slice(1).map((r) => `| ${padRow(r).join(' | ')} |`);
      return [header, sep, ...body].join('\n');
    }
    if (line.type === 'todo') return `- [${line.checked ? 'x' : ' '}] ${line.text ?? ''}`;
    if (line.type === 'heading') return `## ${line.text ?? ''}`;
    if (line.type === 'bullet') return `- ${line.text ?? ''}`;
    if (line.type === 'divider') return '---';
    return String(line.text ?? '');
  }).join('\n');
}

const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
};

function iconMarkup(icon) {
  return getNoteType(icon).svg;
}

export function buildNoteTypeGrid({ currentType = 'doc', onSelect }) {
  const frag = document.createDocumentFragment();
  let selected = normalizeNoteType(currentType);
  const btns = new Map();

  const triggerBtn = el('button', 'note-type-mobile-trigger');
  triggerBtn.type = 'button';
  triggerBtn.setAttribute('aria-expanded', 'false');
  const triggerIcon = el('span', 'note-type-chip-icon');
  const triggerLabel = el('span', 'note-type-mobile-label');
  const triggerChevron = el('span', 'note-type-mobile-chevron');
  triggerChevron.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>';
  triggerBtn.append(triggerIcon, triggerLabel, triggerChevron);

  const listWrap = el('div', 'note-type-grid-list');

  const setOpen = (open) => {
    listWrap.classList.toggle('is-open', open);
    triggerBtn.setAttribute('aria-expanded', String(open));
  };

  triggerBtn.onclick = () => {
    setOpen(!listWrap.classList.contains('is-open'));
  };

  const sync = (next) => {
    selected = normalizeNoteType(next);
    const activeType = getNoteType(selected);
    triggerIcon.innerHTML = activeType.svg;
    triggerLabel.textContent = activeType.label;
    setOpen(false);
    for (const [id, btn] of btns) {
      const on = id === selected;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', String(on));
    }
  };

  for (const type of NOTE_TYPES) {
    const btn = el('button', 'note-type-chip');
    btn.type = 'button';
    btn.dataset.noteIcon = type.id;
    const iconEl = el('span', 'note-type-chip-icon');
    iconEl.innerHTML = type.svg;
    btn.append(iconEl, el('span', '', type.label));
    btn.onclick = () => {
      sync(type.id);
      onSelect?.(type.id);
    };
    btns.set(type.id, btn);
    listWrap.append(btn);
  }

  frag.append(triggerBtn, listWrap);
  sync(selected);
  return { fragment: frag, sync, getValue: () => selected };
}

function formatUpdatedDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
}

function autoResizeLine(textarea) {
  textarea.style.height = 'auto';
  textarea.style.height = `${textarea.scrollHeight}px`;
}

export function buildNoteColorCapsule({ currentColor, onSelect }) {
  const outer = el('div', 'note-color-dropdown');

  const trigger = el('button', 'mobile-color-trigger note-color-mobile-trigger');
  trigger.type = 'button';
  trigger.setAttribute('aria-expanded', 'false');
  const triggerDot = el('span', 'mobile-color-trigger-dot');
  const triggerLabel = el('span', 'mobile-color-trigger-label', 'Sin color');
  const triggerChevron = el('span', 'mobile-color-trigger-chevron');
  triggerChevron.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>';
  trigger.append(triggerDot, triggerLabel, triggerChevron);

  const wrap = el('div', 'settings-color-swatches note-color-capsule');
  wrap.setAttribute('role', 'group');
  wrap.setAttribute('aria-label', 'Color de la nota');

  const setOpen = (open) => {
    wrap.classList.toggle('is-open', open);
    trigger.setAttribute('aria-expanded', String(open));
  };
  trigger.onclick = () => setOpen(!wrap.classList.contains('is-open'));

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
    triggerDot.style.background = selected || '';
    triggerDot.classList.toggle('is-empty', !selected);
    triggerLabel.textContent = selected ? selected.toUpperCase() : 'Sin color';
    setOpen(false);
    const isPreset = Boolean(selected && presetBtns.has(selected));
    const isCustom = Boolean(selected && !isPreset);
    defaultBtn.classList.toggle('active', !selected);
    defaultBtn.classList.toggle('is-selected', !selected);
    defaultBtn.setAttribute('aria-pressed', String(!selected));
    for (const [hex, btn] of presetBtns) {
      const on = selected === hex;
      btn.classList.toggle('active', on);
      btn.classList.toggle('is-selected', on);
      btn.setAttribute('aria-pressed', String(on));
    }
    customBtn.classList.toggle('active', isCustom);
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

  outer.append(trigger, wrap);
  sync(selected);
  return { element: outer, sync, getValue: () => selected };
}

export function renderNotesView(container, ctx) {
  if (!container) return;
  const {
    data,
    activeNoteId = null,
    focusBodyOnOpen = false,
    shortcuts = null,
    onOpenNote,
    onCloseNote,
    onCreateDialog,
    onUpdateNote,
    onDeleteNote,
  } = ctx;

  if (container._noteUndoCleanup) {
    container._noteUndoCleanup();
    container._noteUndoCleanup = null;
  }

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

    const mobileOptsBtn = el('button', 'note-mobile-options-btn');
    mobileOptsBtn.type = 'button';
    mobileOptsBtn.setAttribute('aria-expanded', 'false');
    mobileOptsBtn.append(el('span', '', 'Opciones'));
    const mobileOptsChevron = el('span', 'note-mobile-options-chevron');
    mobileOptsChevron.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>';
    mobileOptsBtn.append(mobileOptsChevron);
    mobileOptsBtn.onclick = () => {
      const open = topBar.classList.toggle('is-tools-open');
      mobileOptsBtn.setAttribute('aria-expanded', String(open));
    };

    const formatGroup = el('div', 'note-format-group');
    formatGroup.setAttribute('role', 'toolbar');
    formatGroup.setAttribute('aria-label', 'Formato de texto');

    const makeFormatBtn = (svg, label, title) => {
      const btn = el('button', 'note-format-btn');
      btn.type = 'button';
      btn.title = title;
      btn.innerHTML = svg;
      btn.append(el('span', '', label));
      btn.onmousedown = (ev) => ev.preventDefault();
      return btn;
    };

    const headingBtn = makeFormatBtn(HEADING_SVG, 'Sección', 'Título de sección (también ## + espacio)');
    const bulletBtn = makeFormatBtn(BULLET_SVG, 'Lista', 'Lista con viñetas (también - + espacio)');
    const checkBtnTool = makeFormatBtn(CHECK_BOX_SVG, 'Casilla', 'Casilla de verificación (también [] + espacio)');
    const dividerBtn = makeFormatBtn(DIVIDER_SVG, 'Separador', 'Insertar línea separadora');

    const tableWrapBtn = el('div', 'note-table-picker-wrap');
    const tableBtn = makeFormatBtn(TABLE_SVG, 'Tabla', 'Insertar tabla (arrastra para elegir filas y columnas)');
    tableBtn.setAttribute('aria-haspopup', 'dialog');
    tableBtn.setAttribute('aria-expanded', 'false');

    const tablePicker = el('div', 'note-table-picker');
    tablePicker.hidden = true;
    const TABLE_MAX_ROWS = 6;
    const TABLE_MAX_COLS = 6;
    let pickRows = 2;
    let pickCols = 2;
    let isDraggingGrid = false;

    const pickerGrid = el('div', 'note-table-grid');
    const pickerCells = [];
    const pickerLabel = el('div', 'note-table-picker-label', '2 × 2');

    const updateGridHighlight = (r, c) => {
      pickRows = r;
      pickCols = c;
      pickerLabel.textContent = `${r} × ${c}`;
      for (const cell of pickerCells) {
        const active = Number(cell.dataset.r) <= r && Number(cell.dataset.c) <= c;
        cell.classList.toggle('is-active', active);
      }
    };

    const closeTablePicker = () => {
      tablePicker.hidden = true;
      isDraggingGrid = false;
      tableBtn.setAttribute('aria-expanded', 'false');
    };

    let onInsertTable = null;
    const commitTablePick = (r, c) => {
      if (tablePicker.hidden) return;
      closeTablePicker();
      onInsertTable?.(r, c);
    };

    for (let r = 1; r <= TABLE_MAX_ROWS; r += 1) {
      for (let c = 1; c <= TABLE_MAX_COLS; c += 1) {
        const cell = el('button', 'note-table-cell-opt');
        cell.type = 'button';
        cell.dataset.r = String(r);
        cell.dataset.c = String(c);
        cell.setAttribute('aria-label', `Tabla de ${r} filas por ${c} columnas`);
        cell.onmouseenter = () => updateGridHighlight(r, c);
        cell.onmousedown = (ev) => {
          ev.preventDefault();
          isDraggingGrid = true;
          updateGridHighlight(r, c);
        };
        cell.onmouseup = (ev) => {
          ev.preventDefault();
          if (isDraggingGrid) commitTablePick(r, c);
        };
        cell.onclick = (ev) => {
          ev.stopPropagation();
          commitTablePick(r, c);
        };
        pickerCells.push(cell);
        pickerGrid.append(cell);
      }
    }
    updateGridHighlight(2, 2);
    tablePicker.append(pickerGrid, pickerLabel);

    tableBtn.onclick = (ev) => {
      ev.stopPropagation();
      const willOpen = tablePicker.hidden;
      tablePicker.hidden = !willOpen;
      tableBtn.setAttribute('aria-expanded', String(willOpen));
      if (willOpen) {
        updateGridHighlight(2, 2);
        const onOutside = (e) => {
          if (!tableWrapBtn.contains(e.target)) {
            closeTablePicker();
            document.removeEventListener('click', onOutside, true);
          }
        };
        document.addEventListener('click', onOutside, true);
      }
    };
    tableWrapBtn.append(tableBtn, tablePicker);

    formatGroup.append(headingBtn, bulletBtn, checkBtnTool, tableWrapBtn, dividerBtn);

    const tools = el('div', 'note-editor-tools');

    const copyBtn = el('button', 'note-editor-icon-btn');
    copyBtn.type = 'button';
    copyBtn.title = 'Copiar texto de la nota';
    copyBtn.setAttribute('aria-label', 'Copiar texto de la nota');
    copyBtn.innerHTML = COPY_SVG;

    const typeWrap = el('div', 'note-type-dropdown-wrap');
    const curType = getNoteType(activeNote.icon);
    const typeBtn = el('button', 'note-type-picker');
    typeBtn.type = 'button';
    typeBtn.title = 'Cambiar tipo e icono de la nota';
    typeBtn.setAttribute('aria-haspopup', 'listbox');
    typeBtn.setAttribute('aria-expanded', 'false');
    const typePreview = el('span', 'note-type-picker-icon');
    typePreview.innerHTML = curType.svg;
    const typeLabel = el('span', 'note-type-picker-label', curType.label);
    const typeChevron = el('span', 'note-type-picker-chevron');
    typeChevron.innerHTML = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>';
    typeBtn.append(typePreview, typeLabel, typeChevron);

    const typeMenu = el('div', 'note-type-menu');
    typeMenu.setAttribute('role', 'listbox');
    typeMenu.hidden = true;

    const closeTypeMenu = () => {
      typeMenu.hidden = true;
      typeBtn.setAttribute('aria-expanded', 'false');
    };

    const optionBtns = new Map();
    const syncTypeMenu = (selectedId) => {
      const next = getNoteType(selectedId);
      typePreview.innerHTML = next.svg;
      typeLabel.textContent = next.label;
      for (const [id, btn] of optionBtns) {
        const on = id === next.id;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-selected', String(on));
      }
    };

    for (const t of NOTE_TYPES) {
      const opt = el('button', 'note-type-menu-item');
      opt.type = 'button';
      opt.setAttribute('role', 'option');
      const optIcon = el('span', 'note-type-menu-icon');
      optIcon.innerHTML = t.svg;
      opt.append(optIcon, el('span', '', t.label));
      opt.onclick = (ev) => {
        ev.stopPropagation();
        syncTypeMenu(t.id);
        closeTypeMenu();
        onUpdateNote?.(activeNote.id, { icon: t.id }, { immediate: true });
      };
      optionBtns.set(t.id, opt);
      typeMenu.append(opt);
    }
    syncTypeMenu(curType.id);

    typeBtn.onclick = (ev) => {
      ev.stopPropagation();
      const willOpen = typeMenu.hidden;
      typeMenu.hidden = !willOpen;
      typeBtn.setAttribute('aria-expanded', String(willOpen));
      if (willOpen) {
        const onOutside = (e) => {
          if (!typeWrap.contains(e.target)) {
            closeTypeMenu();
            document.removeEventListener('click', onOutside, true);
          }
        };
        document.addEventListener('click', onOutside, true);
      }
    };

    typeWrap.append(typeBtn, typeMenu);

    const canvas = el('div', 'note-editor-canvas');
    if (activeNote.color) canvas.style.setProperty('--note-accent', activeNote.color);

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
        if (hex) canvas.style.setProperty('--note-accent', hex);
        else canvas.style.removeProperty('--note-accent');
        onUpdateNote?.(activeNote.id, { color: hex }, { immediate: true });
      },
    });

    const delBtn = el('button', 'note-editor-del');
    delBtn.type = 'button';
    delBtn.title = 'Eliminar nota';
    delBtn.setAttribute('aria-label', 'Eliminar nota');
    delBtn.innerHTML = TRASH_SVG;
    delBtn.onclick = () => onDeleteNote?.(activeNote);

    tools.append(copyBtn, typeWrap, colorCapsule.element, delBtn);
    topBar.append(backBtn, mobileOptsBtn, formatGroup, tools);

    const saveStatus = el('span', 'note-editor-status', 'Guardado automáticamente');

    titleInput.oninput = () => {
      recordUndoSnapshot({ typing: true });
      saveStatus.textContent = 'Guardando…';
      onUpdateNote?.(activeNote.id, { title: titleInput.value }, {
        onSaved: () => { saveStatus.textContent = 'Guardado automáticamente'; },
      });
    };
    titleInput.onblur = () => {
      const cleaned = titleInput.value.trim();
      if (!cleaned) titleInput.value = activeNote.title || 'Sin título';
      onUpdateNote?.(activeNote.id, { title: titleInput.value.trim() || 'Sin título' }, {
        immediate: true,
        onSaved: () => { saveStatus.textContent = 'Guardado automáticamente'; },
      });
    };

    const titleWrap = el('div', 'note-editor-title-wrap');
    titleWrap.append(titleInput, saveStatus);

    let lines = parseNoteLines(activeNote.content);
    const linesHost = el('div', 'note-lines');
    let focusedIndex = -1;
    let dragAnchorIdx = null;
    const selectedLines = new Set();

    const syncSelectedClasses = () => {
      [...linesHost.children].forEach((child, i) => {
        child.classList.toggle('is-selected', selectedLines.has(i));
      });
    };

    const clearMultiSelection = () => {
      if (!selectedLines.size) return;
      selectedLines.clear();
      syncSelectedClasses();
    };

    const getSelectedIndices = () => [...selectedLines].sort((a, b) => a - b);

    const onGlobalMouseUp = () => {
      dragAnchorIdx = null;
    };
    window.addEventListener('mouseup', onGlobalMouseUp);

    const noteUndo = [];
    const noteRedo = [];
    let lastCommitted = { title: titleInput.value, content: serializeNoteLines(lines) };
    let lastTypingPush = 0;

    const recordUndoSnapshot = ({ typing = false } = {}) => {
      const current = { title: titleInput.value, content: serializeNoteLines(lines) };
      if (current.title === lastCommitted.title && current.content === lastCommitted.content) return;
      const nowMs = Date.now();
      if (!typing || nowMs - lastTypingPush > 600) {
        noteUndo.push(lastCommitted);
        if (noteUndo.length > 60) noteUndo.shift();
        noteRedo.length = 0;
        lastTypingPush = typing ? nowMs : 0;
      } else {
        lastTypingPush = nowMs;
      }
      lastCommitted = current;
    };

    const persistLines = (immediate = false) => {
      recordUndoSnapshot({ typing: !immediate });
      saveStatus.textContent = 'Guardando…';
      onUpdateNote?.(activeNote.id, { content: serializeNoteLines(lines) }, {
        immediate,
        onSaved: () => { saveStatus.textContent = 'Guardado automáticamente'; },
      });
    };

    const applyHistorySnapshot = (snap, label) => {
      titleInput.value = snap.title;
      lines = parseNoteLines(snap.content);
      lastCommitted = { ...snap };
      lastTypingPush = 0;
      onUpdateNote?.(activeNote.id, { title: snap.title, content: snap.content }, { immediate: true });
      renderLines(Math.min(Math.max(0, focusedIndex), Math.max(0, lines.length - 1)), 'end');
      saveStatus.textContent = label;
      setTimeout(() => {
        if (saveStatus.textContent === label) saveStatus.textContent = 'Guardado automáticamente';
      }, 1400);
    };

    const onNoteKeydown = (ev) => {
      if (container.hidden || !wrap.isConnected || document.querySelector('dialog[open]')) return;
      if (selectedLines.size) {
        if (ev.key === 'Escape') {
          ev.preventDefault();
          clearMultiSelection();
          return;
        }
        if (ev.key === 'Backspace' || ev.key === 'Delete') {
          ev.preventDefault();
          const idxs = getSelectedIndices();
          const first = idxs[0];
          for (let k = idxs.length - 1; k >= 0; k -= 1) lines.splice(idxs[k], 1);
          if (!lines.length) lines.push({ type: 'text', checked: false, text: '' });
          clearMultiSelection();
          persistLines(true);
          renderLines(Math.min(first, lines.length - 1), 0);
          return;
        }
        if ((ev.ctrlKey || ev.metaKey) && !ev.altKey) {
          const key = ev.key.toLowerCase();
          if (key === 'c' || key === 'x') {
            ev.preventDefault();
            ev.stopPropagation();
            const idxs = getSelectedIndices();
            const copied = idxs.map((i) => {
              const item = lines[i];
              if (!item) return '';
              if (item.type === 'table') return serializeNoteLines([item]);
              if (item.type === 'divider') return '---';
              return item.text ?? '';
            }).join('\n');
            void navigator.clipboard.writeText(copied).catch(() => {});
            if (key === 'x') {
              const first = idxs[0];
              for (let k = idxs.length - 1; k >= 0; k -= 1) lines.splice(idxs[k], 1);
              if (!lines.length) lines.push({ type: 'text', checked: false, text: '' });
              clearMultiSelection();
              persistLines(true);
              renderLines(Math.min(first, lines.length - 1), 0);
            } else {
              saveStatus.textContent = `${idxs.length} líneas copiadas`;
              setTimeout(() => {
                if (saveStatus.textContent.endsWith('copiadas')) saveStatus.textContent = 'Guardado automáticamente';
              }, 1400);
            }
            return;
          }
        }
      }
      if (shortcuts?.undo === false) return;
      if (!(ev.ctrlKey || ev.metaKey) || ev.altKey) return;
      const key = ev.key.toLowerCase();
      if (key === 'z' && !ev.shiftKey) {
        if (!noteUndo.length) return;
        ev.preventDefault();
        ev.stopPropagation();
        clearMultiSelection();
        const prev = noteUndo.pop();
        noteRedo.push({ title: titleInput.value, content: serializeNoteLines(lines) });
        applyHistorySnapshot(prev, 'Deshecho');
      } else if (key === 'y' || (key === 'z' && ev.shiftKey)) {
        if (!noteRedo.length) return;
        ev.preventDefault();
        ev.stopPropagation();
        clearMultiSelection();
        const next = noteRedo.pop();
        noteUndo.push({ title: titleInput.value, content: serializeNoteLines(lines) });
        applyHistorySnapshot(next, 'Rehecho');
      }
    };
    window.addEventListener('keydown', onNoteKeydown, true);
    container._noteUndoCleanup = () => {
      window.removeEventListener('keydown', onNoteKeydown, true);
      window.removeEventListener('mouseup', onGlobalMouseUp);
    };

    copyBtn.onclick = async () => {
      const textToCopy = [titleInput.value.trim(), serializeNoteLines(lines)].filter(Boolean).join('\n\n');
      try {
        await navigator.clipboard.writeText(textToCopy);
        copyBtn.innerHTML = TICK_SVG;
        saveStatus.textContent = 'Copiado al portapapeles';
        setTimeout(() => {
          copyBtn.innerHTML = COPY_SVG;
          saveStatus.textContent = 'Guardado automáticamente';
        }, 1600);
      } catch {
        saveStatus.textContent = 'No se pudo copiar';
      }
    };

    const focusLine = (index, caret = 'end') => {
      let targetIdx = index;
      while (targetIdx >= 0 && targetIdx < lines.length && (lines[targetIdx].type === 'divider' || lines[targetIdx].type === 'table')) {
        targetIdx += index < focusedIndex ? -1 : 1;
      }
      const target = linesHost.children[targetIdx]?.querySelector('.note-line-input');
      if (!target) return;
      target.focus();
      const pos = caret === 'end' ? target.value.length : Math.min(caret, target.value.length);
      target.setSelectionRange(pos, pos);
    };

    const renderLines = (focusIdx = null, caret = 'end', focusTableCell = null) => {
      if (!lines.length) lines.push({ type: 'text', checked: false, text: '' });
      linesHost.replaceChildren();

      lines.forEach((line, idx) => {
        if (line.type === 'table') {
          const tableCard = el('div', 'note-table-wrap');
          const tableEl = el('table', 'note-table');
          const tbody = el('tbody');

          line.rows.forEach((rowCells, rIdx) => {
            const tr = el('tr', rIdx === 0 ? 'note-table-head-row' : '');
            rowCells.forEach((cellVal, cIdx) => {
              const td = el(rIdx === 0 ? 'th' : 'td', 'note-table-cell');
              const ta = el('textarea', 'note-table-cell-input');
              ta.rows = 1;
              ta.value = cellVal;
              ta.placeholder = rIdx === 0 ? `Columna ${cIdx + 1}` : '…';
              ta.dataset.tr = String(rIdx);
              ta.dataset.tc = String(cIdx);
              ta.onfocus = () => { focusedIndex = idx; };
              ta.oninput = () => {
                line.rows[rIdx][cIdx] = ta.value;
                autoResizeLine(ta);
                persistLines(false);
              };
              ta.onblur = () => persistLines(true);
              td.append(ta);
              tr.append(td);
            });
            tbody.append(tr);
          });
          tableEl.append(tbody);

          const actions = el('div', 'note-table-actions');
          const addRowBtn = el('button', 'note-table-act-btn', '+ Fila');
          addRowBtn.type = 'button';
          addRowBtn.onclick = () => {
            const cols = line.rows[0]?.length || 2;
            line.rows.push(Array.from({ length: cols }, () => ''));
            persistLines(true);
            renderLines(null, 'end', { lineIdx: idx, r: line.rows.length - 1, c: 0 });
          };
          const addColBtn = el('button', 'note-table-act-btn', '+ Columna');
          addColBtn.type = 'button';
          addColBtn.onclick = () => {
            for (const r of line.rows) r.push('');
            persistLines(true);
            renderLines(null, 'end', { lineIdx: idx, r: 0, c: line.rows[0].length - 1 });
          };
          actions.append(addRowBtn, addColBtn);

          if (line.rows.length > 1) {
            const rmRowBtn = el('button', 'note-table-act-btn', '− Fila');
            rmRowBtn.type = 'button';
            rmRowBtn.onclick = () => {
              line.rows.pop();
              persistLines(true);
              renderLines(null);
            };
            actions.append(rmRowBtn);
          }
          if ((line.rows[0]?.length || 0) > 1) {
            const rmColBtn = el('button', 'note-table-act-btn', '− Col');
            rmColBtn.type = 'button';
            rmColBtn.onclick = () => {
              for (const r of line.rows) r.pop();
              persistLines(true);
              renderLines(null);
            };
            actions.append(rmColBtn);
          }

          const rmTableBtn = el('button', 'note-table-act-btn note-table-rm-btn', '×');
          rmTableBtn.type = 'button';
          rmTableBtn.title = 'Eliminar tabla';
          rmTableBtn.setAttribute('aria-label', 'Eliminar tabla');
          rmTableBtn.onclick = () => {
            lines.splice(idx, 1);
            persistLines(true);
            renderLines(Math.max(0, idx - 1), 'end');
          };
          actions.append(rmTableBtn);

          tableCard.append(tableEl, actions);
          linesHost.append(tableCard);
          return;
        }

        if (line.type === 'divider') {
          const divRow = el('div', 'note-line note-line-divider');
          const hr = el('hr', 'note-divider-rule');
          const rmBtn = el('button', 'note-divider-rm');
          rmBtn.type = 'button';
          rmBtn.title = 'Quitar separador';
          rmBtn.setAttribute('aria-label', 'Quitar separador');
          rmBtn.textContent = '×';
          rmBtn.onclick = () => {
            lines.splice(idx, 1);
            persistLines(true);
            renderLines(Math.max(0, idx - 1), 'end');
          };
          divRow.append(hr, rmBtn);
          linesHost.append(divRow);
          return;
        }

        const cls = [
          'note-line',
          line.type === 'todo' ? 'is-todo' : '',
          line.type === 'heading' ? 'is-heading' : '',
          line.type === 'bullet' ? 'is-bullet' : '',
          line.checked ? 'is-checked' : '',
        ].filter(Boolean).join(' ');
        const row = el('div', cls);

        row.onmousedown = (ev) => {
          if (ev.button !== 0 || ev.target.closest('button')) return;
          clearMultiSelection();
          dragAnchorIdx = idx;
        };
        row.onmouseenter = (ev) => {
          if (dragAnchorIdx == null || !(ev.buttons & 1)) return;
          if (idx === dragAnchorIdx && !selectedLines.size) return;
          window.getSelection()?.removeAllRanges();
          if (document.activeElement && linesHost.contains(document.activeElement)) {
            document.activeElement.blur();
          }
          selectedLines.clear();
          const from = Math.min(dragAnchorIdx, idx);
          const to = Math.max(dragAnchorIdx, idx);
          for (let k = from; k <= to; k += 1) selectedLines.add(k);
          syncSelectedClasses();
        };

        if (line.type === 'todo') {
          const checkBtn = el('button', `note-check-box${line.checked ? ' is-checked' : ''}`);
          checkBtn.type = 'button';
          checkBtn.setAttribute('role', 'checkbox');
          checkBtn.setAttribute('aria-checked', String(Boolean(line.checked)));
          checkBtn.setAttribute('aria-label', line.checked ? 'Desmarcar elemento' : 'Marcar elemento');
          if (line.checked) checkBtn.innerHTML = TICK_SVG;
          checkBtn.onclick = () => {
            line.checked = !line.checked;
            row.classList.toggle('is-checked', line.checked);
            checkBtn.classList.toggle('is-checked', line.checked);
            checkBtn.setAttribute('aria-checked', String(line.checked));
            checkBtn.innerHTML = line.checked ? TICK_SVG : '';
            persistLines(true);
          };
          row.append(checkBtn);
        } else if (line.type === 'bullet') {
          row.append(el('span', 'note-bullet-dot', '•'));
        }

        const input = el('textarea', 'note-line-input');
        input.rows = 1;
        input.value = line.text;
        input.placeholder = line.type === 'todo'
          ? 'Elemento de lista…'
          : line.type === 'heading'
            ? 'Título de sección…'
            : line.type === 'bullet'
              ? 'Elemento…'
              : (lines.length === 1 && idx === 0 ? 'Escribe aquí… o usa la barra superior para secciones, listas y casillas' : '');
        input.setAttribute('aria-label', line.type === 'todo' ? 'Elemento de lista' : 'Línea de texto');

        input.onfocus = () => { focusedIndex = idx; };

        input.oninput = () => {
          if (line.type === 'text' && shortcuts?.noteMarkdown !== false) {
            const todoShort = TODO_SHORTCUT_RE.exec(input.value);
            if (todoShort) {
              line.type = 'todo';
              line.checked = false;
              line.text = todoShort[1];
              persistLines(true);
              renderLines(idx, line.text.length);
              return;
            }
            const headShort = HEADING_SHORTCUT_RE.exec(input.value);
            if (headShort) {
              line.type = 'heading';
              line.checked = false;
              line.text = headShort[1];
              persistLines(true);
              renderLines(idx, line.text.length);
              return;
            }
            const bulletShort = BULLET_SHORTCUT_RE.exec(input.value);
            if (bulletShort) {
              line.type = 'bullet';
              line.checked = false;
              line.text = bulletShort[1];
              persistLines(true);
              renderLines(idx, line.text.length);
              return;
            }
          }
          line.text = input.value;
          autoResizeLine(input);
          persistLines(false);
        };

        input.onblur = () => {
          persistLines(true);
        };

        input.onpaste = (ev) => {
          const pasted = ev.clipboardData?.getData('text/plain');
          if (!pasted || !/\r?\n/.test(pasted)) return;
          ev.preventDefault();
          const start = input.selectionStart;
          const end = input.selectionEnd;
          const before = line.text.slice(0, start);
          const after = line.text.slice(end);
          const parsed = parseNoteLines(pasted);
          if (!parsed.length) return;
          line.text = before + parsed[0].text;
          if (before === '' && line.type === 'text' && parsed[0].type !== 'text' && parsed[0].type !== 'divider') {
            line.type = parsed[0].type;
            line.checked = parsed[0].checked;
          }
          const middle = parsed.slice(1);
          if (middle.length) {
            const lastAdded = middle[middle.length - 1];
            if (lastAdded.type !== 'divider') lastAdded.text += after;
            else if (after) middle.push({ type: 'text', checked: false, text: after });
            lines.splice(idx + 1, 0, ...middle);
          } else {
            line.text += after;
          }
          persistLines(true);
          const lastIdx = idx + middle.length;
          renderLines(lastIdx, lines[lastIdx].text.length - after.length);
        };

        input.onkeydown = (ev) => {
          if (ev.key === 'Enter' && !ev.shiftKey) {
            ev.preventDefault();
            const start = input.selectionStart;
            const end = input.selectionEnd;
            if ((line.type === 'todo' || line.type === 'bullet') && !line.text.trim()) {
              line.type = 'text';
              line.checked = false;
              persistLines(true);
              renderLines(idx, 0);
              return;
            }
            const before = line.text.slice(0, start);
            const after = line.text.slice(end);
            line.text = before;
            const nextType = (line.type === 'todo' || line.type === 'bullet') ? line.type : 'text';
            lines.splice(idx + 1, 0, { type: nextType, checked: false, text: after });
            persistLines(true);
            renderLines(idx + 1, 0);
            return;
          }
          if (ev.key === 'Backspace' && input.selectionStart === 0 && input.selectionEnd === 0) {
            if (line.type === 'todo' || line.type === 'bullet' || line.type === 'heading') {
              ev.preventDefault();
              line.type = 'text';
              line.checked = false;
              persistLines(true);
              renderLines(idx, 0);
              return;
            }
            if (idx > 0) {
              ev.preventDefault();
              if (lines[idx - 1].type === 'divider') {
                lines.splice(idx - 1, 1);
                persistLines(true);
                renderLines(idx - 1, 0);
                return;
              }
              if (lines[idx - 1].type === 'table') {
                const prevTable = lines[idx - 1];
                const lastR = prevTable.rows.length - 1;
                const lastC = (prevTable.rows[lastR]?.length || 1) - 1;
                const cellEl = linesHost.children[idx - 1]?.querySelector(`textarea[data-tr="${lastR}"][data-tc="${lastC}"]`);
                cellEl?.focus();
                return;
              }
              const prev = lines[idx - 1];
              const caretPos = prev.text.length;
              prev.text += line.text;
              lines.splice(idx, 1);
              persistLines(true);
              renderLines(idx - 1, caretPos);
              return;
            }
          }
          if (ev.key === 'ArrowUp' && idx > 0 && input.selectionStart === 0) {
            ev.preventDefault();
            focusLine(idx - 1, 'end');
          } else if (ev.key === 'ArrowDown' && idx < lines.length - 1 && input.selectionEnd === input.value.length) {
            ev.preventDefault();
            focusLine(idx + 1, 0);
          }
        };

        row.append(input);
        linesHost.append(row);
      });

      requestAnimationFrame(() => {
        for (const ta of linesHost.querySelectorAll('.note-line-input, .note-table-cell-input')) autoResizeLine(ta);
        if (focusTableCell) {
          const cellEl = linesHost.children[focusTableCell.lineIdx]?.querySelector(`textarea[data-tr="${focusTableCell.r}"][data-tc="${focusTableCell.c}"]`);
          cellEl?.focus();
        } else if (focusIdx != null) {
          focusLine(focusIdx, caret);
        }
      });
    };

    onInsertTable = (rowsCount, colsCount) => {
      const r = Math.max(1, Math.min(12, rowsCount));
      const c = Math.max(1, Math.min(10, colsCount));
      const tableBlock = {
        type: 'table',
        rows: Array.from({ length: r }, () => Array.from({ length: c }, () => '')),
      };
      const insertAt = focusedIndex >= 0 && focusedIndex < lines.length ? focusedIndex + 1 : lines.length;
      const cur = lines[focusedIndex];
      if (cur && cur.type === 'text' && !cur.text.trim()) {
        lines.splice(focusedIndex, 1, tableBlock, { type: 'text', checked: false, text: '' });
        persistLines(true);
        renderLines(null, 'end', { lineIdx: focusedIndex, r: 0, c: 0 });
      } else {
        lines.splice(insertAt, 0, tableBlock, { type: 'text', checked: false, text: '' });
        persistLines(true);
        renderLines(null, 'end', { lineIdx: insertAt, r: 0, c: 0 });
      }
    };

    const applyLineType = (targetType) => {
      if (selectedLines.size) {
        const idxs = getSelectedIndices();
        let changed = false;
        for (const i of idxs) {
          const item = lines[i];
          if (!item || item.type === 'divider' || item.type === 'table') continue;
          item.type = targetType;
          item.checked = false;
          changed = true;
        }
        clearMultiSelection();
        if (changed) {
          persistLines(true);
          renderLines(idxs[0], 'end');
        }
        return;
      }
      if (focusedIndex >= 0 && focusedIndex < lines.length && lines[focusedIndex].type !== 'divider' && lines[focusedIndex].type !== 'table') {
        const cur = lines[focusedIndex];
        if (cur.type === targetType) {
          if (targetType === 'heading') {
            cur.type = 'text';
            persistLines(true);
            renderLines(focusedIndex, cur.text.length);
          } else {
            lines.splice(focusedIndex + 1, 0, { type: targetType, checked: false, text: '' });
            persistLines(true);
            renderLines(focusedIndex + 1, 0);
          }
          return;
        }
        cur.type = targetType;
        cur.checked = false;
        persistLines(true);
        renderLines(focusedIndex, cur.text.length);
        return;
      }
      const last = lines[lines.length - 1];
      if (last && last.type === 'text' && !last.text.trim()) {
        last.type = targetType;
        last.checked = false;
        persistLines(true);
        renderLines(lines.length - 1, 0);
      } else {
        lines.push({ type: targetType, checked: false, text: '' });
        persistLines(true);
        renderLines(lines.length - 1, 0);
      }
    };

    headingBtn.onclick = () => applyLineType('heading');
    bulletBtn.onclick = () => applyLineType('bullet');
    checkBtnTool.onclick = () => applyLineType('todo');
    dividerBtn.onclick = () => {
      const insertAt = focusedIndex >= 0 && focusedIndex < lines.length ? focusedIndex + 1 : lines.length;
      lines.splice(insertAt, 0, { type: 'divider', checked: false, text: '' }, { type: 'text', checked: false, text: '' });
      persistLines(true);
      renderLines(insertAt + 1, 0);
    };

    let canvasMouseDownEmpty = false;
    canvas.onmousedown = (ev) => {
      canvasMouseDownEmpty = ev.target === canvas || ev.target === linesHost;
      if (canvasMouseDownEmpty) clearMultiSelection();
    };
    canvas.onclick = (ev) => {
      if (canvasMouseDownEmpty && (ev.target === canvas || ev.target === linesHost)) {
        focusLine(lines.length - 1, 'end');
      }
      canvasMouseDownEmpty = false;
    };

    canvas.append(titleWrap, linesHost);
    wrap.append(topBar, canvas);
    container.replaceChildren(wrap);

    renderLines(focusBodyOnOpen ? 0 : null, 'end');
    return;
  }

  // Vista de índice (lista de notas)
  const header = el('header', 'tasks-header');
  const titleBox = el('div', 'tasks-header-title');
  titleBox.append(
    el('h2', '', 'Notas'),
    el('p', 'tasks-subtitle', 'Tus documentos y listas personales en local.'),
  );
  const addBtn = el('button', 'tasks-add-btn', '+ Nueva nota');
  addBtn.type = 'button';
  addBtn.id = 'newNoteBtn';
  addBtn.setAttribute('aria-haspopup', 'dialog');
  addBtn.onclick = () => onCreateDialog?.();
  header.append(titleBox, addBtn);
  wrap.append(header);

  const section = el('section', 'tasks-section');
  const secHead = el('div', 'tasks-section-head');
  secHead.append(el('h3', '', 'Tus notas'));
  if (notes.length) secHead.append(el('span', 'tasks-count', String(notes.length)));
  section.append(secHead);

  if (!notes.length) {
    section.append(el('p', 'tasks-empty', 'Todavía no tienes notas. Pulsa «+ Nueva nota» para crear tu primer archivo.'));
  } else {
    const list = el('div', 'act-list-table');
    list.setAttribute('role', 'list');
    for (const note of notes) {
      const row = el('article', 'act-card note-act-card');
      row.setAttribute('role', 'listitem');
      row.dataset.noteId = note.id;

      const noteType = getNoteType(note.icon);
      const openBtn = el('button', 'note-row-open');
      openBtn.type = 'button';
      const iconSpan = el('span', 'note-row-icon');
      iconSpan.innerHTML = noteType.svg;
      if (note.color) iconSpan.style.color = note.color;
      const titleSpan = el('span', 'note-row-title', note.title || 'Sin título');
      if (note.color) titleSpan.style.color = note.color;
      const typeBadge = el('span', 'note-type-badge', noteType.label);
      openBtn.append(iconSpan, titleSpan, typeBadge);
      openBtn.onclick = () => onOpenNote?.(note.id);

      const updated = formatUpdatedDate(note.updatedAt || note.createdAt);
      const meta = el('span', 'act-meta-right', updated);

      const actions = el('div', 'act-actions');
      const delBtn = el('button', 'trash-icon-btn');
      delBtn.type = 'button';
      delBtn.title = `Eliminar «${note.title || 'Sin título'}»`;
      delBtn.setAttribute('aria-label', delBtn.title);
      delBtn.innerHTML = TRASH_SVG;
      delBtn.onclick = (ev) => {
        ev.stopPropagation();
        onDeleteNote?.(note);
      };
      actions.append(delBtn);

      row.append(openBtn, meta, actions);
      list.append(row);
    }
    section.append(list);
  }

  wrap.append(section);
  container.replaceChildren(wrap);
}
