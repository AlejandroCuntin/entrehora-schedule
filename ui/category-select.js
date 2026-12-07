import { isSubjectHiddenOn } from './agenda-overview.js';

function categoryOption(subject) {
  const option = document.createElement('option');
  option.value = subject?.id ?? '';
  const swatch = document.createElement('span');
  swatch.className = 'block-category-color';
  swatch.setAttribute('aria-hidden', 'true');
  if (subject) swatch.style.backgroundColor = subject.color || 'var(--accent)';
  else swatch.classList.add('is-empty');
  const name = document.createElement('span');
  name.className = 'block-category-name';
  name.textContent = subject ? `${subject.name}${isSubjectHiddenOn(subject) ? ' (archivada)' : ''}` : 'Sin categoría';
  option.append(swatch, name);
  return option;
}

export function setCategoryOptions(select, subjects, selectedId, { allowNone = false } = {}) {
  const button = document.createElement('button');
  button.type = 'button';
  button.append(document.createElement('selectedcontent'));
  const choices = allowNone ? [null, ...subjects] : subjects;
  select.replaceChildren(button, ...choices.map(categoryOption));
  if (subjects.some((subject) => subject.id === selectedId)) select.value = selectedId;
}
