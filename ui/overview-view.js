import { diffDays, endTimeLabel, hhmm, prettyDay } from './dates.js';
import { overviewForToday } from './agenda-overview.js';

const longDate = new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric', month: 'long' });
const CHECK_SVG = '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>';
const ARROW_SVG = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="7" y1="17" x2="17" y2="7"></line><polyline points="7 7 17 7 17 17"></polyline></svg>';

const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null && text !== '') node.textContent = text;
  return node;
};

function action(label, cls, onClick) {
  const button = el('button', cls, label);
  button.type = 'button';
  button.onclick = onClick;
  return button;
}

function countdownBadge(targetDay, today) {
  const dd = diffDays(today, targetDay);
  if (dd < 0) return { label: `Hace ${Math.abs(dd)} d`, tone: 'overdue' };
  if (dd === 0) return { label: 'Hoy', tone: 'urgent' };
  if (dd === 1) return { label: 'Mañana', tone: 'urgent' };
  return { label: `En ${dd} días`, tone: dd <= 3 ? 'soon' : 'normal' };
}

export function renderTodayView(container, { data, openBlock, openTasks, openSchedule, completeTask, openTask }) {
  const now = new Date();
  const { day, blocks, deadlines, tasks } = overviewForToday(data, now);
  const subjectsByName = new Map((data?.subjects || []).map((s) => [s.name, s]));
  const thingsById = new Map((data?.things || []).map((t) => [t.id, t]));

  const root = el('div', 'today-view');

  const header = el('header', 'today-header');
  const headLeft = el('div', 'today-header-left');
  const formatted = longDate.format(now);
  const dateLabel = `${formatted[0].toUpperCase()}${formatted.slice(1)}`;
  const heading = el('h3', '', dateLabel);
  heading.tabIndex = -1;
  headLeft.append(heading, el('p', 'tasks-subtitle', 'Lo que queda del día y lo que vence pronto.'));

  const stats = el('div', 'today-stats');
  const makeStat = (count, singular, plural, tone = '') => {
    const pill = el('span', `today-stat${tone ? ` is-${tone}` : ''}`);
    pill.append(el('span', 'today-stat-num', String(count)), el('span', 'today-stat-lbl', count === 1 ? singular : plural));
    return pill;
  };
  stats.append(
    makeStat(blocks.length, 'bloque', 'bloques', blocks.some((b) => b.ongoing) ? 'active' : ''),
    makeStat(deadlines.length, 'aviso', 'avisos', deadlines.length ? 'alert' : ''),
    makeStat(tasks.length, 'tarea', 'tareas'),
  );
  header.append(headLeft, stats);
  root.append(header);

  function panel(title, linkLabel, onLink, bodyEl) {
    const card = el('section', 'today-panel');
    const head = el('div', 'today-panel-head');
    const left = el('div', 'today-panel-title');
    left.append(el('h4', '', title));
    head.append(left);
    if (onLink) {
      const link = action('', 'today-panel-link', onLink);
      link.append(el('span', '', linkLabel));
      const icon = el('span', 'task-jump-icon');
      icon.innerHTML = ARROW_SVG;
      link.append(icon);
      head.append(link);
    }
    card.append(head, bodyEl);
    return card;
  }

  // --- Panel 1 (Izquierda): Agenda de hoy (Próximos bloques) ---
  let blocksBody;
  if (!blocks.length) {
    blocksBody = el('div', 'today-empty-box', 'No quedan bloques programados para lo que resta de hoy.');
  } else {
    blocksBody = el('ul', 'today-list');
    for (const block of blocks) {
      const src = thingsById.get(block.id);
      const subj = block.subjectName ? subjectsByName.get(block.subjectName) : null;
      const color = src?.kind === 'examen'
        ? 'var(--lacre)'
        : src?.kind === 'entrega'
          ? 'var(--amber)'
          : (subj?.color || 'var(--accent)');

      const li = el('li', `today-row today-block-row${block.ongoing ? ' is-ongoing' : ''}`);
      const btn = action('', 'today-row-btn', () => openBlock(block.id, block.occurrenceDay));

      const timeCol = el('div', 'today-time-col');
      timeCol.append(el('span', 'today-time-range', `${hhmm(block.from)} – ${endTimeLabel(block.to)}`));
      if (block.ongoing) timeCol.append(el('span', 'today-live-tag', 'En curso'));

      const bar = el('span', 'today-color-bar');
      bar.style.background = color;

      const main = el('div', 'today-row-main');
      main.append(el('span', 'today-row-title', block.title));
      const subText = block.subjectName && block.subjectName.toLowerCase() !== block.title.trim().toLowerCase()
        ? block.subjectName
        : null;
      if (subText) main.append(el('span', 'today-row-meta', subText));

      const chev = el('span', 'today-row-chev', '›');
      chev.setAttribute('aria-hidden', 'true');

      btn.append(timeCol, bar, main, chev);
      li.append(btn);
      blocksBody.append(li);
    }
  }

  // --- Panel 2 (Derecha arriba): Entregas y exámenes ---
  let deadlinesBody;
  if (!deadlines.length) {
    deadlinesBody = el('div', 'today-empty-box', 'Sin entregas ni importantes en los próximos 7 días.');
  } else {
    deadlinesBody = el('ul', 'today-list');
    for (const d of deadlines) {
      const isExam = d.kind === 'examen';
      const cd = countdownBadge(d.day, day);
      const li = el('li', 'today-row');
      const btn = action('', 'today-row-btn', () => openBlock(d.id, d.day));

      const dot = el('span', 'today-dot');
      dot.style.background = isExam ? 'var(--lacre)' : 'var(--amber)';

      const main = el('div', 'today-row-main');
      const titleLine = el('div', 'today-title-line');
      titleLine.append(
        el('span', 'today-row-title', d.title),
        el('span', `task-kind-tag ${isExam ? 'task-kind-exam' : 'task-kind-priority'}`, isExam ? 'Importante' : 'Prioritario'),
      );
      main.append(titleLine);

      const metaBits = [
        d.day < day ? 'Fuera de plazo' : null,
        prettyDay(d.day, day),
        d.start != null ? hhmm(d.start) : null,
        d.subjectName && d.subjectName.toLowerCase() !== d.title.trim().toLowerCase() ? d.subjectName : null,
      ].filter(Boolean);
      if (metaBits.length) main.append(el('span', 'today-row-meta', metaBits.join(' · ')));

      const badge = el('span', `today-cd-badge is-${cd.tone}`, cd.label);
      btn.append(dot, main, badge);
      li.append(btn);
      deadlinesBody.append(li);
    }
  }

  // --- Panel 3 (Derecha abajo): Tareas pendientes ---
  let tasksBody;
  if (!tasks.length) {
    tasksBody = el('div', 'today-empty-box', 'No tienes tareas pendientes para hoy.');
  } else {
    tasksBody = el('ul', 'today-list');
    for (const task of tasks) {
      const src = thingsById.get(task.id);
      const li = el('li', 'today-row today-task-row');

      const chk = el('button', 'task-subcheck today-task-chk');
      chk.type = 'button';
      chk.innerHTML = CHECK_SVG;
      chk.title = 'Completar tarea';
      chk.setAttribute('aria-label', `Completar «${task.title}»`);
      chk.onclick = () => {
        completeTask(task.id, task.day);
        document.querySelector('#todayView .today-header h3')?.focus({ preventScroll: true });
      };

      const btn = action('', 'today-row-btn today-task-btn', () => openTask(task.id));
      const main = el('div', 'today-row-main');
      main.append(el('span', 'today-row-title', task.title));
      const metaBits = [
        task.parentName,
        task.day ? prettyDay(task.day, day) : 'Sin fecha',
        !task.parentName && task.subjectName ? task.subjectName : null,
      ].filter(Boolean);
      if (metaBits.length) main.append(el('span', 'today-row-meta', metaBits.join(' · ')));
      if (src?.notes) {
        const lineEnd = src.notes.indexOf('\n');
        const firstLine = lineEnd === -1 ? src.notes : src.notes.slice(0, lineEnd);
        main.append(el('span', 'today-task-note', firstLine));
      }

      const chev = el('span', 'today-row-chev', '›');
      chev.setAttribute('aria-hidden', 'true');

      btn.append(main, chev);
      li.append(chk, btn);
      tasksBody.append(li);
    }
  }

  // --- Distribución en 2 columnas limpias ---
  const grid = el('div', 'today-grid');
  const colLeft = el('div', 'today-col-main');
  const colRight = el('div', 'today-col-side');

  colLeft.append(panel('Por hacer', 'Ver pendientes', openTasks, tasksBody));
  colRight.append(
    panel('Agenda de hoy', 'Ver horario', () => openSchedule(day), blocksBody),
    panel('Entregas e importantes', null, null, deadlinesBody),
  );

  grid.append(colLeft, colRight);
  root.append(grid);

  container.replaceChildren(root);
}
