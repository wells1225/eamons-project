'use strict';

const byId = id => document.getElementById(id);
const lessons = { dh: diffieHellman, rsa, ecc };
const guide = document.querySelector('dialog');
const play = byId('play');
const curves = createCurveView(recalculate);
let lesson;
let steps = [];
let cursor = 0;
let timer = null;

function selectLesson(id) {
  lesson = lessons[id];
  for (const button of byId('lessons').children) {
    button.setAttribute('aria-pressed', button.id === id);
  }
  byId('workbench').hidden = lesson !== ecc;
  document.querySelector('.panels').classList.toggle('ecc', lesson === ecc);
  document.querySelector('.panels').classList.remove('real');
  byId('geometry').hidden = true;
  byId('diagram-title').lastChild.textContent = ' Exchange diagram';
  byId('title').textContent = lesson.title;
  byId('description').textContent = lesson.description;
  byId('parameters').innerHTML = lesson.parameters.map(value => `<span>${value}</span>`).join('');

  for (const [person, { input, fixed, rows }] of Object.entries(lesson.people)) {
    const name = byId(person).querySelector('h3').textContent;
    const field = input ? `
      <label for="${input.id}">${input.label} <small>(${input.min}–${input.max})</small></label>
      <div class="editable">
        <button data-change="-1" aria-label="Decrease ${name}’s ${input.label}">−</button>
        <input id="${input.id}" type="text" inputmode="numeric" autocomplete="off"
          aria-label="${name}’s ${input.label}, ${input.min} to ${input.max}" value="${input.initial}">
        <button data-change="1" aria-label="Increase ${name}’s ${input.label}">+</button>
      </div>` : `<span>${fixed.label}</span><strong>${fixed.value}</strong>`;
    const values = byId(person).querySelector('.values');
    values.innerHTML = `
      <div class="private"><svg aria-hidden="true"><use href="#lock"/></svg>${field}</div>
      <dl>${rows.map(label => `<div><dt>${label}</dt><dd></dd></div>`).join('')}</dl>`;
    if (input) {
      const box = byId(input.id);
      box.addEventListener('input', recalculate);
      for (const button of values.querySelectorAll('button')) {
        button.onclick = () => {
          const next = box.getAttribute('aria-invalid') === 'true'
            ? input.initial : Number(box.value) + Number(button.dataset.change);
          box.value = Math.min(input.max, Math.max(input.min, next));
          recalculate();
        };
      }
    }
  }
  if (lesson === ecc) curves.reset();
  else recalculate();
}

function recalculate() {
  pause();
  const numbers = lesson === ecc ? curves.inputs() : {};
  const errors = [];
  for (const { input } of Object.values(lesson.people)) {
    if (!input) continue;
    const box = byId(input.id);
    const number = Number(box.value);
    const valid = /^\d+$/.test(box.value) && number >= input.min && number <= input.max;
    box.setAttribute('aria-invalid', !valid);
    if (!valid) errors.push(`Enter a whole number from ${input.min} to ${input.max} for ${input.id}.`);
    if (numbers) numbers[input.id] = number;
  }
  byId('error').textContent = errors.join(' ');
  steps = errors.length || !numbers ? [] : lesson.trace(numbers);
  byId('steps').replaceChildren();
  byId('messages').replaceChildren();
  steps.forEach(({ title, message }, index) => {
    const row = document.createElement('div');
    row.className = 'step';
    row.innerHTML = `
      <button aria-controls="math-${index}"><span class="number">${index + 1}</span><span class="name">${title}</span>
        <svg aria-hidden="true"><use href="#forward"/></svg>
      </button>
      <div class="details" id="math-${index}" hidden></div>`;
    row.querySelector('button').onclick = () => seek(index);
    byId('steps').append(row);
    if (message) {
      const packet = document.createElement('button');
      packet.className = 'packet ' + message.from;
      packet.dataset.index = index;
      packet.onclick = () => seek(index);
      packet.append(document.createElement('span'));
      byId('messages').append(packet);
    }
  });
  if (!steps.length) byId('steps').textContent = byId('curve-error').textContent && lesson === ecc
    ? 'Choose a valid curve to see its calculations.' : 'Correct the highlighted input to see the calculations.';
  render(0);
}

function equation(text) {
  return text.replace(/\^(\w+)/g, '<span class="visually-hidden"> to the power of </span><sup>$1</sup>');
}

function render(index) {
  cursor = index;
  const step = steps[cursor];
  if (lesson === ecc) curves.render(step);
  byId('count').textContent = step ? `Step ${cursor + 1} of ${steps.length}` : 'Paused';
  byId('back').setAttribute('aria-disabled', !cursor);
  byId('next').setAttribute('aria-disabled', cursor >= steps.length - 1);
  byId('reset').disabled = play.disabled = !step;
  for (const person of Object.keys(lesson.people)) {
    byId(person).querySelectorAll('dd').forEach((cell, i) => {
      cell.textContent = step?.[person][i] ?? '—';
      cell.classList.toggle('known', step?.[person][i] != null);
    });
  }

  for (const packet of byId('messages').children) {
    const i = Number(packet.dataset.index);
    const { title, message } = steps[i];
    const sent = i <= cursor;
    packet.classList.toggle('sent', sent);
    packet.setAttribute('aria-current', i === cursor ? 'step' : 'false');
    packet.firstChild.textContent = sent ? message.text : message.symbol;
    packet.setAttribute('aria-label', sent ? `${title}, ${message.text}` : `${message.symbol}, jump to step ${i + 1}, ${title}`);
  }
  byId('steps').querySelectorAll('.step').forEach((row, i) => {
    const detail = row.querySelector('.details');
    const selected = i === cursor;
    row.classList.toggle('past', i < cursor);
    row.firstElementChild.setAttribute('aria-expanded', selected);
    row.firstElementChild.setAttribute('aria-current', selected ? 'step' : 'false');
    detail.hidden = !selected;
    detail.innerHTML = selected ? `
      <h3>${step.title}</h3>
      <div class="math">${equation(step.formula)}<strong>${equation(step.calculation)}</strong></div>
      <p>${step.explanation}</p>` : '';
    if (selected && step.multiples?.length > 1) {
      curves.showMultiples(detail, step.multiples);
      detail.querySelector('input').addEventListener('input', pause);
    }
    if (selected && step.experiment) {
      const { id, value, prompt } = step.experiment;
      const button = document.createElement('button');
      button.className = 'experiment';
      button.textContent = `${prompt} Try ${id} = ${value}`;
      button.onclick = () => {
        const field = byId(id);
        field.value = value;
        recalculate();
        field.focus();
      };
      detail.append(button);
    }
  });
  byId('announce').textContent = step
    ? `${byId('count').textContent}. ${step.title}. ${step.calculation.replaceAll('^', ' to the power of ')}. ${step.explanation}`
    : '';
}

function pause() {
  clearInterval(timer);
  timer = null;
  play.querySelector('use').setAttribute('href', '#start');
  play.querySelector('span').textContent = 'Play';
}

function seek(index) {
  if (!steps[index]) return;
  pause();
  render(index);
}

function togglePlayback() {
  if (timer !== null) return pause();
  if (!steps.length) return;
  if (cursor === steps.length - 1) render(0);
  play.querySelector('use').setAttribute('href', '#pause');
  play.querySelector('span').textContent = 'Pause';
  timer = setInterval(() => {
    render(cursor + 1);
    if (cursor === steps.length - 1) pause();
  }, 4500);
}

byId('example').onclick = () => selectLesson('ecc');
byId('back').onclick = () => seek(cursor - 1);
byId('next').onclick = () => seek(cursor + 1);
byId('reset').onclick = () => seek(0);
play.onclick = togglePlayback;
for (const id of Object.keys(lessons)) {
  byId(id).onclick = () => {
    if (lesson !== lessons[id]) selectLesson(id);
  };
}
byId('guide').onclick = () => {
  pause();
  guide.showModal();
};
byId('close').onclick = () => guide.close();
document.addEventListener('keydown', event => {
  if (event.defaultPrevented || guide.open || event.altKey || event.ctrlKey || event.metaKey ||
      event.shiftKey || !steps.length || event.target.matches('input, select')) return;
  if (event.key === 'ArrowLeft') seek(cursor - 1);
  else if (event.key === 'ArrowRight') seek(cursor + 1);
  else if (event.key === ' ' && !event.target.closest('button')) {
    if (!event.repeat) togglePlayback();
  } else return;
  event.preventDefault();
});
selectLesson('dh');
