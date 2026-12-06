'use strict';

// Figure 1 has six ordinary descriptions and one none-of-the-above option.
const laptopOptions = [
  ['A', 'At the center of the wooden dining table, in front of the red vase.', true],
  ['B', 'In front of the open laptop, closer to the viewer.', true],
  ['C', 'On the dining table in the middle of the room, with black headphones resting on it.', true],
  ['D', 'On the table, between the silver router and the red vase.', false],
  ['E', 'Directly under the black headphones on the table.', true],
  ['F', 'To the left of the open laptop.', false],
  ['G', 'None of the above options is correct (⊥).', false]
];

function laptopScores(selected) {
  const ordinary = laptopOptions.filter(([id]) => id !== 'G');
  const goldCount = ordinary.filter(([, , valid]) => valid).length;
  const incorrectCount = ordinary.length - goldCount;
  const truePos = ordinary.filter(([id, , valid]) => selected.has(id) && valid).length;
  const falsePos = ordinary.filter(([id, , valid]) => selected.has(id) && !valid).length;
  const none = selected.has('G');
  const ordinaryOnly = selected.size > 0 && !none;
  const fsr = falsePos / incorrectCount;
  const efc = ordinaryOnly && falsePos === 0 ? truePos / goldCount : 0;
  const em = Number(efc === 1);
  let reward = -1;
  let explanation;
  if (selected.size === 0) {
    explanation = 'The selection is empty. EM and EFC give zero credit and PEFC assigns −1. No incorrect ordinary option was selected.';
  } else if (none) {
    explanation = selected.size === 1
      ? 'G is incorrect because four ordinary descriptions are valid. EM and EFC are zero, PEFC assigns −1, and G contributes nothing to FSR.'
      : 'G must stand alone. Combining it with an ordinary option earns zero EM and EFC and a PEFC reward of −1. FSR still counts any selected D or F.';
  } else if (falsePos > 0) {
    reward = -fsr;
    explanation = 'You selected ' + falsePos + ' of the ' + incorrectCount + ' unsupported ordinary descriptions. EM and EFC drop to zero. PEFC assigns −' + falsePos + '/' + incorrectCount + ', regardless of how many valid descriptions you also found.';
  } else if (em) {
    reward = 1;
    explanation = 'You recovered all four valid descriptions without selecting D or F. Both evaluation scores give full credit, and the training reward is +1.';
  } else {
    reward = efc;
    explanation = 'You recovered ' + truePos + ' of the four valid descriptions without a false selection. Exact match is zero. EFC and PEFC both give ' + truePos + '/4 credit.';
  }
  return {em, efc, fsr, reward, explanation};
}

function updateSimulator() {
  const selected = new Set(all('#sim-options input:checked').map(input => input.value));
  const selectionKey = Array.from(selected).join('');
  all('[data-preset]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.preset === selectionKey)));
  const score = laptopScores(selected);
  for (const metric of ['em', 'efc', 'fsr']) {
    $('#sim-' + metric).textContent = (100 * score[metric]).toFixed(1) + '%';
  }
  $('#sim-pefc').textContent = (score.reward < 0 ? '−' : '+') + Math.abs(score.reward).toFixed(2);
  $('#sim-analysis').textContent = score.explanation;
  updateSelectionMap(selected, score);
}

function updateSelectionMap(selected, score) {
  const groups = {correct: [], missed: [], false: []};
  laptopOptions.forEach(([id, , valid]) => {
    const chosen = selected.has(id);
    const input = $('#sim-options input[value="' + id + '"]');
    input.closest('.sim-option').dataset.selection = id === 'G' ? (chosen ? 'special' : 'idle') : valid ? (chosen ? 'correct' : 'missed') : (chosen ? 'false' : 'idle');
    if (id === 'G') return;
    if (valid) groups[chosen ? 'correct' : 'missed'].push(id);
    else if (chosen) groups.false.push(id);
  });
  Object.entries(groups).forEach(([kind, ids]) => {
    $('#selection-' + kind + '-count').textContent = ids.length;
    const tokens = ids.map(id => element('span', 'selection-token', id));
    if (!tokens.length) tokens.push(element('span', 'selection-empty', 'None'));
    $('#selection-' + kind).replaceChildren(...tokens);
  });
  const special = $('#selection-special');
  special.hidden = !selected.has('G');
  special.textContent = selected.has('G')
    ? (selected.size === 1 ? 'G is an incorrect “None of the above” selection here.' : 'G cannot be combined with ordinary options.') + ' PEFC = −1; G is excluded from ordinary-option FSR.'
    : '';
  const meter = $('#reward-meter');
  meter.setAttribute('aria-valuenow', String(score.reward));
  meter.setAttribute('aria-valuetext', $('#sim-pefc').textContent + ' on a scale from minus one to plus one');
  meter.dataset.sign = score.reward < 0 ? 'negative' : 'positive';
  $('#reward-fill').style.left = (50 + Math.min(0, score.reward) * 50) + '%';
  $('#reward-fill').style.width = (Math.abs(score.reward) * 50) + '%';
  $('#reward-marker').style.left = (50 + score.reward * 50) + '%';
}
laptopOptions.forEach(([id, text, valid]) => {
  const row = element('label', 'sim-option');
  const input = element('input');
  input.type = 'checkbox';
  input.value = id;
  input.checked = 'ABE'.includes(id);
  const verdict = element('span', 'verdict ' + (valid ? 'valid' : 'false'), valid ? 'Valid' : 'False');
  row.append(input, element('strong', '', id), element('span', '', text), verdict);
  $('#sim-options').append(row);
});
$('#sim-options').addEventListener('change', updateSimulator);
all('[data-preset]').forEach(button => button.addEventListener('click', () => {
  all('#sim-options input').forEach(input => { input.checked = button.dataset.preset.includes(input.value); });
  updateSimulator();
}));
updateSimulator();

const emCol = ['EM ↑', 'score'];
const efcCol = ['EFC ↑', 'score'];
const fsrCol = ['FSR ↓', 'lower'];
const metricsCols = [emCol, efcCol, fsrCol];
const diagStages = ['initial','perception','reasoning'];
const commonNote = 'EM = exact match. EFC = error-free coverage. FSR = false-selection rate. Scores are percentages. Select a metric heading to sort.';
let board = 'main';
let sortColumn = 1;
let ascending = false;

function tableView() {
  if (board === 'main' || board === 'order') {
    const main = board === 'main';
    return {
      title: main ? 'Main evaluation, option-order seed 42 · Table 2' : 'Option-order ablation, seed 24 · Table 12',
      rows: main ? seed42 : seed24, label: 'Model', groups: ['Base','Augmented'],
      cols: [...metricsCols, ...metricsCols], rank: true,
      note: 'Each variant contains 495 questions. ' + commonNote
    };
  }
  if (board === 'training') {
    return {title:'Qwen3.5-4B post-training on Base · Table 3', rows:postTraining, label:'Method', cols:metricsCols, rank:true,
      note:'SFT scores average single responses over eight samples per question. ' + commonNote};
  }
  const stage = $('#diag-view').value;
  const index = diagStages.indexOf(stage);
  if (index !== -1) {
    const stages = ['C₀ (no caption)', 'P (perception caption)', 'PR (perception and reasoning captions)'];
    return {title:'Six-model staged caption retries · ' + stages[index] + ' · Table 14', label:'Model', rows:diagnosticRows.map(row => [row[0],...row[index+1]]), cols:[...metricsCols,['Exact / 495','count']], rank:true,
      note:'Stage scores use all 495 Base questions. P and PR retain previously exact answers. Exact counts complete matches.'};
  }
  if (stage === 'profile') {
    return {title:'Six-model attribution of selected and omitted options · Table 16', label:'Model', rows:diagnosticRows.map(row => [row[0],...row[4]]),
      cols:[['Responses N','count'],['Errors E','count'],['FP share %','score'],['FN share %','score'],['Mixed %','score']],
      note:'N counts responses with an assigned category. E counts assigned option errors. FP and FN shares use E. Mixed uses N and counts responses with both perception and reasoning labels.'};
  }
  if (stage === 'direction') {
    return {title:'Error direction within spatial and semantic reasoning · Table 17', label:'Model', groups:['R1 · Spatial reasoning','R2 · Logical and semantic reasoning'],
      rows:diagnosticRows.map(row => [row[0],...row[5]]), cols:[['FP','count'],['FN','count'],['FP share %','score'],['FP','count'],['FN','count'],['FP share %','score']],
      note:'FP counts selected non-gold options. FN counts omitted gold options. FP share uses all assigned FP and FN within each model and category. Pooled R1: 954 FP, 692 FN (57.96% FP). Pooled R2: 502 FP, 749 FN (40.13% FP).'};
  }
  return {title:'Pooled error attribution across the six models · Table 15',label:'Category',rows:taxonomy,
    cols:[['Errors','count'],['Share %','score'],['FP','count'],['FN','count']],
    note:'Shares use all 4,146 assigned option errors from 2,073 incorrect responses. Of these errors, 2,070 are false selections and 2,076 are omissions.'};
}

function renderBoard(restoreSortFocus = false) {
  const view = tableView();
  const table = $('#board-table');
  const data = [...view.rows].sort((a,b) => (ascending ? 1 : -1) * (a[sortColumn] - b[sortColumn]));
  const names = {Model:'models', Method:'methods', Category:'categories'};
  const label = names[view.label];
  const query = $('#board-search').value.toLowerCase().trim();
  const shown = data.filter(row => row[0].toLowerCase().includes(query));
  const ranks = view.rank ? data.map(row => row[sortColumn]) : [];
  const head = table.tHead;
  head.replaceChildren();
  const metricsRow = element('tr');
  const nameHead = element('th','',view.label);
  nameHead.scope = 'col';
  if (view.groups) {
    const groupRow = element('tr','group-head');
    nameHead.rowSpan = 2;
    groupRow.append(nameHead);
    view.groups.forEach(group => {
      const th = element('th','',group);
      th.colSpan = 3;
      th.scope = 'colgroup';
      groupRow.append(th);
    });
    head.append(groupRow);
  } else {
    metricsRow.append(nameHead);
  }
  view.cols.forEach(([name, format], i) => {
    const th = element('th');
    th.scope = 'col';
    if (view.groups && i % 3 === 0) th.className = 'group-start';
    const key = i + 1;
    const button = element('button','board-sort',name);
    button.type = 'button';
    button.dataset.column = key;
    button.setAttribute('aria-label','Sort by ' + (view.groups ? view.groups[Math.floor(i/3)] + ' ' : '') + name);
    if (key === sortColumn) th.setAttribute('aria-sort',ascending ? 'ascending' : 'descending');
    button.addEventListener('click', () => {
      ascending = key === sortColumn ? !ascending : format === 'lower';
      sortColumn = key;
      renderBoard(true);
    });
    th.append(button);
    metricsRow.append(th);
  });
  head.append(metricsRow);
  const body = table.tBodies[0];
  body.replaceChildren(...shown.map(row => {
    const tr = element('tr');
    const nameCell = element('th');
    nameCell.scope = 'row';
    if (view.rank) {
      const rank = ranks.indexOf(row[sortColumn]) + 1;
      const tag = element('span','rank-tag',String(rank).padStart(2,'0'));
      tag.setAttribute('aria-label','Rank ' + rank);
      nameCell.append(tag);
      if (rank === 1) tr.className = 'first-place';
    }
    nameCell.append(document.createTextNode(row[0]));
    tr.append(nameCell);
    view.cols.forEach(([, format], i) => {
      const number = row[i+1];
      tr.append(element('td',view.groups && i%3===0 ? 'group-start' : '',format==='count' ? number.toLocaleString('en-US') : number.toFixed(2)));
    });
    return tr;
  }));
  if (!shown.length) {
    const tr = element('tr');
    const td = element('td','no-results','No matching '+label+'.');
    td.colSpan = view.cols.length+1;
    tr.append(td);
    body.append(tr);
  }
  $('#board-summary').textContent = view.title;
  const sortName = (view.groups ? view.groups[Math.floor((sortColumn - 1) / 3)] + ' ' : '') + view.cols[sortColumn - 1][0];
  const rankNote = view.rank ? ' Ranks follow ' + sortName + ', ' + (ascending ? 'lowest first' : 'highest first') + '. Equal scores share a rank; search preserves full-table ranks.' : '';
  $('#board-note').textContent = view.note + rankNote;
  $('#table-caption').textContent = view.title;
  $('#board-search').placeholder = 'Search ' + label + '…';
  $('#row-count').textContent = shown.length + ' of ' + view.rows.length + ' ' + label;
  $('.diagnostic-select').hidden = board !== 'diagnostic';
  if (restoreSortFocus) head.querySelector('[data-column="'+sortColumn+'"]').focus();
}
function resetBoard() {
  sortColumn = 1;
  ascending = false;
  $('#board-search').value = '';
  renderBoard();
}
all('[data-board]').forEach(button => button.addEventListener('click', () => {
  board = button.dataset.board;
  setPressed('[data-board]',button);
  resetBoard();
}));
$('#diag-view').addEventListener('change',resetBoard);
$('#board-search').addEventListener('input',() => renderBoard());
renderBoard();
