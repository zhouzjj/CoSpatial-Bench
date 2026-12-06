'use strict';

const $ = (selector) => document.querySelector(selector);
const all = (selector) => Array.from(document.querySelectorAll(selector));
const element = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};
function setPressed(selector, active) {
  all(selector).forEach(button => button.setAttribute('aria-pressed', String(button === active)));
}

// Track reading position, including changes in the height of interactive sections.
const progressFill = $('#reading-progress-fill');
const sectionLinks = all('header nav a');
const navSections = sectionLinks.map(link => ({link, section: $(link.getAttribute('href'))}));
let progressFrame = 0;
function updateReadingProgress() {
  if (progressFrame) return;
  progressFrame = requestAnimationFrame(() => {
    const distance = document.documentElement.scrollHeight - window.innerHeight;
    const fraction = distance > 0 ? Math.min(1, Math.max(0, window.scrollY / distance)) : 0;
    progressFill.style.transform = `scaleX(${fraction})`;
    const readingLine = $('header').getBoundingClientRect().height + 24;
    let current = null;
    navSections.forEach(item => {
      if (item.section.getBoundingClientRect().top <= readingLine) current = item.link;
    });
    if (fraction >= .999 && distance > 0) current = sectionLinks[sectionLinks.length - 1];
    sectionLinks.forEach(link => {
      if (link === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    progressFrame = 0;
  });
}
window.addEventListener('scroll', updateReadingProgress, {passive: true});
window.addEventListener('resize', updateReadingProgress);
window.addEventListener('load', updateReadingProgress);
new ResizeObserver(updateReadingProgress).observe(document.body);
updateReadingProgress();

// Compare a correct subset with the complete gold set from the paper teaser.
const relationStory = $('#relation-story');
all('[data-relation-mode]').forEach(button => button.addEventListener('click', () => {
  const single = button.dataset.relationMode === 'single';
  relationStory.dataset.selection = single ? 'single' : 'complete';
  setPressed('[data-relation-mode]', button);
  $('#relation-selection').textContent = single ? 'Correct subset: {A}' : 'Complete set: {A, B, C, E}';
  $('#relation-explanation').textContent = single
    ? 'A is valid, but B, C and E are missing. A correct description does not establish complete recognition.'
    : 'All four valid descriptions are included. The unsupported options D, F and G are left out.';
}));
const relationMotionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
let relationVisible = false;
function updateRelationMotion() {
  relationStory.dataset.motion = relationVisible && !document.hidden && !relationMotionPreference.matches ? 'active' : 'still';
}
new IntersectionObserver(entries => {
  relationVisible = entries[0].isIntersecting;
  updateRelationMotion();
}, {threshold: 0}).observe(relationStory);
document.addEventListener('visibilitychange', updateRelationMotion);
relationMotionPreference.addEventListener('change', updateRelationMotion);

let splitFilter = 'All';
let firstCard = 0;
const small = window.matchMedia('(max-width:490px)');
const medium = window.matchMedia('(max-width:740px)');
function renderCards() {
  const filtered = examples.filter(example => splitFilter === 'All' || splitFilter === example.split);
  const count = small.matches ? 1 : medium.matches ? 2 : 3;
  const maxStart = Math.max(0, filtered.length - count);
  firstCard = Math.max(0, Math.min(firstCard, maxStart));
  const shown = filtered.slice(firstCard, firstCard + count);
  const cards = shown.map(example => {
    const card = element('button', 'card');
    card.type = 'button';
    card.setAttribute('aria-haspopup','dialog');
    const picture = element('span', example.image === 'matrix' ? 'pic contain' : 'pic');
    const img = element('img');
    img.src = 'assets/' + example.image + '.webp';
    img.alt = example.alt;
    img.loading = 'lazy';
    picture.append(img);
    const copy = element('span', 'card-copy');
    const arrow = element('span', 'card-arrow', '↗');
    arrow.setAttribute('aria-hidden', 'true');
    copy.append(element('span','card-tag',example.split + ' · ' + example.type), element('span','card-title',example.title), arrow);
    card.append(picture, copy);
    card.addEventListener('click', () => openExample(example));
    return card;
  });
  $('#cards').replaceChildren(...cards);
  $('#gallery-count').textContent = 'Showing ' + (firstCard + 1) + (shown.length > 1 ? '–' + (firstCard + shown.length) : '') + ' of ' + filtered.length + ' examples';
  $('#prev').disabled = firstCard === 0;
  $('#next').disabled = firstCard === maxStart;
}
all('[data-filter]').forEach(button => button.addEventListener('click', () => {
  splitFilter = button.dataset.filter;
  firstCard = 0;
  setPressed('[data-filter]',button);
  renderCards();
}));
$('#prev').addEventListener('click', () => { firstCard--; renderCards(); });
$('#next').addEventListener('click', () => { firstCard++; renderCards(); });
small.addEventListener('change', renderCards);
medium.addEventListener('change', renderCards);
renderCards();

const quiz = $('#quiz');
let currentExample;
const letter = index => String.fromCharCode(65 + index);
function openExample(example) {
  currentExample = example;
  $('#quiz-title').textContent = example.question;
  $('#quiz-tag').textContent = example.split + ' / ' + example.type;
  $('#quiz-image').src = 'assets/' + example.image + '.webp';
  $('#quiz-image').alt = example.alt;
  $('#feedback').textContent = '';
  $('#options').replaceChildren(...example.options.map((text, index) => {
    const label = element('label', 'choice');
    const checkbox = element('input');
    checkbox.type = 'checkbox';
    checkbox.name = 'choice';
    checkbox.value = index;
    const copy = element('span', 'choice-copy');
    const status = element('span', 'choice-status');
    status.hidden = true;
    copy.append(element('span', '', text), status);
    label.append(checkbox, element('strong', '', letter(index)), copy);
    return label;
  }));
  const index = examples.indexOf(example);
  $('#quiz-position').textContent = 'Example ' + (index + 1) + ' of ' + examples.length;
  $('#quiz-prev').disabled = index === 0;
  $('#quiz-next').disabled = index === examples.length - 1;
  if (!quiz.open) quiz.showModal();
  quiz.scrollTop = 0;
}
all('[data-example]').forEach(button => {
  button.addEventListener('click', () => {
    openExample(examples.find(example => example.image === button.dataset.example));
  });
});

$('#close').addEventListener('click', () => quiz.close());
for (const [id, direction] of [['#quiz-prev', -1], ['#quiz-next', 1]]) {
  $(id).addEventListener('click', () => {
    const next = examples[examples.indexOf(currentExample) + direction];
    if (!next) return;
    openExample(next);
    $('#quiz-title').focus({preventScroll: true});
  });
}
quiz.addEventListener('click', event => {
  if (event.target !== quiz) return;
  const box = quiz.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) quiz.close();
});
$('#quiz-form').addEventListener('change', () => {
  $('#feedback').textContent = '';
  all('.choice').forEach(option => {
    option.classList.remove('correct', 'incorrect', 'missed');
    const status = option.querySelector('.choice-status');
    status.textContent = '';
    status.hidden = true;
  });
});
$('#quiz-form').addEventListener('submit', event => {
  event.preventDefault();
  const choices = all('#options input');
  if (!choices.some(choice => choice.checked)) {
    $('#feedback').textContent = 'Choose at least one option.';
    choices[0].focus();
    return;
  }
  const key = currentExample.gold;
  let exact = true;
  choices.forEach((input, index) => {
    const valid = key.includes(index);
    if (valid !== input.checked) exact = false;
    const option = input.closest('label');
    option.classList.toggle('correct', valid && input.checked);
    option.classList.toggle('missed', valid && !input.checked);
    option.classList.toggle('incorrect', !valid && input.checked);
    const status = option.querySelector('.choice-status');
    status.textContent = valid ? (input.checked ? 'Correct selection' : 'Missed valid option') : (input.checked ? 'False selection' : '');
    status.hidden = !status.textContent;
  });
  $('#feedback').textContent = (exact ? 'Exact match. ' : 'Correct set: ' + key.map(letter).join(', ') + '. ') + currentExample.explanation;
});

$('#copy').addEventListener('click', async () => {
  const text = $('#bib').textContent;
  let copied = false;
  try {
    await navigator.clipboard.writeText(text);
    copied = true;
  } catch {
    const range = document.createRange();
    range.selectNodeContents($('#bib'));
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    try { copied = document.execCommand('copy'); } catch { /* Text remains selected. */ }
    if (copied) selection.removeAllRanges();
  }
  $('#copy-label').textContent = copied ? 'Copied ✓' : 'Text selected';
  $('#copy-status').textContent = copied ? 'Citation copied to clipboard.' : 'Citation selected. Use your copy shortcut.';
  setTimeout(() => { $('#copy-label').textContent = 'Copy'; }, 2400);
});
