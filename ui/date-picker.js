import * as D from './dates.js';

const WEEKDAYS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const monthYearFmt = new Intl.DateTimeFormat('es', { month: 'long', year: 'numeric' });
const triggerDateFmt = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', year: 'numeric' });

const CAL_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2.5"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>';
const PREV_SVG = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg>';
const NEXT_SVG = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"></polyline></svg>';

const el = (tag, cls = '', txt) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (txt != null) node.textContent = txt;
  return node;
};

function cap(text) {
  return text ? text[0].toUpperCase() + text.slice(1) : '';
}

function formatTrigger(ymd) {
  if (!ymd) return '';
  const raw = triggerDateFmt.format(D.fromYmd(ymd));
  return raw.replace(/\./g, '');
}

export function createDatePicker({
  id,
  className = '',
  placeholder = 'Elegir fecha',
  allowClear = false,
  onChange,
} = {}) {
  let value = '';
  let viewYear = new Date().getFullYear();
  let viewMonth = new Date().getMonth();

  const trigger = el('button', `eh-date-btn${className ? ` ${className}` : ''}`);
  trigger.type = 'button';
  if (id) trigger.id = id;
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.setAttribute('aria-expanded', 'false');

  const labelSpan = el('span', 'eh-date-btn-text');
  const iconSpan = el('span', 'eh-date-btn-icon');
  iconSpan.innerHTML = CAL_SVG;
  trigger.append(labelSpan, iconSpan);

  const pop = el('div', 'eh-date-pop');
  pop.setAttribute('popover', 'auto');
  pop.setAttribute('role', 'dialog');
  pop.setAttribute('aria-label', 'Seleccionar fecha');

  const head = el('div', 'eh-date-head');
  const prevBtn = el('button', 'eh-date-nav');
  prevBtn.type = 'button';
  prevBtn.setAttribute('aria-label', 'Mes anterior');
  prevBtn.innerHTML = PREV_SVG;

  const monthTitle = el('span', 'eh-date-month');

  const nextBtn = el('button', 'eh-date-nav');
  nextBtn.type = 'button';
  nextBtn.setAttribute('aria-label', 'Mes siguiente');
  nextBtn.innerHTML = NEXT_SVG;
  head.append(prevBtn, monthTitle, nextBtn);

  const weekdaysRow = el('div', 'eh-date-weekdays');
  for (const w of WEEKDAYS) weekdaysRow.append(el('span', 'eh-date-wd', w));

  const grid = el('div', 'eh-date-grid');

  const foot = el('div', 'eh-date-foot');
  const clearBtn = el('button', 'eh-date-foot-btn eh-date-clear', 'Borrar');
  clearBtn.type = 'button';
  clearBtn.hidden = !allowClear;

  const todayBtn = el('button', 'eh-date-foot-btn eh-date-today', 'Hoy');
  todayBtn.type = 'button';
  foot.append(clearBtn, todayBtn);

  pop.append(head, weekdaysRow, grid, foot);

  function syncTrigger() {
    if (value) {
      labelSpan.textContent = formatTrigger(value);
      trigger.classList.remove('is-empty');
    } else {
      labelSpan.textContent = placeholder;
      trigger.classList.add('is-empty');
    }
  }

  function renderGrid() {
    const today = D.ymd(new Date());
    const first = new Date(viewYear, viewMonth, 1);
    monthTitle.textContent = cap(monthYearFmt.format(first).replace(' de ', ' '));
    const start = D.mondayOf(first);

    grid.replaceChildren();
    for (let i = 0; i < 42; i++) {
      const d = D.addDays(start, i);
      const ymd = D.ymd(d);
      const isOther = d.getMonth() !== viewMonth;
      const isToday = ymd === today;
      const isSelected = ymd === value;

      const cell = el('button', 'eh-date-cell', String(d.getDate()));
      cell.type = 'button';
      if (isOther) cell.classList.add('is-other');
      if (isToday) cell.classList.add('is-today');
      if (isSelected) {
        cell.classList.add('is-selected');
        cell.setAttribute('aria-pressed', 'true');
      }
      cell.onclick = () => select(ymd);
      grid.append(cell);
    }
    if (allowClear) clearBtn.disabled = !value;
  }

  function positionPopover() {
    const rect = trigger.getBoundingClientRect();
    const popW = pop.offsetWidth || 268;
    const popH = pop.offsetHeight || 306;
    const margin = 10;

    let left = rect.left;
    if (left + popW > window.innerWidth - margin) {
      left = Math.max(margin, window.innerWidth - popW - margin);
    }
    let top = rect.bottom + 6;
    if (top + popH > window.innerHeight - margin && rect.top - popH - 6 >= margin) {
      top = rect.top - popH - 6;
    }
    pop.style.left = `${Math.round(left)}px`;
    pop.style.top = `${Math.round(Math.max(margin, top))}px`;
  }

  function close() {
    try {
      if (pop.matches(':popover-open')) pop.hidePopover();
    } catch {}
  }

  function open() {
    if (!pop.isConnected) {
      const host = trigger.closest('dialog') || document.body;
      host.append(pop);
    }
    const base = value ? D.fromYmd(value) : new Date();
    viewYear = base.getFullYear();
    viewMonth = base.getMonth();
    renderGrid();
    try {
      pop.showPopover();
    } catch {
      return;
    }
    positionPopover();
  }

  function select(nextValue) {
    const normalized = nextValue || '';
    const changed = normalized !== value;
    value = normalized;
    syncTrigger();
    close();
    if (changed) onChange?.(value);
  }

  prevBtn.onclick = () => {
    viewMonth -= 1;
    if (viewMonth < 0) { viewMonth = 11; viewYear -= 1; }
    renderGrid();
  };
  nextBtn.onclick = () => {
    viewMonth += 1;
    if (viewMonth > 11) { viewMonth = 0; viewYear += 1; }
    renderGrid();
  };
  todayBtn.onclick = () => select(D.ymd(new Date()));
  clearBtn.onclick = () => select('');

  trigger.addEventListener('click', () => {
    if (pop.matches(':popover-open')) close();
    else open();
  });

  pop.addEventListener('toggle', (event) => {
    const isOpen = event.newState === 'open';
    trigger.setAttribute('aria-expanded', String(isOpen));
    trigger.classList.toggle('is-open', isOpen);
  });

  pop.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      close();
      trigger.focus();
    }
  });

  syncTrigger();

  return {
    trigger,
    popover: pop,
    get value() { return value; },
    set value(next) {
      value = next || '';
      syncTrigger();
    },
    focus() { trigger.focus(); },
    close,
  };
}
