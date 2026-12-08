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

function blockOption(block) {
  const option = document.createElement('option');
  option.value = block?.id ?? '';
  const swatch = document.createElement('span');
  swatch.className = 'block-category-color';
  swatch.setAttribute('aria-hidden', 'true');
  if (block) swatch.style.backgroundColor = block.color || 'var(--normal-color)';
  else swatch.classList.add('is-empty');

  const body = document.createElement('span');
  body.className = 'block-option-body';
  const name = document.createElement('span');
  name.className = 'block-category-name';
  name.textContent = block ? block.label : 'Bandeja general';
  body.append(name);
  if (block?.meta) {
    const meta = document.createElement('span');
    meta.className = 'block-option-meta';
    meta.textContent = block.meta;
    body.append(meta);
  }
  option.append(swatch, body);
  return option;
}

export function setBlockOptions(select, blocks, selectedId = '') {
  const button = document.createElement('button');
  button.type = 'button';
  button.append(document.createElement('selectedcontent'));
  const choices = [null, ...blocks];
  select.replaceChildren(button, ...choices.map(blockOption));
  select.value = blocks.some((b) => b.id === selectedId) ? selectedId : '';
}
