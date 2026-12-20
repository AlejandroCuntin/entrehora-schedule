import * as D from './dates.js';
import { agendaContext, isInboxItem } from './agenda-overview.js';

const WEEKDAYS = [
  { dow: 1, label: 'L' }, { dow: 2, label: 'M' }, { dow: 3, label: 'X' },
  { dow: 4, label: 'J' }, { dow: 5, label: 'V' }, { dow: 6, label: 'S' }, { dow: 0, label: 'D' },
];
const WEEKDAY_PLURAL = {
  0: 'domingos', 1: 'lunes', 2: 'martes', 3: 'miércoles',
  4: 'jueves', 5: 'viernes', 6: 'sábados',
};

const CHECK_SVG = '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>';
const CALENDAR_SVG = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="3"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>';
const EDIT_SVG = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>';
const TRASH_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path></svg>';

const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
};

export function groupPendingTasksByBlock(items) {
  const groups = new Map();
  for (const item of items) {
    if (!item.blockId || item.struck) continue;
    if (!groups.has(item.blockId)) groups.set(item.blockId, []);
    groups.get(item.blockId).push(item);
  }
  return groups;
}

export function groupInboxTasksByKind(tasks) {
  const exams = [];
  const normal = [];
  for (const task of tasks) {
    if (task.kind === 'examen') exams.push(task);
    else normal.push(task);
  }
  return { exams, normal };
}

function taskAppliesOnDay(task, day) {
  if (task.struck || (day && D.isDone(task, day))) return false;
  if (task.repeat) return Boolean(day && D.occursOn(task, day));
  if (task.day) return task.day === day;
  return true;
}

function nextUpcomingTaskDay(block, tasks, today) {
  const tomorrow = D.addDaysYmd(today, 1);
  const blockNextAfterToday = block.repeat
    ? D.nextOccurrence(block, tomorrow, { pending: true })
    : (block.day && block.day > today ? block.day : null);

  let best = null;
  for (const t of tasks) {
    let candidate = null;
    if (t.repeat) {
      candidate = D.nextOccurrence(t, tomorrow, { pending: true });
    } else if (t.day) {
      candidate = t.day > today ? t.day : null;
    } else {
      candidate = blockNextAfterToday;
    }
    if (candidate && (!best || candidate < best)) best = candidate;
  }
  return best;
}

export function splitBlocksBySchedule(blocks, today, linkedByBlock = null, { horizonDays = null } = {}) {
  const parsedHorizon = horizonDays != null ? Number(horizonDays) : null;
  const maxDays = Number.isFinite(parsedHorizon) && parsedHorizon >= 1 ? Math.floor(parsedHorizon) : null;
  const withinHorizon = (day) => maxDays == null || D.diffDays(today, day) <= maxDays;
  const todayBlocks = [];
  const upcomingBlocks = [];
  for (const block of blocks) {
    const tasks = linkedByBlock?.get(block.id) || null;
    const doneToday = D.isDone(block, today);
    const occursToday = !doneToday && (D.occursOn(block, today) || D.nextOccurrence(block, today, { pending: true }) === today);

    if (tasks) {
      const todayTasks = occursToday ? tasks.filter((t) => taskAppliesOnDay(t, today)) : [];
      if (todayTasks.length) {
        todayBlocks.push({ block, nextDay: today, tasks: todayTasks });
      }
      const futureDay = nextUpcomingTaskDay(block, tasks, today);
      if (futureDay && withinHorizon(futureDay)) {
        const futureTasks = tasks.filter((t) => (t.day && !t.repeat ? t.day >= futureDay : taskAppliesOnDay(t, futureDay)));
        if (futureTasks.length && (!todayTasks.length || futureTasks.some((t) => !todayTasks.includes(t)))) {
          upcomingBlocks.push({ block, nextDay: futureDay, tasks: futureTasks });
        }
      }
      continue;
    }

    if (occursToday) {
      todayBlocks.push({ block, nextDay: today });
    } else {
      const nextDay = D.nextOccurrence(block, D.addDaysYmd(today, 1), { pending: true });
      if (nextDay && nextDay > today && withinHorizon(nextDay)) upcomingBlocks.push({ block, nextDay });
    }
  }
  const byTime = (a, b) => {
    const da = a.nextDay || '9999-99-99';
    const db = b.nextDay || '9999-99-99';
    if (da !== db) return da.localeCompare(db);
    return (a.block.start ?? 9999) - (b.block.start ?? 9999);
  };
  todayBlocks.sort(byTime);
  upcomingBlocks.sort(byTime);
  return { todayBlocks, upcomingBlocks };
}

export function renderTasksView(container, ctx) {
  if (!container) return;
  const {
    data,
    today = D.ymd(new Date()),
    onJumpToDay,
    onToggleDone,
    onDelete,
    openTaskForm,
  } = ctx;

  const things = data?.things || [];
  const { subjects, isArchived } = agendaContext(data);

  const prevDoneOpen = container.querySelector('.tasks-completed')?.open ?? false;
  const scrollTop = container.firstElementChild?.scrollTop ?? 0;

  const items = things.filter((t) => !t.draft && !isArchived(t));
  const linkedByBlock = groupPendingTasksByBlock(items);
  const pendingParents = linkedByBlock;

  const scheduleBlocks = items
    .filter((t) => !t.struck && !t.blockId && !t.seriesId
      && t.kind !== 'habito' && t.kind !== 'nota' && t.kind !== 'hueco' && (t.day || t.repeat))
    .sort((a, b) => {
      const da = a.day || '9999-99-99';
      const db = b.day || '9999-99-99';
      if (da !== db) return da.localeCompare(db);
      return (a.start ?? 9999) - (b.start ?? 9999);
    });

  const formatBlockMeta = (b) => {
    const bits = [];
    if (b.repeat?.unit === 'weekdays' && b.repeat.days?.length) {
      bits.push(WEEKDAYS.filter((w) => b.repeat.days.includes(w.dow)).map((w) => w.label).join(', '));
    } else if (b.repeat?.unit === 'day') {
      bits.push(b.repeat.every > 1 ? `Cada ${b.repeat.every} días` : 'Cada día');
    } else if (b.repeat?.unit === 'week' && b.day) {
      bits.push(`${D.DAY_LONG[D.fromYmd(b.day).getDay()]} · semanal`);
    } else if (b.day) {
      bits.push(D.prettyDay(b.day, today));
    }
    if (b.start != null) {
      const end = b.minutes ? `–${D.endTimeLabel(b.start + b.minutes)}` : '';
      bits.push(`${D.hhmm(b.start)}${end}`);
    }
    if (b.repeat?.until) {
      bits.push(`hasta ${D.prettyDay(b.repeat.until)}`);
    }
    return bits.join(' · ');
  };

  const makeTaskRow = (task, { isCompleted = false, parentBlock = null } = {}) => {
    const row = el('div', `task-clean-row${isCompleted ? ' is-completed' : ''}`);
    row.dataset.taskId = task.id;
    row.tabIndex = -1;

    const chk = el('button', `task-subcheck${isCompleted ? ' is-checked' : ''}`);
    chk.type = 'button';
    chk.innerHTML = CHECK_SVG;
    chk.title = isCompleted ? 'Marcar como pendiente' : 'Completar tarea';
    chk.setAttribute('aria-label', isCompleted ? `Recuperar «${task.text}»` : `Completar «${task.text}»`);
    chk.onclick = () => onToggleDone?.(task);

    const body = el('div', 'task-clean-body');
    const titleLine = el('div', 'task-clean-head');
    titleLine.append(el('span', `task-clean-text${isCompleted ? ' task-title-struck' : ''}`, task.text));
    if (task.kind === 'examen') titleLine.append(el('span', 'task-kind-tag task-kind-exam', 'Examen'));
    if (task.dueDate) {
      const dd = D.diffDays(today, task.dueDate);
      const dueCls = !isCompleted && dd < 0
        ? 'task-due-tag is-overdue'
        : !isCompleted && dd <= 1
          ? 'task-due-tag is-soon'
          : 'task-due-tag';
      const dueTxt = dd < 0
        ? `Vencida · ${D.prettyDay(task.dueDate, today)}`
        : dd === 0
          ? 'Límite: hoy'
          : dd === 1
            ? 'Límite: mañana'
            : `Límite · ${D.prettyDay(task.dueDate, today)}`;
      titleLine.append(el('span', dueCls, dueTxt));
    }
    if (parentBlock?.repeat) {
      if (task.repeat?.unit === 'weekdays' && task.repeat.days?.length) {
        titleLine.append(el('span', 'block-subscope-tag', `Todos los ${WEEKDAY_PLURAL[task.repeat.days[0]]}`));
      } else if (task.day) {
        titleLine.append(el('span', 'block-subscope-tag', D.prettyDay(task.day, today)));
      } else {
        titleLine.append(el('span', 'block-subscope-tag', 'Toda la serie'));
      }
    }
    body.append(titleLine);
    if (task.notes) body.append(el('div', 'task-notes-body', task.notes));

    const del = el('button', 'task-subdel');
    del.type = 'button';
    del.innerHTML = TRASH_SVG;
    del.title = isCompleted ? 'Borrar definitivamente' : 'Eliminar tarea';
    del.setAttribute('aria-label', `Eliminar «${task.text}»`);
    del.onclick = () => onDelete?.(task);

    const editBtn = el('button', 'task-subdel task-edit-btn');
    editBtn.type = 'button';
    editBtn.innerHTML = EDIT_SVG;
    editBtn.title = `Editar «${task.text}»`;
    editBtn.setAttribute('aria-label', editBtn.title);
    editBtn.setAttribute('aria-haspopup', 'dialog');
    editBtn.onclick = () => openTaskForm({ task });

    row.append(chk, body, del, editBtn);
    return row;
  };

  const root = el('div', 'tasks-view tasks-clean-page');

  // --- Cabecera limpia: título + botón + Nueva tarea ---
  const topBar = el('header', 'tasks-topbar tasks-topbar-row');
  const titleWrap = el('div', 'tasks-header-title');
  titleWrap.append(
    el('h2', '', 'Tareas'),
    el('p', 'tasks-subtitle', 'Tus pendientes organizados por bloque y en la bandeja general.'),
  );
  const addBtn = el('button', 'tasks-add-btn', '+ Nueva tarea');
  addBtn.type = 'button';
  addBtn.setAttribute('aria-haspopup', 'dialog');
  addBtn.onclick = () => openTaskForm({
    blocks: scheduleBlocks
      .filter((b) => !b.struck)
      .map((b) => {
        const subj = b.subject ? subjects.get(b.subject) : null;
        const color = b.kind === 'examen'
          ? 'var(--lacre)'
          : (b.color || subj?.color || 'var(--normal-color)');
        return { id: b.id, label: b.text, meta: formatBlockMeta(b), color };
      }),
  });
  topBar.append(titleWrap, addBtn);
  root.append(topBar);

  // --- Espacio de trabajo directo en 2 columnas (sin sub-pestañas) ---
  const workspace = el('div', 'tasks-workspace');

  // Columna izquierda: Tareas dentro de bloques del horario y exámenes próximos
  const horizonDays = Number(data?.settings?.upcomingDays) || 20;
  const colMain = el('div', 'tasks-col-main');
  const secBlocks = el('section', 'tasks-section');
  const blocksWithTasks = scheduleBlocks.filter((b) => pendingParents.has(b.id) || b.kind === 'examen');
  const blkHead = el('div', 'tasks-section-head');
  blkHead.append(el('h3', '', 'En tus bloques'));
  secBlocks.append(blkHead);

  const { todayBlocks, upcomingBlocks } = splitBlocksBySchedule(blocksWithTasks, today, linkedByBlock, { horizonDays });

  if (!todayBlocks.length && !upcomingBlocks.length) {
    secBlocks.append(el('p', 'tasks-empty', 'No tienes tareas pendientes ni exámenes próximos dentro del rango configurado.'));
  } else {
    const makeBlockCard = ({ block, nextDay, tasks }) => {
      const subj = block.subject ? subjects.get(block.subject) : null;
      const linked = tasks || linkedByBlock.get(block.id) || [];
      const isExam = block.kind === 'examen';
      const color = isExam ? 'var(--lacre)' : (block.color || subj?.color || 'var(--normal-color)');

      const group = el('article', `task-block-group${linked.length ? ' has-tasks' : ''}`);
      group.dataset.taskId = block.id;
      group.style.setProperty('--blk-color', color);

      const head = el('div', 'task-block-head');
      const left = el('div', 'task-block-left');
      const info = el('div', 'task-main');
      const titleLine = el('div', 'task-title-line');
      titleLine.append(el('span', 'task-block-title', block.text));
      if (isExam) titleLine.append(el('span', 'task-exam-suffix', '· Examen'));
      info.append(titleLine);
      left.append(info);

      const right = el('div', 'task-actions');
      const targetDay = nextDay || D.nextOccurrence(block, today);
      if (targetDay) {
        const jumpBtn = el('button', 'task-jump-btn');
        jumpBtn.type = 'button';
        jumpBtn.title = 'Abrir este día en el horario';
        const iconSpan = el('span', 'task-jump-icon');
        iconSpan.innerHTML = CALENDAR_SVG;
        jumpBtn.append(iconSpan, el('span', '', 'Ver día'));
        jumpBtn.onclick = () => onJumpToDay?.(targetDay, block.id);
        right.append(jumpBtn);
      }
      head.append(left, right);
      group.append(head);

      if (linked.length) {
        const subList = el('div', 'task-block-flat-list');
        for (const t of linked) subList.append(makeTaskRow(t, { parentBlock: block }));
        group.append(subList);
      }
      return group;
    };

    const upcomingLabel = horizonDays >= 365 ? 'Próximos' : `Próximos · ${horizonDays} días`;
    const blockSections = el('div', 'tasks-inbox-groups');
    const buckets = [
      { label: 'Hoy', dot: 'var(--accent)', items: todayBlocks, empty: 'Sin bloques con tareas hoy.' },
      { label: upcomingLabel, dot: 'var(--ink-soft)', items: upcomingBlocks, empty: 'Sin bloques próximos en este rango.' },
    ];
    for (const bucket of buckets) {
      const box = el('div', 'tasks-inbox-group');
      const head = el('div', 'tasks-inbox-group-head');
      const dot = el('span', 'tasks-inbox-dot');
      dot.style.background = bucket.dot;
      head.append(dot, el('span', 'tasks-inbox-group-title', bucket.label));
      box.append(head);
      if (!bucket.items.length) {
        box.append(el('p', 'tasks-inbox-empty', bucket.empty));
      } else {
        const groups = el('div', 'task-block-groups');
        for (const entry of bucket.items) groups.append(makeBlockCard(entry));
        box.append(groups);
      }
      blockSections.append(box);
    }
    secBlocks.append(blockSections);
  }
  colMain.append(secBlocks);

  // Columna derecha: Bandeja general (sin bloque) + Completadas plegable
  const colSide = el('div', 'tasks-col-side');

  const looseTasks = items.filter((t) => !t.struck && isInboxItem(t));
  const secLoose = el('section', 'tasks-section');
  const looseHead = el('div', 'tasks-section-head');
  looseHead.append(el('h3', '', 'Bandeja general'));
  secLoose.append(looseHead);

  if (!looseTasks.length) {
    secLoose.append(el('p', 'tasks-empty', 'Sin tareas sueltas pendientes.'));
  } else {
    const list = el('div', 'tasks-list');
    for (const t of looseTasks) list.append(makeTaskRow(t));
    secLoose.append(list);
  }
  colSide.append(secLoose);

  workspace.append(colMain, colSide);
  root.append(workspace);

  container.replaceChildren(root);
  root.scrollTop = scrollTop;
}
