'use strict';

// Read the composition table so the chart and the published counts stay in sync.
const compositionGroups = [
  ['zero', 'zero valid ordinary descriptions'],
  ['one', 'one valid ordinary description'],
  ['multiple', 'two or more valid ordinary descriptions']
];
const compositionVariants = all('.coverage-table thead th').slice(1).map(cell => cell.textContent);
const compositionTotals = all('[data-composition="questions"] td').map(cell => Number(cell.textContent));
function inspectComposition(button) {
  all('.answer-segment').forEach(segment => segment.setAttribute('aria-pressed', String(segment === button)));
  const {variant, count, total, kind} = button.dataset;
  const label = compositionGroups.find(group => group[0] === kind)[1];
  $('#distribution-readout').textContent = `${variant} · ${count} of ${total} questions (${(100 * Number(count) / Number(total)).toFixed(1)}%) have ${label}.` + (kind === 'zero' ? ' Their correct selection is “None of the above.”' : '');
}
compositionVariants.forEach((variant, index) => {
  const total = compositionTotals[index];
  const row = element('div', 'answer-row');
  const label = element('div', 'answer-row-label');
  label.append(element('strong', '', variant), element('span', '', total + ' questions'));
  const bar = element('div', 'distribution-bar');
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', variant + ': number of valid ordinary descriptions');
  compositionGroups.forEach(([kind, description]) => {
    const count = Number(all(`[data-composition="${kind}"] td`)[index].textContent);
    const percent = 100 * count / total;
    const button = element('button', 'answer-segment answer-' + kind);
    button.type = 'button';
    Object.assign(button.dataset, {variant, count, total, kind});
    button.style.width = percent + '%';
    button.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-label', `${variant}: ${count} questions, ${percent.toFixed(1)} percent, ${description}`);
    button.append(element('strong', '', count));
    if (kind === 'multiple') button.append(element('span', '', percent.toFixed(1) + '%'));
    button.addEventListener('pointerenter', () => inspectComposition(button));
    button.addEventListener('focus', () => inspectComposition(button));
    button.addEventListener('click', () => inspectComposition(button));
    bar.append(button);
  });
  row.append(label, bar);
  $('#answer-bars').append(row);
});
inspectComposition($('.answer-segment[data-variant="Base"][data-kind="multiple"]'));

const pipelineDetails = {
  targets: [
    ['Choose a target with several spatial anchors', 'Annotators select images from eight sources and write questions about objects that can be located in several ways.'],
    ['Rewrite relation annotations around one target', 'TCR-QAS uses images and relation annotations from 3DSRBench to form questions about a single target.']
  ],
  candidates: [
    ['Keep distinct descriptions of the same target', 'Seven VLMs propose descriptions using different spatial anchors and levels of detail. Annotators use semantic clusters to remove equivalent paraphrases and retain distinct descriptions.'],
    ['Generate a pool of candidate descriptions', 'The training track shares the seven-VLM candidate-generation step. Descriptions of each target form the candidate pool for the subsequent label review.']
  ],
  review: [
    ['Review each candidate with two people', 'Two reviewers check each benchmark candidate. Disputed labels are discarded before the final questions are assembled.'],
    ['Retain unanimous labels, then audit a sample', 'Three VLMs label candidates independently. A human audit of 500 sampled training questions finds 95% candidate-label agreement with the retained unanimous labels.']
  ],
  assembly: [
    ['Pair Base with reviewed transformations', 'Descriptions of one target become a multi-select question with a “None of the above” option. The 495 Base questions are paired with reviewed Augmented counterparts.'],
    ['Assemble the separate training pool', 'TCR-QAS produces 1,786 questions and 8,288 ordinary descriptions for SFT and GRPO. Each question groups descriptions of a single target and includes “None of the above.”']
  ]
};
const pipelineTabs = all('.pipeline-tabs [role="tab"]');
function setPipelineStage(button, focus = false) {
  const stage = button.dataset.stage;
  $('.pipeline-lab').dataset.stage = stage;
  pipelineTabs.forEach(tab => {
    const active = tab === button;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
  });
  all('.pipeline-node').forEach(node => node.classList.toggle('is-active', node.dataset.node === stage));
  ['bench', 'train'].forEach((track, index) => {
    $('#pipeline-' + track + '-title').textContent = pipelineDetails[stage][index][0];
    $('#pipeline-' + track + '-copy').textContent = pipelineDetails[stage][index][1];
  });
  $('#pipeline-detail').setAttribute('aria-labelledby', button.id);
  if (focus) button.focus();
}
pipelineTabs.forEach((button, index) => {
  button.addEventListener('click', () => setPipelineStage(button));
  button.addEventListener('keydown', event => {
    let next;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % pipelineTabs.length;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index + pipelineTabs.length - 1) % pipelineTabs.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = pipelineTabs.length - 1;
    if (next !== undefined) { event.preventDefault(); setPipelineStage(pipelineTabs[next], true); }
  });
});

