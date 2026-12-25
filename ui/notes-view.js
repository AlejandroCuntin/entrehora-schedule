const BACK_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg>';
const TRASH_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path></svg>';
const CHECK_BOX_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"></rect><polyline points="8.5 12.5 11 15 16 9.5"></polyline></svg>';
const HEADING_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4v16"></path><path d="M18 4v16"></path><path d="M6 12h12"></path></svg>';
const BULLET_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="9" y1="6" x2="20" y2="6"></line><line x1="9" y1="12" x2="20" y2="12"></line><line x1="9" y1="18" x2="20" y2="18"></line><circle cx="4.5" cy="6" r="1.2" fill="currentColor" stroke="none"></circle><circle cx="4.5" cy="12" r="1.2" fill="currentColor" stroke="none"></circle><circle cx="4.5" cy="18" r="1.2" fill="currentColor" stroke="none"></circle></svg>';
const DIVIDER_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><line x1="3" y1="12" x2="21" y2="12"></line></svg>';
const TABLE_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"></rect><line x1="3" y1="10" x2="21" y2="10"></line><line x1="3" y1="15" x2="21" y2="15"></line><line x1="9" y1="4" x2="9" y2="20"></line><line x1="15" y1="4" x2="15" y2="20"></line></svg>';
const IMAGE_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2.5"></rect><circle cx="8.5" cy="9.5" r="1.5"></circle><polyline points="21 15 16 10 5 20"></polyline></svg>';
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
  '#d99b43', '#4e8f74', '#6e75c4', '#c46851', '#4c86b8',
  '#9e5a7b', '#4a8c96', '#8b7355', '#5c9a5e', '#b8524c',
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
const IMAGE_LINE_RE = /^!\[([^\]]*)\]\(kora-img:\/\/([a-zA-Z0-9_-]{1,64})\)$/;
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
    const imgMatch = IMAGE_LINE_RE.exec(line.trim());
    if (imgMatch) { result.push({ type: 'image', id: imgMatch[2], caption: imgMatch[1] }); continue; }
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
    if (line.type === 'image') {
      const safeCaption = String(line.caption ?? '').replace(/[\r\n]+/g, ' ').replace(/\]/g, ')').trim();
      return `![${safeCaption}](kora-img://${line.id})`;
    }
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

export function moveNoteLine(lines, fromIndex, toIndex) {
  if (!Array.isArray(lines) || lines.length < 2) return lines;
  const from = Math.max(0, Math.min(lines.length - 1, fromIndex));
  const to = Math.max(0, Math.min(lines.length - 1, toIndex));
  if (from === to) return lines;
  const [item] = lines.splice(from, 1);
  lines.splice(to, 0, item);
  return lines;
}

function normalizeImageX(entry) {
  if (typeof entry?.x === 'number' && Number.isFinite(entry.x)) {
    return Math.max(0, Math.min(100, Math.round(entry.x * 10) / 10));
  }
  if (entry?.align === 'right') return 100;
  if (entry?.align === 'center') return 50;
  return 0;
}

function normalizeImageW(entry) {
  if (typeof entry?.w === 'number' && Number.isFinite(entry.w)) {
    return Math.max(60, Math.min(2000, Math.round(entry.w)));
  }
  return 0;
}

function normalizeImageH(entry) {
  if (typeof entry?.h === 'number' && Number.isFinite(entry.h)) {
    return Math.max(40, Math.min(2000, Math.round(entry.h)));
  }
  return 0;
}

function withImageWidth(base, entry) {
  const w = normalizeImageW(entry);
  const h = normalizeImageH(entry);
  return { ...base, ...(w ? { w } : {}), ...(w && h ? { h } : {}) };
}

function normalizeImageY(entry) {
  if (typeof entry?.y === 'number' && Number.isFinite(entry.y)) {
    return Math.max(0, Math.min(10000, Math.round(entry.y)));
  }
  return 0;
}

export function pruneUnusedAttachments(lines, attachments) {
  if (!attachments || typeof attachments !== 'object') return undefined;
  const used = new Set();
  for (const line of lines || []) {
    if (line?.type === 'image' && line.id) used.add(line.id);
  }
  const out = {};
  for (const id of used) {
    const entry = attachments[id];
    if (entry && typeof entry.dataUrl === 'string') {
      out[id] = withImageWidth({
        dataUrl: entry.dataUrl,
        x: normalizeImageX(entry),
        y: normalizeImageY(entry),
      }, entry);
    }
  }
  return Object.keys(out).length ? out : undefined;
}

export function formatNotePlainText(title, lines) {
  const body = (lines || [])
    .map((item) => {
      if (!item) return '';
      if (item.type === 'image') return item.caption ? `[Imagen: ${item.caption}]` : '';
      return serializeNoteLines([item]);
    })
    .filter((chunk, idx, arr) => chunk !== '' || (idx > 0 && idx < arr.length - 1 && arr[idx - 1] !== ''))
    .join('\n')
    .trim();
  return [String(title || '').trim(), body].filter(Boolean).join('\n\n');
}

function cloneAttachments(raw) {
  if (!raw || typeof raw !== 'object') return {};
  const copy = {};
  for (const [id, entry] of Object.entries(raw)) {
    if (entry && typeof entry.dataUrl === 'string') {
      copy[id] = withImageWidth({
        dataUrl: entry.dataUrl,
        x: normalizeImageX(entry),
        y: normalizeImageY(entry),
      }, entry);
    }
  }
  return copy;
}

function makeImageId() {
  return `img_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

async function decodeImageSource(file) {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        width: bitmap.width,
        height: bitmap.height,
        draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
        cleanup: () => bitmap.close?.(),
      };
    } catch {
      // Fallback a HTMLImageElement
    }
  }
  const objectUrl = URL.createObjectURL(file);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({
      width: img.naturalWidth || img.width,
      height: img.naturalHeight || img.height,
      draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
      cleanup: () => URL.revokeObjectURL(objectUrl),
    });
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('No se pudo leer la imagen.'));
    };
    img.src = objectUrl;
  });
}

async function compressImageFile(file) {
  const source = await decodeImageSource(file);
  try {
    const encodePass = (maxDim, quality) => {
      const scale = Math.min(1, maxDim / Math.max(1, source.width, source.height));
      const w = Math.max(1, Math.round(source.width * scale));
      const h = Math.max(1, Math.round(source.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      source.draw(ctx, w, h);
      let dataUrl = canvas.toDataURL('image/webp', quality);
      if (!dataUrl.startsWith('data:image/webp')) {
        dataUrl = canvas.toDataURL('image/jpeg', quality);
      }
      return dataUrl;
    };

    let dataUrl = encodePass(1280, 0.82);
    if (dataUrl.length > 420_000) {
      dataUrl = encodePass(960, 0.72);
    }
    return dataUrl;
  } finally {
    source.cleanup();
  }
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
    onEditDialog,
    onUpdateNote,
    onDeleteNote,
    onConfirmDeleteImage,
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
    const imageBtn = makeFormatBtn(IMAGE_SVG, 'Imagen', 'Insertar imagen (también puedes pegar con Ctrl+V o arrastrar)');
    const dividerBtn = makeFormatBtn(DIVIDER_SVG, 'Separador', 'Insertar línea separadora');
    const imageFileInput = el('input', 'note-image-file-input');
    imageFileInput.type = 'file';
    imageFileInput.accept = 'image/*';
    imageFileInput.multiple = true;
    imageFileInput.hidden = true;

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

    formatGroup.append(headingBtn, bulletBtn, checkBtnTool, imageBtn, tableWrapBtn, dividerBtn, imageFileInput);

    const tools = el('div', 'note-editor-tools');

    const copyBtn = el('button', 'note-editor-icon-btn');
    copyBtn.type = 'button';
    copyBtn.title = 'Copiar texto de la nota';
    copyBtn.setAttribute('aria-label', 'Copiar texto de la nota');
    copyBtn.innerHTML = COPY_SVG;

    const canvas = el('div', 'note-editor-canvas');
    if (activeNote.color) canvas.style.setProperty('--note-accent', activeNote.color);

    const titleInput = el('input', 'note-editor-title');
    titleInput.type = 'text';
    titleInput.value = activeNote.title;
    titleInput.placeholder = 'Título de la nota';
    titleInput.setAttribute('aria-label', 'Título de la nota');
    if (activeNote.color) titleInput.style.color = activeNote.color;

    const delBtn = el('button', 'note-editor-del');
    delBtn.type = 'button';
    delBtn.hidden = true;
    delBtn.title = 'Eliminar imagen seleccionada';
    delBtn.setAttribute('aria-label', 'Eliminar imagen seleccionada');
    delBtn.innerHTML = TRASH_SVG;

    tools.append(copyBtn, delBtn);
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
    let attachments = cloneAttachments(activeNote.attachments);
    const linesStage = el('div', 'note-lines-stage');
    const linesHost = el('div', 'note-lines');
    const imagesHost = el('div', 'note-images-layer');
    const selectionMarquee = el('div', 'note-selection-marquee');
    selectionMarquee.hidden = true;
    linesStage.append(linesHost, imagesHost, selectionMarquee);
    let focusedIndex = -1;
    let selectedImageId = null;
    const selectedLines = new Set();

    const getLineElement = (lineIdx) => linesHost.querySelector(`[data-line-idx="${lineIdx}"]`);

    const updateStageMinHeight = () => {
      let maxBottom = 420;
      for (const block of imagesHost.children) {
        const att = attachments[block.dataset.imageId];
        const y = normalizeImageY(att);
        const h = block.offsetHeight || 180;
        maxBottom = Math.max(maxBottom, y + h + 48);
      }
      linesStage.style.minHeight = `${Math.ceil(maxBottom)}px`;
    };

    const syncImageSelectionUi = () => {
      if (selectedImageId && !lines.some((l) => l.type === 'image' && l.id === selectedImageId)) {
        selectedImageId = null;
      }
      const hasImg = Boolean(selectedImageId);
      topBar.classList.toggle('has-selected-image', hasImg);
      delBtn.hidden = !hasImg;
      delBtn.classList.toggle('is-image-selected', hasImg);
      for (const child of imagesHost.children) {
        child.classList.toggle('is-selected', child.dataset.imageId === selectedImageId);
      }
    };

    const syncSelectedClasses = () => {
      for (const child of linesHost.children) {
        const li = Number(child.dataset.lineIdx);
        child.classList.toggle('is-selected', Number.isInteger(li) && selectedLines.has(li));
      }
    };

    const clearMultiSelection = () => {
      if (!selectedLines.size) return;
      selectedLines.clear();
      syncSelectedClasses();
    };

    const setSelectedImage = (id) => {
      const nextId = id || null;
      if (nextId) clearMultiSelection();
      selectedImageId = nextId;
      syncImageSelectionUi();
    };

    const performDeleteSelectedImage = (targetId = selectedImageId) => {
      if (!targetId) return false;
      const idx = lines.findIndex((l) => l.type === 'image' && l.id === targetId);
      if (idx === -1) {
        if (selectedImageId === targetId) setSelectedImage(null);
        return false;
      }
      lines.splice(idx, 1);
      if (!lines.length) lines.push({ type: 'text', checked: false, text: '' });
      if (selectedImageId === targetId) selectedImageId = null;
      persistLines(true);
      renderLines(Math.min(idx, lines.length - 1), 'end');
      saveStatus.textContent = 'Imagen eliminada';
      setTimeout(() => {
        if (saveStatus.textContent === 'Imagen eliminada') saveStatus.textContent = 'Guardado automáticamente';
      }, 1300);
      return true;
    };

    const deleteSelectedImage = () => {
      const targetId = selectedImageId;
      if (!targetId) return false;
      if (typeof onConfirmDeleteImage === 'function') {
        onConfirmDeleteImage(() => { performDeleteSelectedImage(targetId); });
        return true;
      }
      return performDeleteSelectedImage(targetId);
    };

    delBtn.onclick = (ev) => {
      if (!selectedImageId) return;
      ev.stopPropagation();
      deleteSelectedImage();
    };

    wrap.addEventListener('pointerdown', (ev) => {
      if (!selectedImageId) return;
      if (ev.target.closest('.note-image-block') || ev.target.closest('.note-editor-del')) return;
      setSelectedImage(null);
    }, true);

    const getSelectedIndices = () => [...selectedLines].sort((a, b) => a - b);

    let lineSelectCleanup = null;
    let justFinishedMultiDrag = false;

    const startLineSelectionDrag = (ev, anchorIdx, { fromEmptyCanvas = false } = {}) => {
      if (ev.button !== 0) return;
      if (ev.shiftKey && anchorIdx != null && focusedIndex >= 0 && focusedIndex < lines.length) {
        ev.preventDefault();
        window.getSelection()?.removeAllRanges();
        if (document.activeElement && linesHost.contains(document.activeElement)) {
          document.activeElement.blur();
        }
        selectedLines.clear();
        const from = Math.min(focusedIndex, anchorIdx);
        const to = Math.max(focusedIndex, anchorIdx);
        for (let k = from; k <= to; k += 1) {
          if (lines[k]?.type !== 'image') selectedLines.add(k);
        }
        syncSelectedClasses();
        return;
      }

      if (lineSelectCleanup) {
        lineSelectCleanup();
        lineSelectCleanup = null;
      }

      const startX = ev.clientX;
      const startY = ev.clientY;
      let activeMulti = false;

      const updateSelectionForPointer = (clientX, clientY) => {
        const minY = Math.min(startY, clientY);
        const maxY = Math.max(startY, clientY);
        const hitIndices = [];
        for (const child of linesHost.children) {
          const li = Number(child.dataset.lineIdx);
          if (!Number.isInteger(li) || lines[li]?.type === 'image') continue;
          const r = child.getBoundingClientRect();
          if (r.bottom >= minY && r.top <= maxY) hitIndices.push(li);
        }

        if (!activeMulti) {
          if (fromEmptyCanvas) {
            if (Math.hypot(clientX - startX, clientY - startY) < 6) return;
            activeMulti = true;
          } else {
            const crossedOther = hitIndices.length > 1 || (hitIndices.length === 1 && anchorIdx != null && hitIndices[0] !== anchorIdx);
            if (!crossedOther) return;
            activeMulti = true;
          }
          window.getSelection()?.removeAllRanges();
          if (document.activeElement && linesHost.contains(document.activeElement)) {
            document.activeElement.blur();
          }
          linesStage.classList.add('is-selecting-lines');
        }

        if (fromEmptyCanvas) {
          const stageRect = linesStage.getBoundingClientRect();
          const zoomScale = linesStage.offsetWidth > 0 ? (stageRect.width / linesStage.offsetWidth) : 1;
          const left = Math.max(0, (Math.min(startX, clientX) - stageRect.left) / zoomScale);
          const top = Math.max(0, (minY - stageRect.top) / zoomScale);
          const width = Math.max(0, Math.abs(clientX - startX) / zoomScale);
          const height = Math.max(0, (maxY - minY) / zoomScale);
          selectionMarquee.hidden = false;
          selectionMarquee.style.left = `${left}px`;
          selectionMarquee.style.top = `${top}px`;
          selectionMarquee.style.width = `${width}px`;
          selectionMarquee.style.height = `${height}px`;
        }

        selectedLines.clear();
        if (hitIndices.length) {
          const from = Math.min(...hitIndices);
          const to = Math.max(...hitIndices);
          for (let k = from; k <= to; k += 1) {
            if (lines[k]?.type !== 'image') selectedLines.add(k);
          }
        }
        syncSelectedClasses();
      };

      const onMove = (moveEv) => {
        if (!(moveEv.buttons & 1)) {
          stop();
          return;
        }
        updateSelectionForPointer(moveEv.clientX, moveEv.clientY);
      };

      const stop = () => {
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', stop);
        selectionMarquee.hidden = true;
        linesStage.classList.remove('is-selecting-lines');
        if (activeMulti) {
          justFinishedMultiDrag = true;
          setTimeout(() => { justFinishedMultiDrag = false; }, 120);
        }
        lineSelectCleanup = null;
      };

      lineSelectCleanup = stop;
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', stop);
    };

    const makeSnapshot = () => ({
      title: titleInput.value,
      content: serializeNoteLines(lines),
      attachments: cloneAttachments(pruneUnusedAttachments(lines, attachments)),
    });

    const sameSnapshot = (a, b) => a.title === b.title
      && a.content === b.content
      && JSON.stringify(a.attachments || {}) === JSON.stringify(b.attachments || {});

    const noteUndo = [];
    const noteRedo = [];
    let lastCommitted = makeSnapshot();
    let lastTypingPush = 0;

    const recordUndoSnapshot = ({ typing = false } = {}) => {
      const current = makeSnapshot();
      if (sameSnapshot(current, lastCommitted)) return;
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
      const cleanedAttachments = pruneUnusedAttachments(lines, attachments);
      onUpdateNote?.(activeNote.id, {
        content: serializeNoteLines(lines),
        attachments: cleanedAttachments,
      }, {
        immediate,
        onSaved: () => { saveStatus.textContent = 'Guardado automáticamente'; },
      });
    };

    const applyHistorySnapshot = (snap, label) => {
      titleInput.value = snap.title;
      lines = parseNoteLines(snap.content);
      attachments = cloneAttachments(snap.attachments);
      lastCommitted = {
        title: snap.title,
        content: snap.content,
        attachments: cloneAttachments(snap.attachments),
      };
      lastTypingPush = 0;
      const cleanedAttachments = pruneUnusedAttachments(lines, attachments);
      onUpdateNote?.(activeNote.id, {
        title: snap.title,
        content: snap.content,
        attachments: cleanedAttachments,
      }, { immediate: true });
      renderLines(Math.min(Math.max(0, focusedIndex), Math.max(0, lines.length - 1)), 'end');
      saveStatus.textContent = label;
      setTimeout(() => {
        if (saveStatus.textContent === label) saveStatus.textContent = 'Guardado automáticamente';
      }, 1400);
    };

    const onNoteKeydown = (ev) => {
      if (container.hidden || !wrap.isConnected || document.querySelector('dialog[open]')) return;
      if (selectedImageId) {
        const activeTag = document.activeElement?.tagName;
        const isTypingField = activeTag === 'INPUT' || activeTag === 'TEXTAREA' || document.activeElement?.isContentEditable;
        if (ev.key === 'Escape') {
          ev.preventDefault();
          setSelectedImage(null);
          return;
        }
        if (!isTypingField && (ev.key === 'Backspace' || ev.key === 'Delete')) {
          ev.preventDefault();
          deleteSelectedImage();
          return;
        }
      }
      if ((ev.ctrlKey || ev.metaKey) && !ev.altKey && ev.key.toLowerCase() === 'a') {
        const activeEl = document.activeElement;
        const inLineInput = activeEl?.classList?.contains('note-line-input');
        const inTitle = activeEl === titleInput;
        const inTableCell = activeEl?.classList?.contains('note-table-cell-input');
        if (!inTitle && !inTableCell) {
          const allTextSelected = !inLineInput || !activeEl.value.length
            || (activeEl.selectionStart === 0 && activeEl.selectionEnd === activeEl.value.length);
          if (allTextSelected) {
            ev.preventDefault();
            if (inLineInput) activeEl.blur();
            window.getSelection()?.removeAllRanges();
            selectedLines.clear();
            for (let k = 0; k < lines.length; k += 1) {
              if (lines[k]?.type !== 'image') selectedLines.add(k);
            }
            syncSelectedClasses();
            return;
          }
        }
      }
      if (selectedLines.size) {
        if (ev.key === 'Escape') {
          ev.preventDefault();
          clearMultiSelection();
          return;
        }
        if (ev.key === ' ') {
          const idxs = getSelectedIndices();
          const todos = idxs.map((i) => lines[i]).filter((item) => item?.type === 'todo');
          if (todos.length) {
            ev.preventDefault();
            const nextChecked = !todos.every((t) => t.checked);
            for (const t of todos) t.checked = nextChecked;
            persistLines(true);
            renderLines(null);
            syncSelectedClasses();
            return;
          }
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
              if (!item || item.type === 'image') return '';
              return serializeNoteLines([item]);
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
        setSelectedImage(null);
        const prev = noteUndo.pop();
        noteRedo.push(makeSnapshot());
        applyHistorySnapshot(prev, 'Deshecho');
      } else if (key === 'y' || (key === 'z' && ev.shiftKey)) {
        if (!noteRedo.length) return;
        ev.preventDefault();
        ev.stopPropagation();
        clearMultiSelection();
        setSelectedImage(null);
        const next = noteRedo.pop();
        noteUndo.push(makeSnapshot());
        applyHistorySnapshot(next, 'Rehecho');
      }
    };
    const onGlobalPaste = (ev) => {
      if (container.hidden || !wrap.isConnected || document.querySelector('dialog[open]')) return;
      const items = [...(ev.clipboardData?.items || [])];
      const imageFiles = items
        .filter((item) => item.kind === 'file' && item.type.startsWith('image/'))
        .map((item) => item.getAsFile())
        .filter(Boolean);
      if (!imageFiles.length) return;
      ev.preventDefault();
      void insertImageFiles(imageFiles);
    };
    window.addEventListener('keydown', onNoteKeydown, true);
    window.addEventListener('paste', onGlobalPaste);
    container._noteUndoCleanup = () => {
      window.removeEventListener('keydown', onNoteKeydown, true);
      window.removeEventListener('paste', onGlobalPaste);
      if (lineSelectCleanup) {
        lineSelectCleanup();
        lineSelectCleanup = null;
      }
    };

    copyBtn.onclick = async () => {
      const textToCopy = formatNotePlainText(titleInput.value, lines);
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
      const dir = index < focusedIndex ? -1 : 1;
      while (targetIdx >= 0 && targetIdx < lines.length
        && (lines[targetIdx].type === 'divider' || lines[targetIdx].type === 'table' || lines[targetIdx].type === 'image')) {
        targetIdx += dir;
      }
      if (targetIdx < 0 || targetIdx >= lines.length) {
        targetIdx = lines.findIndex((l) => l.type !== 'divider' && l.type !== 'table' && l.type !== 'image');
      }
      const target = getLineElement(targetIdx)?.querySelector('.note-line-input');
      if (!target) return;
      target.focus();
      const pos = caret === 'end' ? target.value.length : Math.min(caret, target.value.length);
      target.setSelectionRange(pos, pos);
    };

    const startImageDrag = (ev, imageId, blockEl, { requireThreshold = true } = {}) => {
      if (ev.button !== 0 && ev.pointerType === 'mouse') return;
      const startX = ev.clientX;
      const startY = ev.clientY;
      const pointerId = ev.pointerId;
      const stageRectStart = linesStage.getBoundingClientRect();
      const blockRectStart = blockEl.getBoundingClientRect();
      const zoomScale = linesStage.offsetWidth > 0 ? (stageRectStart.width / linesStage.offsetWidth) : 1;
      const initialLeft = Math.max(0, blockRectStart.left - stageRectStart.left);
      const initialTop = Math.max(0, blockRectStart.top - stageRectStart.top);
      const att = attachments[imageId];
      const prevX = normalizeImageX(att);
      const prevY = normalizeImageY(att);
      let nextX = prevX;
      let nextY = prevY;

      let dragging = !requireThreshold;
      let didDrag = false;
      let scrollRaf = 0;
      let lastClientX = startX;
      let lastClientY = startY;

      const findScrollParent = (node) => {
        let cur = node?.parentElement;
        while (cur && cur !== document.body && cur !== document.documentElement) {
          const oy = getComputedStyle(cur).overflowY;
          if ((oy === 'auto' || oy === 'scroll') && cur.scrollHeight > cur.clientHeight) return cur;
          cur = cur.parentElement;
        }
        return wrap.closest('#organizeView') || wrap.closest('.view-pane') || document.scrollingElement || container;
      };
      const scrollHost = findScrollParent(linesStage);

      const updateDragVisuals = (clientX, clientY) => {
        const curStageRect = linesStage.getBoundingClientRect();
        const curBlockRect = blockEl.getBoundingClientRect();
        const scrollDelta = stageRectStart.top - curStageRect.top;
        const slack = Math.max(0, curStageRect.width - curBlockRect.width);
        const clampedLeft = Math.max(0, Math.min(slack, initialLeft + (clientX - startX)));
        const clampedTop = Math.max(0, initialTop + (clientY - startY) + scrollDelta);

        nextX = slack > 1 ? Math.round((clampedLeft / slack) * 1000) / 10 : prevX;
        nextY = Math.max(0, Math.min(10000, Math.round(clampedTop / zoomScale)));

        blockEl.style.setProperty('--img-x', String(nextX));
        blockEl.style.setProperty('--img-y', `${nextY}px`);

        const needed = Math.max(420, nextY + (blockEl.offsetHeight || 180) + 48);
        if (needed > (parseFloat(linesStage.style.minHeight) || 0)) {
          linesStage.style.minHeight = `${Math.ceil(needed)}px`;
        }
      };

      const stepAutoScroll = () => {
        if (!dragging) return;
        const isDocScroll = scrollHost === document.scrollingElement || scrollHost === document.documentElement || scrollHost === document.body;
        const topBound = isDocScroll ? 0 : scrollHost.getBoundingClientRect().top;
        const bottomBound = isDocScroll ? window.innerHeight : scrollHost.getBoundingClientRect().bottom;
        const edge = 64;
        if (lastClientY < topBound + edge) {
          scrollHost.scrollTop -= Math.max(4, Math.round((topBound + edge - lastClientY) / 4));
          updateDragVisuals(lastClientX, lastClientY);
        } else if (lastClientY > bottomBound - edge) {
          scrollHost.scrollTop += Math.max(4, Math.round((lastClientY - (bottomBound - edge)) / 4));
          updateDragVisuals(lastClientX, lastClientY);
        }
        scrollRaf = requestAnimationFrame(stepAutoScroll);
      };

      const beginDrag = () => {
        dragging = true;
        didDrag = true;
        blockEl.classList.add('is-dragging');
        linesStage.classList.add('is-reordering-image');
        window.getSelection()?.removeAllRanges();
        updateDragVisuals(lastClientX, lastClientY);
        scrollRaf = requestAnimationFrame(stepAutoScroll);
      };

      if (dragging) {
        ev.preventDefault();
        beginDrag();
      }

      const onMove = (moveEv) => {
        if (moveEv.pointerId !== pointerId) return;
        lastClientX = moveEv.clientX;
        lastClientY = moveEv.clientY;
        if (!dragging) {
          if (Math.hypot(moveEv.clientX - startX, moveEv.clientY - startY) < 4) return;
          beginDrag();
        }
        moveEv.preventDefault();
        updateDragVisuals(moveEv.clientX, moveEv.clientY);
      };

      const cleanup = (commit) => {
        cancelAnimationFrame(scrollRaf);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onCancel);
        window.removeEventListener('keydown', onEsc, true);
        blockEl.classList.remove('is-dragging');
        linesStage.classList.remove('is-reordering-image');
        if (!commit) {
          blockEl.style.setProperty('--img-x', String(prevX));
          blockEl.style.setProperty('--img-y', `${prevY}px`);
          updateStageMinHeight();
        } else if (dragging) {
          const movedX = Math.abs(nextX - prevX) >= 0.1;
          const movedY = Math.abs(nextY - prevY) >= 1;
          if (att) {
            att.x = nextX;
            att.y = nextY;
          }
          updateStageMinHeight();
          if (movedX || movedY) {
            persistLines(true);
            saveStatus.textContent = 'Imagen movida';
            setTimeout(() => {
              if (saveStatus.textContent === 'Imagen movida') saveStatus.textContent = 'Guardado automáticamente';
            }, 1300);
          }
        }
        if (didDrag) {
          blockEl.dataset.justDragged = '1';
          setTimeout(() => { delete blockEl.dataset.justDragged; }, 120);
        }
      };

      const onUp = (upEv) => {
        if (upEv.pointerId !== pointerId) return;
        cleanup(true);
      };
      const onCancel = (cEv) => {
        if (cEv.pointerId !== pointerId) return;
        cleanup(false);
      };
      const onEsc = (kEv) => {
        if (kEv.key !== 'Escape') return;
        kEv.preventDefault();
        cleanup(false);
      };

      window.addEventListener('pointermove', onMove, { passive: false });
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onCancel);
      window.addEventListener('keydown', onEsc, true);
    };

    const startImageResize = (ev, imageId, blockEl, imgEl, mode = 'corner') => {
      ev.preventDefault();
      ev.stopPropagation();
      const att = attachments[imageId];
      if (!att) return;
      const pointerId = ev.pointerId;
      const startX = ev.clientX;
      const stageRect = linesStage.getBoundingClientRect();
      const zoomScale = linesStage.offsetWidth > 0 ? (stageRect.width / linesStage.offsetWidth) : 1;
      const startY = ev.clientY;
      const imgRect = imgEl.getBoundingClientRect();
      const startW = imgRect.width / zoomScale;
      const startH = imgRect.height / zoomScale;
      const ratio = startH > 0 ? startW / startH : 1;
      const prevW = normalizeImageW(att);
      const prevH = normalizeImageH(att);
      const maxW = Math.max(80, Math.min(2000, linesStage.offsetWidth || 800));
      let nextW = Math.round(startW);
      let nextH = prevH ? Math.round(startH) : 0;
      if (mode !== 'corner' && !prevH) nextH = Math.round(startH);
      blockEl.classList.add('is-resizing');
      blockEl.style.setProperty('--img-w', `${nextW}px`);
      if (nextH) blockEl.style.setProperty('--img-h', `${nextH}px`);
      blockEl.classList.toggle('has-height', Boolean(nextH));
      blockEl.classList.add('has-width');

      const onMove = (m) => {
        if (m.pointerId !== pointerId) return;
        m.preventDefault();
        const dx = (m.clientX - startX) / zoomScale;
        const dy = (m.clientY - startY) / zoomScale;
        if (mode === 'x') {
          nextW = Math.round(Math.max(60, Math.min(maxW, startW + dx)));
        } else if (mode === 'y') {
          nextH = Math.round(Math.max(40, Math.min(2000, startH + dy)));
        } else {
          nextW = Math.round(Math.max(60, Math.min(maxW, startW + dx)));
          if (prevH) nextH = Math.round(Math.max(40, nextW / ratio));
        }
        blockEl.style.setProperty('--img-w', `${nextW}px`);
        if (nextH) blockEl.style.setProperty('--img-h', `${nextH}px`);
        updateStageMinHeight();
      };
      const finish = (commit) => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onCancel);
        blockEl.classList.remove('is-resizing');
        blockEl.dataset.justDragged = '1';
        setTimeout(() => { delete blockEl.dataset.justDragged; }, 150);
        if (commit) {
          att.w = nextW;
          if (nextH) att.h = nextH;
          else delete att.h;
          updateStageMinHeight();
          persistLines(true);
          saveStatus.textContent = 'Tamaño cambiado';
          setTimeout(() => {
            if (saveStatus.textContent === 'Tamaño cambiado') saveStatus.textContent = 'Guardado automáticamente';
          }, 1300);
        } else {
          if (prevW) blockEl.style.setProperty('--img-w', `${prevW}px`);
          else {
            blockEl.classList.remove('has-width');
            blockEl.style.removeProperty('--img-w');
          }
          if (prevH) blockEl.style.setProperty('--img-h', `${prevH}px`);
          else {
            blockEl.classList.remove('has-height');
            blockEl.style.removeProperty('--img-h');
          }
        }
      };
      const onUp = (u) => { if (u.pointerId === pointerId) finish(true); };
      const onCancel = (c) => { if (c.pointerId === pointerId) finish(false); };
      window.addEventListener('pointermove', onMove, { passive: false });
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onCancel);
    };

    async function insertImageFiles(fileList, dropCoords = null) {
      const files = [...(fileList || [])].filter((f) => f && (f.type?.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|avif)$/i.test(f.name || '')));
      if (!files.length) return;
      saveStatus.textContent = files.length > 1 ? 'Procesando imágenes…' : 'Procesando imagen…';

      const stageRect = linesStage.getBoundingClientRect();
      const zoomScale = linesStage.offsetWidth > 0 ? (stageRect.width / linesStage.offsetWidth) : 1;

      let baseY = 12;
      for (let i = lines.length - 1; i >= 0; i -= 1) {
        const l = lines[i];
        if (!l || l.type === 'image') continue;
        const hasContent = l.type !== 'text' || Boolean(String(l.text || '').trim());
        if (hasContent) {
          const node = getLineElement(i);
          if (node) {
            baseY = Math.max(12, Math.round((node.getBoundingClientRect().bottom - stageRect.top) / zoomScale + 16));
          }
          break;
        }
      }

      const existingPlacements = [...imagesHost.children].map((node) => {
        const entry = attachments[node.dataset.imageId];
        return {
          x: normalizeImageX(entry),
          y: normalizeImageY(entry),
          h: node.offsetHeight || 180,
        };
      });

      const pickNextSlot = (idxInBatch) => {
        if (dropCoords && stageRect.width > 1) {
          const rawX = Math.max(0, Math.min(100, Math.round(((dropCoords.clientX - stageRect.left) / stageRect.width) * 100)));
          const rawY = Math.max(8, Math.min(10000, Math.round((dropCoords.clientY - stageRect.top) / zoomScale)));
          if (files.length === 1) return { x: rawX, y: rawY };
          return {
            x: idxInBatch % 2 === 0 ? Math.min(44, rawX) : Math.max(56, rawX),
            y: rawY + Math.floor(idxInBatch / 2) * 210,
          };
        }
        if (existingPlacements.length) {
          const lowest = existingPlacements.reduce((best, cur) => (cur.y > best.y ? cur : best), existingPlacements[0]);
          const hasRightNeighbor = existingPlacements.some((p) => Math.abs(p.y - lowest.y) < 60 && p.x >= 45);
          if (lowest.x < 45 && !hasRightNeighbor) {
            return { x: 56, y: lowest.y };
          }
          const maxBottom = Math.max(...existingPlacements.map((p) => p.y + p.h));
          return { x: 0, y: Math.max(baseY, Math.round(maxBottom + 16)) };
        }
        return { x: 0, y: baseY };
      };

      const newBlocks = [];
      for (let fIdx = 0; fIdx < files.length; fIdx += 1) {
        try {
          const dataUrl = await compressImageFile(files[fIdx]);
          const id = makeImageId();
          const slot = pickNextSlot(fIdx);
          attachments[id] = { dataUrl, x: slot.x, y: slot.y };
          existingPlacements.push({ x: slot.x, y: slot.y, h: 190 });
          newBlocks.push({ type: 'image', id, caption: '' });
        } catch {
          saveStatus.textContent = 'No se pudo procesar una imagen';
        }
      }
      if (!newBlocks.length) return;
      lines.push(...newBlocks);
      topBar.classList.remove('is-tools-open');
      mobileOptsBtn.setAttribute('aria-expanded', 'false');
      setSelectedImage(null);
      persistLines(true);
      renderLines(null);
      requestAnimationFrame(() => {
        const lastImg = imagesHost.lastElementChild;
        lastImg?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      });
    }

    const renderLines = (focusIdx = null, caret = 'end', focusTableCell = null) => {
      if (!lines.some((l) => l.type !== 'image')) {
        lines.unshift({ type: 'text', checked: false, text: '' });
      }
      linesHost.replaceChildren();
      imagesHost.replaceChildren();

      lines.forEach((line, idx) => {
        if (line.type === 'image') {
          const att = attachments[line.id];
          const x = normalizeImageX(att);
          const y = normalizeImageY(att);
          const isSelected = selectedImageId === line.id;

          const block = el('figure', `note-image-block${isSelected ? ' is-selected' : ''}`);
          block.style.setProperty('--img-x', String(x));
          block.style.setProperty('--img-y', `${y}px`);
          block.dataset.imageId = line.id;
          const savedW = normalizeImageW(att);
          if (savedW) {
            block.classList.add('has-width');
            block.style.setProperty('--img-w', `${savedW}px`);
            const savedH = normalizeImageH(att);
            if (savedH) {
              block.classList.add('has-height');
              block.style.setProperty('--img-h', `${savedH}px`);
            }
          }

          if (att?.dataUrl) {
            const img = el('img', 'note-image-img');
            img.src = att.dataUrl;
            img.alt = line.caption || 'Imagen de la nota';
            img.loading = 'lazy';
            img.draggable = false;
            img.onload = () => updateStageMinHeight();
            const handle = el('span', 'note-image-resize');
            handle.title = 'Arrastra para cambiar el tamaño';
            handle.setAttribute('aria-label', 'Cambiar tamaño de la imagen');
            handle.addEventListener('pointerdown', (hev) => startImageResize(hev, line.id, block, img, 'corner'));
            const handleX = el('span', 'note-image-resize note-image-resize-x');
            handleX.title = 'Arrastra para hacerla más ancha o más fina';
            handleX.setAttribute('aria-label', 'Cambiar ancho de la imagen');
            handleX.addEventListener('pointerdown', (hev) => startImageResize(hev, line.id, block, img, 'x'));
            const handleY = el('span', 'note-image-resize note-image-resize-y');
            handleY.title = 'Arrastra para hacerla más alta o más baja';
            handleY.setAttribute('aria-label', 'Cambiar alto de la imagen');
            handleY.addEventListener('pointerdown', (hev) => startImageResize(hev, line.id, block, img, 'y'));
            img.addEventListener('pointerdown', (ev) => {
              if (ev.pointerType === 'mouse' && ev.button !== 0) return;
              ev.stopPropagation();
              if (document.activeElement && document.activeElement !== document.body) {
                document.activeElement.blur?.();
              }
              if (ev.pointerType === 'touch') {
                if (selectedImageId === line.id) {
                  startImageDrag(ev, line.id, block, { requireThreshold: true });
                }
                return;
              }
              setSelectedImage(line.id);
              startImageDrag(ev, line.id, block, { requireThreshold: true });
            });
            img.onclick = (ev) => {
              ev.stopPropagation();
              if (block.dataset.justDragged) return;
              setSelectedImage(line.id);
            };
            block.append(img, handle, handleX, handleY);
          } else {
            const missing = el('div', 'note-image-missing', 'Imagen no disponible');
            missing.onclick = (ev) => {
              ev.stopPropagation();
              setSelectedImage(line.id);
            };
            block.append(missing);
          }

          imagesHost.append(block);
          return;
        }

        if (line.type === 'table') {
          const tableCard = el('div', 'note-table-wrap');
          tableCard.dataset.lineIdx = String(idx);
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
          divRow.dataset.lineIdx = String(idx);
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
        row.dataset.lineIdx = String(idx);

        row.onmousedown = (ev) => {
          if (ev.button !== 0 || ev.target.closest('button')) return;
          if (!ev.shiftKey) clearMultiSelection();
          startLineSelectionDrag(ev, idx, { fromEmptyCanvas: false });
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
            if (lastAdded.type !== 'divider' && lastAdded.type !== 'table' && lastAdded.type !== 'image') lastAdded.text += after;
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
            let prevIdx = idx - 1;
            while (prevIdx >= 0 && lines[prevIdx].type === 'image') prevIdx -= 1;
            if (prevIdx >= 0) {
              ev.preventDefault();
              if (lines[prevIdx].type === 'divider') {
                lines.splice(prevIdx, 1);
                persistLines(true);
                renderLines(Math.max(0, idx - 1), 0);
                return;
              }
              if (lines[prevIdx].type === 'table') {
                const prevTable = lines[prevIdx];
                const lastR = prevTable.rows.length - 1;
                const lastC = (prevTable.rows[lastR]?.length || 1) - 1;
                const cellEl = getLineElement(prevIdx)?.querySelector(`textarea[data-tr="${lastR}"][data-tc="${lastC}"]`);
                cellEl?.focus();
                return;
              }
              const prev = lines[prevIdx];
              const caretPos = prev.text.length;
              prev.text += line.text;
              lines.splice(idx, 1);
              persistLines(true);
              renderLines(prevIdx, caretPos);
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

      syncImageSelectionUi();

      const resizeAllLines = () => {
        for (const ta of linesHost.querySelectorAll('.note-line-input, .note-table-cell-input')) autoResizeLine(ta);
        updateStageMinHeight();
      };
      resizeAllLines();
      requestAnimationFrame(() => {
        resizeAllLines();
        if (focusTableCell) {
          const cellEl = getLineElement(focusTableCell.lineIdx)?.querySelector(`textarea[data-tr="${focusTableCell.r}"][data-tc="${focusTableCell.c}"]`);
          cellEl?.focus();
        } else if (focusIdx != null) {
          focusLine(focusIdx, caret);
        }
      });
      document.fonts?.ready?.then(() => {
        if (linesHost.isConnected) resizeAllLines();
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
        const editable = idxs.map((i) => lines[i]).filter((item) => item && item.type !== 'divider' && item.type !== 'table' && item.type !== 'image');
        const allSame = editable.length > 0 && editable.every((item) => item.type === targetType);
        let changed = false;
        for (const item of editable) {
          if (allSame) {
            item.type = 'text';
            item.checked = false;
          } else {
            const keepChecked = targetType === 'todo' && item.type === 'todo' ? item.checked : false;
            item.type = targetType;
            item.checked = keepChecked;
          }
          changed = true;
        }
        if (changed) {
          persistLines(true);
          renderLines(null);
          syncSelectedClasses();
        }
        return;
      }
      if (focusedIndex >= 0 && focusedIndex < lines.length && lines[focusedIndex].type !== 'divider' && lines[focusedIndex].type !== 'table' && lines[focusedIndex].type !== 'image') {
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
    imageBtn.onclick = () => {
      imageFileInput.value = '';
      imageFileInput.click();
    };
    imageFileInput.onchange = () => {
      if (imageFileInput.files?.length) {
        void insertImageFiles(imageFileInput.files);
      }
      imageFileInput.value = '';
    };
    dividerBtn.onclick = () => {
      const insertAt = focusedIndex >= 0 && focusedIndex < lines.length ? focusedIndex + 1 : lines.length;
      lines.splice(insertAt, 0, { type: 'divider', checked: false, text: '' }, { type: 'text', checked: false, text: '' });
      persistLines(true);
      renderLines(insertAt + 1, 0);
    };

    let fileDragDepth = 0;
    const hasDraggedFiles = (ev) => [...(ev.dataTransfer?.types || [])].includes('Files');
    canvas.addEventListener('dragenter', (ev) => {
      if (!hasDraggedFiles(ev)) return;
      ev.preventDefault();
      fileDragDepth += 1;
      canvas.classList.add('is-file-drop');
    });
    canvas.addEventListener('dragover', (ev) => {
      if (!hasDraggedFiles(ev)) return;
      ev.preventDefault();
      if (ev.dataTransfer) ev.dataTransfer.dropEffect = 'copy';
    });
    canvas.addEventListener('dragleave', (ev) => {
      if (!hasDraggedFiles(ev)) return;
      fileDragDepth = Math.max(0, fileDragDepth - 1);
      if (fileDragDepth === 0) {
        canvas.classList.remove('is-file-drop');
      }
    });
    canvas.addEventListener('drop', (ev) => {
      if (!hasDraggedFiles(ev)) return;
      ev.preventDefault();
      fileDragDepth = 0;
      canvas.classList.remove('is-file-drop');
      const droppedFiles = ev.dataTransfer?.files;
      if (droppedFiles?.length) {
        void insertImageFiles(droppedFiles, { clientX: ev.clientX, clientY: ev.clientY });
      }
    });

    let canvasMouseDownEmpty = false;
    canvas.onmousedown = (ev) => {
      canvasMouseDownEmpty = ev.target === canvas || ev.target === linesHost || ev.target === linesStage;
      if (canvasMouseDownEmpty) {
        clearMultiSelection();
        startLineSelectionDrag(ev, null, { fromEmptyCanvas: true });
      }
    };
    canvas.onclick = (ev) => {
      if (justFinishedMultiDrag) {
        canvasMouseDownEmpty = false;
        return;
      }
      if (canvasMouseDownEmpty && (ev.target === canvas || ev.target === linesHost || ev.target === linesStage)) {
        let lastFlowIdx = lines.length - 1;
        while (lastFlowIdx >= 0 && lines[lastFlowIdx].type === 'image') lastFlowIdx -= 1;
        const tail = lastFlowIdx >= 0 ? lines[lastFlowIdx] : null;
        if (!tail || tail.type === 'table' || tail.type === 'divider') {
          const insertPos = lastFlowIdx + 1;
          lines.splice(insertPos, 0, { type: 'text', checked: false, text: '' });
          persistLines(true);
          renderLines(insertPos, 0);
        } else {
          focusLine(lastFlowIdx, 'end');
        }
      }
      canvasMouseDownEmpty = false;
    };

    canvas.append(titleWrap, linesStage);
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
      const editBtn = el('button', 'task-action act-edit-btn', 'Editar');
      editBtn.type = 'button';
      editBtn.setAttribute('aria-label', `Editar «${note.title || 'Sin título'}»`);
      editBtn.setAttribute('aria-haspopup', 'dialog');
      editBtn.onclick = (ev) => {
        ev.stopPropagation();
        onEditDialog?.(note);
      };
      const delBtn = el('button', 'trash-icon-btn');
      delBtn.type = 'button';
      delBtn.title = `Eliminar «${note.title || 'Sin título'}»`;
      delBtn.setAttribute('aria-label', delBtn.title);
      delBtn.innerHTML = TRASH_SVG;
      delBtn.onclick = (ev) => {
        ev.stopPropagation();
        onDeleteNote?.(note);
      };
      actions.append(editBtn, delBtn);

      row.append(openBtn, meta, actions);
      list.append(row);
    }
    section.append(list);
  }

  wrap.append(section);
  container.replaceChildren(wrap);
}
