import * as D from './dates.js';
import { agendaContext } from './agenda-overview.js';

const CHECK_SVG = '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>';
const CLOCK_SVG = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>';
const ARROW_SVG = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="7" y1="17" x2="17" y2="7"></line><polyline points="7 7 17 7 17 17"></polyline></svg>';

const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
};

function effectiveDate(item, today) {
  if (item.repeat) return D.nextOccurrence(item, today, { pending: true });
  return item.day || item.remindAt?.slice(0, 10) || null;
}

function sortByDate(a, b) {
  const da = a.date || '9999-99-99';
  const db = b.date || '9999-99-99';
  if (da !== db) return da.localeCompare(db);
  const sa = a.item.start ?? 9999;
  const sb = b.item.start ?? 9999;
  if (sa !== sb) return sa - sb;
  return String(a.item.text || '').localeCompare(String(b.item.text || ''), 'es');
}

export function collectDeadlines(data, today = D.ymd(new Date())) {
  const things = data?.things || [];
  const { subjects, parentOf, isArchived } = agendaContext(data, today);
  const examBlocks = [];
  const priorityBlocks = [];
  const examTasks = [];
  const priorityTasks = [];
  const completed = [];

  for (const item of things) {
    if (item.draft) continue;
    if (item.kind !== 'examen' && item.kind !== 'entrega') continue;

    const parent = parentOf(item);
    const isBlock = Boolean(!item.blockId && (item.day || item.repeat));
    const date = effectiveDate(item, today);
    const parentDate = !isBlock && parent ? (effectiveDate(parent, today) || parent.day || null) : null;
    const displayDate = date || parentDate;
    const checkDay = displayDate || today;
    if (isArchived(item, checkDay)) continue;

    const subject = subjects.get(item.subject || parent?.subject) || null;
    const isCompleted = Boolean(item.struck || (item.repeat && date && D.isDone(item, date)));
    const diffDays = displayDate ? D.diffDays(today, displayDate) : null;
    const jumpDay = isBlock ? date : parentDate;
    const jumpBlockId = isBlock ? item.id : (parent?.id || null);

    const entry = {
      item,
      date: displayDate,
      diffDays,
      subject,
      parent,
      isBlock,
      isCompleted,
      jumpDay,
      jumpBlockId,
    };
    if (isCompleted) completed.push(entry);
    else if (item.kind === 'examen') (isBlock ? examBlocks : examTasks).push(entry);
    else (isBlock ? priorityBlocks : priorityTasks).push(entry);
  }

  examBlocks.sort(sortByDate);
  priorityBlocks.sort(sortByDate);
  examTasks.sort(sortByDate);
  priorityTasks.sort(sortByDate);
  completed.sort((a, b) => String(b.item.struckAt || '').localeCompare(String(a.item.struckAt || ''))
    || sortByDate(a, b));

  const exams = [...examBlocks, ...examTasks].sort(sortByDate);
  const priorities = [...priorityBlocks, ...priorityTasks].sort(sortByDate);

  return { examBlocks, priorityBlocks, examTasks, priorityTasks, exams, priorities, completed };
}

function formatCountdown(dd) {
  if (dd == null) return null;
  if (dd < 0) return { label: `Hace ${Math.abs(dd)} d`, cls: 'is-overdue' };
  if (dd === 0) return { label: 'Hoy', cls: 'is-urgent' };
  if (dd === 1) return { label: 'Mañana', cls: 'is-soon' };
  if (dd <= 3) return { label: `En ${dd} días`, cls: 'is-soon' };
  return { label: `En ${dd} días`, cls: '' };
}

function formatMeta(entry, today) {
  const { item, date, parent, isBlock } = entry;
  const bits = [];
  if (!isBlock && parent?.text) bits.push(parent.text);
  if (date) {
    bits.push(D.prettyDay(date, today));
  } else if (!parent?.text) {
    bits.push('Bandeja general');
  }
  if (item.start != null) {
    const end = item.minutes ? `–${D.endTimeLabel(item.start + item.minutes)}` : '';
    bits.push(`${D.hhmm(item.start)}${end}`);
  }
  return bits.join(' · ');
}

export function renderDeadlinesView(container, ctx) {
  if (!container) return;
  const {
    data,
    today = D.ymd(new Date()),
    onAddExam,
    onJumpToDay,
    onOpenBlock,
    onEditTask,
    onToggleDone,
  } = ctx;

  const prevDoneOpen = container.querySelector('.tasks-completed')?.open ?? false;
  const scrollTop = container.scrollTop;
  container.replaceChildren();

  const { examBlocks, priorityBlocks, examTasks, priorityTasks, completed } = collectDeadlines(data, today);

  const root = el('div', 'deadlines-view tasks-clean-page');

  const topBar = el('header', 'tasks-topbar tasks-topbar-row');
  const titleWrap = el('div', 'tasks-header-title');
  titleWrap.append(
    el('h2', '', 'Importante'),
    el('p', 'tasks-subtitle', 'Todos tus exámenes y entregas prioritarias ordenados por fecha.'),
  );
  const addBtn = el('button', 'tasks-add-btn', '+ Nuevo examen');
  addBtn.type = 'button';
  addBtn.setAttribute('aria-haspopup', 'dialog');
  addBtn.onclick = () => onAddExam?.();
  topBar.append(titleWrap, addBtn);
  root.append(topBar);

  const makeRow = (entry) => {
    const { item, date, diffDays, subject, isBlock, isCompleted } = entry;
    const isExam = item.kind === 'examen';
    const row = el('article', `deadline-row ${isExam ? 'is-exam' : 'is-priority'}${isCompleted ? ' is-completed' : ''}`);
    row.dataset.taskId = item.id;

    const chk = el('button', `task-subcheck${isCompleted ? ' is-checked' : ''}`);
    chk.type = 'button';
    chk.innerHTML = CHECK_SVG;
    chk.title = isCompleted ? 'Marcar como pendiente' : 'Marcar como completado';
    chk.setAttribute('aria-label', isCompleted ? `Recuperar «${item.text}»` : `Completar «${item.text}»`);
    chk.onclick = () => onToggleDone?.(item, date || today);

    const bodyBtn = el('button', 'deadline-body-btn');
    bodyBtn.type = 'button';
    bodyBtn.title = isBlock ? 'Abrir detalle del bloque' : 'Editar tarea';
    bodyBtn.onclick = () => {
      if (isBlock) onOpenBlock?.(item, date || item.day || today);
      else onEditTask?.(item);
    };

    const titleLine = el('div', 'deadline-title-line');
    titleLine.append(el('span', `deadline-title${isCompleted ? ' task-title-struck' : ''}`, item.text));
    if (isCompleted) {
      titleLine.append(el('span', `task-kind-tag ${isExam ? 'task-kind-exam' : 'task-kind-priority'}`, isExam ? 'Examen' : 'Prioritario'));
    }
    if (subject && subject.name.trim().toLowerCase() !== item.text.trim().toLowerCase()) {
      const catTag = el('span', 'deadline-cat-tag');
      const dot = el('span', 'deadline-cat-dot');
      dot.style.background = subject.color || 'var(--accent)';
      catTag.append(dot, el('span', '', subject.name));
      titleLine.append(catTag);
    }
    bodyBtn.append(titleLine);

    const metaLine = el('div', 'deadline-meta');
    const dateWrap = el('span', 'task-date-wrap');
    dateWrap.innerHTML = CLOCK_SVG;
    dateWrap.append(el('span', 'task-date', formatMeta(entry, today)));
    metaLine.append(dateWrap);
    bodyBtn.append(metaLine);

    if (item.notes) {
      bodyBtn.append(el('div', 'task-notes-body deadline-notes', item.notes));
    }

    const right = el('div', 'deadline-right');
    if (!isCompleted) {
      const cd = formatCountdown(diffDays);
      if (cd) right.append(el('span', `today-cd-badge${cd.cls ? ` ${cd.cls}` : ''}`, cd.label));
    }
    if (entry.jumpDay && entry.jumpBlockId) {
      const jumpBtn = el('button', 'task-jump-btn');
      jumpBtn.type = 'button';
      jumpBtn.title = 'Ir al bloque en el horario';
      jumpBtn.append(el('span', '', 'Ver en horario'));
      const iconSpan = el('span', 'task-jump-icon');
      iconSpan.innerHTML = ARROW_SVG;
      jumpBtn.append(iconSpan);
      jumpBtn.onclick = () => onJumpToDay?.(entry.jumpDay, entry.jumpBlockId);
      right.append(jumpBtn);
    }

    row.append(chk, bodyBtn, right);
    return row;
  };

  const makeColumnSection = (heading, entries, emptyText) => {
    const sec = el('section', 'tasks-section');
    const head = el('div', 'tasks-section-head');
    head.append(el('h3', '', heading));
    if (entries.length) head.append(el('span', 'tasks-count', String(entries.length)));
    sec.append(head);

    if (!entries.length) {
      sec.append(el('p', 'tasks-empty', emptyText));
    } else {
      const list = el('div', 'deadlines-list');
      for (const entry of entries) list.append(makeRow(entry));
      sec.append(list);
    }
    return sec;
  };

  const workspace = el('div', 'deadlines-workspace');
  workspace.append(
    makeColumnSection('Bloques de exámenes', examBlocks, 'No tienes bloques de exámenes pendientes.'),
    makeColumnSection('Bloques prioritarios', priorityBlocks, 'No tienes bloques prioritarios pendientes.'),
    makeColumnSection('Tareas de exámenes', examTasks, 'No tienes tareas de exámenes pendientes.'),
    makeColumnSection('Tareas prioritarias', priorityTasks, 'No tienes tareas prioritarias pendientes.'),
  );
  root.append(workspace);

  if (completed.length) {
    const details = el('details', 'tasks-section tasks-completed');
    if (prevDoneOpen) details.open = true;
    const summary = el('summary', 'tasks-completed-summary');
    summary.append(el('span', '', 'Completados'), el('span', 'tasks-count', String(completed.length)));
    details.append(summary);

    const list = el('div', 'deadlines-list');
    for (const entry of completed) list.append(makeRow(entry));
    details.append(list);
    root.append(details);
  }

  container.append(root);
  container.scrollTop = scrollTop;
}
