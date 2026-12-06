'use strict';

// Charts and tables share the arrays in data.js; no second copy of the scores.
const chartMetrics = {
  em: {index: 1, name: 'Exact match', short: 'EM', direction: 'Higher is better', max: 40},
  efc: {index: 2, name: 'Error-free coverage', short: 'EFC', direction: 'Higher is better', max: 60},
  fsr: {index: 3, name: 'False-selection rate', short: 'FSR', direction: 'Lower is better', max: 100}
};
const formatScore = value => value.toFixed(2);
function chartAxis(max, steps = 4) {
  const axis = element('div', 'plot-axis');
  axis.setAttribute('aria-hidden', 'true');
  for (let i = 0; i <= steps; i++) {
    const tick = element('span', '', String(max * i / steps));
    tick.style.left = (100 * i / steps) + '%';
    axis.append(tick);
  }
  return axis;
}
function scoreBar(value, max, className, label) {
  const bar = element('div', 'score-bar ' + className);
  bar.dataset.value = String(value);
  bar.setAttribute('aria-label', label + ': ' + formatScore(value) + '%');
  const fill = element('span', 'score-fill');
  fill.style.width = (100 * value / max) + '%';
  const number = element('span', 'score-number', formatScore(value));
  number.style.left = (100 * value / max) + '%';
  bar.append(fill, number);
  return bar;
}
function renderBenchmarkChart() {
  const metric = chartMetrics[$('#benchmark-metric').value];
  const rows = $('#benchmark-seed').value === '42' ? seed42 : seed24;
  const ordered = [...rows].sort((a, b) => (metric.index === 3 ? 1 : -1) * (a[metric.index] - b[metric.index]));
  const plot = $('#benchmark-plot');
  plot.replaceChildren(chartAxis(metric.max));
  ordered.forEach(row => {
    const item = element('div', 'comparison-row');
    item.dataset.model = row[0];
    const bars = element('div', 'comparison-bars');
    bars.append(scoreBar(row[metric.index], metric.max, 'series-base', 'Base'), scoreBar(row[metric.index + 3], metric.max, 'series-augmented', 'Augmented'));
    item.append(element('div', 'plot-label', row[0]), bars);
    plot.append(item);
  });
  plot.setAttribute('aria-label', metric.name + ', percentages. ' + ordered.map(row => row[0] + ': Base ' + formatScore(row[metric.index]) + ', Augmented ' + formatScore(row[metric.index + 3])).join('; '));
  $('#benchmark-unit').textContent = metric.short + ' (%) · ' + metric.direction;
  let text;
  if (metric.index === 1) {
    const up = rows.filter(row => row[4] > row[1]).length;
    const down = rows.filter(row => row[4] < row[1]).length;
    text = 'Best exact match reaches ' + formatScore(Math.max(...rows.map(row => row[1]))) + '% on Base and ' + formatScore(Math.max(...rows.map(row => row[4]))) + '% on Augmented. EM is higher on Augmented for ' + up + ' models and lower for ' + down + '.';
  } else if (metric.index === 2) {
    const gaps = rows.map(row => row[2] - row[1]);
    text = 'On Base, EFC exceeds exact match by ' + formatScore(Math.min(...gaps)) + '–' + formatScore(Math.max(...gaps)) + ' points across the models. The extra credit comes from correct but incomplete answer sets.';
  } else {
    const values = rows.map(row => row[3]);
    const fewer = rows.filter(row => row[6] < row[3]).length;
    text = 'Base false-selection rates range from ' + formatScore(Math.min(...values)) + '% to ' + formatScore(Math.max(...values)) + '%. On Augmented, ' + fewer + ' of the 13 models select a smaller share of incorrect ordinary options.';
  }
  $('#benchmark-insight').textContent = text;
}

function renderCompactChart(selector, rows, max) {
  const plot = $(selector);
  plot.replaceChildren(chartAxis(max));
  rows.forEach(([label, value, color]) => {
    const row = element('div', 'compact-row');
    row.append(element('div', 'plot-label', label), scoreBar(value, max, color, label));
    plot.append(row);
  });
}
const flash = seed42.find(row => row[0] === 'Gemini 3.8 Flash High');
renderCompactChart('#coverage-plot', [['Exact match', flash[1], 'series-base'], ['Error-free coverage', flash[2], 'series-augmented']], 60);
renderCompactChart('#error-gap-plot', [
  ['Doubao Seed 2.0 Pro High', seed42.find(row => row[0] === 'Doubao Seed 2.0 Pro High')[3], 'series-teal'],
  ['Qwen3.8-27B', seed42.find(row => row[0] === 'Qwen3.8-27B')[3], 'series-fp']
], 60);

const diagnosticColors = ['#3e79cc','#1497a9','#8c64c6','#c47d30','#c65d87','#39936e'];
let highlightedModel = null;
const diagnosticHelp = 'Select a model above to read all three scores and separate overlapping points.';
function diagnosticSeriesLabel(row, index, metric) {
  return row[0] + ' · ' + metric.short + ': ' + ['C₀', 'P', 'PR'].map((stage, i) => stage + ' ' + formatScore(row[i + 1][index]) + '%').join(' → ');
}
let diagnosticWidth = 0;
const svgNS = 'http://www.w3.org/2000/svg';
function svgElement(tag, attrs = {}, text) {
  const node = document.createElementNS(svgNS, tag);
  Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, String(value)));
  if (text !== undefined) node.textContent = text;
  return node;
}
function renderDiagnosticChart() {
  const key = $('#diagnostic-metric').value;
  const metric = chartMetrics[key];
  const index = metric.index - 1;
  const width = Math.round($('#diagnostic-plot').getBoundingClientRect().width) || 900;
  diagnosticWidth = width;
  const compact = width < 620;
  const left = compact ? 42 : 65;
  const right = compact ? 22 : 45;
  const svg = svgElement('svg', {viewBox: '0 0 ' + width + ' 350', role: 'group', 'aria-labelledby': 'retry-chart-title retry-chart-description'});
  svg.append(svgElement('title', {id: 'retry-chart-title'}, metric.name + ' across caption retry stages'));
  svg.append(svgElement('desc', {id: 'retry-chart-description'}, 'Six models evaluated at C0, P and PR. Select a model in the legend to highlight it. Each point exposes the model, stage and score.'));
  const x = stage => left + stage * (width - left - right) / 2;
  const y = value => 285 - value * 2.4;
  for (let tick = 0; tick <= 100; tick += 20) {
    svg.append(svgElement('line', {x1: left, x2: width - right, y1: y(tick), y2: y(tick), class: 'chart-gridline'}));
    svg.append(svgElement('text', {x: left - 12, y: y(tick) + 5, 'text-anchor': 'end', class: 'chart-axis-text'}, tick));
  }
  svg.append(svgElement('text', {x: left, y: 21, class: 'chart-axis-text'}, metric.short + ' (%) · ' + metric.direction));
  (compact ? ['C₀', 'P', 'PR'] : ['C₀ · No caption', 'P · Perception', 'PR · Both captions']).forEach((label, i) => {
    svg.append(svgElement('text', {x: x(i), y: 326, 'text-anchor': i === 0 ? 'start' : i === 2 ? 'end' : 'middle', class: 'chart-stage-text'}, label));
  });
  const rows = diagnosticRows.map((row, i) => ({row, i})).sort((a, b) => Number(a.i === highlightedModel) - Number(b.i === highlightedModel));
  rows.forEach(({row, i}) => {
    const group = svgElement('g', {'data-model': row[0], opacity: highlightedModel === null || highlightedModel === i ? 1 : .16});
    const values = [row[1][index], row[2][index], row[3][index]];
    const coordinates = values.map((value, stage) => x(stage) + ',' + y(value)).join(' ');
    const line = svgElement('polyline', {points: coordinates, fill: 'none', stroke: diagnosticColors[i], 'stroke-width': highlightedModel === i ? 3.5 : 2.3, 'stroke-linejoin': 'round'});
    const hit = svgElement('polyline', {points: coordinates, fill: 'none', stroke: 'transparent', 'stroke-width': 14, 'pointer-events': 'stroke', tabindex: 0, role: 'button', class: 'chart-line-hit', 'aria-label': 'Highlight ' + diagnosticSeriesLabel(row, index, metric)});
    const inspectSeries = () => {
      line.setAttribute('stroke-width', 4.5);
      $('#diagnostic-readout').textContent = diagnosticSeriesLabel(row, index, metric);
    };
    const restoreSeries = () => {
      line.setAttribute('stroke-width', highlightedModel === i ? 3.5 : 2.3);
      $('#diagnostic-readout').textContent = highlightedModel === null ? diagnosticHelp : diagnosticSeriesLabel(diagnosticRows[highlightedModel], index, metric);
    };
    const selectSeries = () => {
      highlightedModel = i;
      renderDiagnosticChart();
      $('#diagnostic-legend [data-highlight-model="' + i + '"]').focus({preventScroll: true});
    };
    hit.addEventListener('mouseenter', inspectSeries);
    hit.addEventListener('focus', inspectSeries);
    hit.addEventListener('mouseleave', restoreSeries);
    hit.addEventListener('blur', restoreSeries);
    hit.addEventListener('click', selectSeries);
    hit.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); selectSeries(); }
    });
    group.append(line, hit);
    values.forEach((value, stage) => {
      const label = row[0] + ' · ' + ['C₀', 'P', 'PR'][stage] + ' · ' + metric.short + ' ' + formatScore(value) + '%';
      const point = svgElement('circle', {cx: x(stage), cy: y(value), r: 5.5, fill: diagnosticColors[i], stroke: '#fff', 'stroke-width': 2, tabindex: 0, role: 'button', 'aria-label': label, 'data-value': value, 'data-stage': stage, class: 'chart-point'});
      point.append(svgElement('title', {}, label));
      const inspect = () => { $('#diagnostic-readout').textContent = label; };
      point.addEventListener('mouseenter', inspect);
      point.addEventListener('focus', inspect);
      point.addEventListener('click', inspect);
      point.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); inspect(); } });
      group.append(point);
      if (highlightedModel === i) group.append(svgElement('text', {x: x(stage), y: y(value) - 14, 'text-anchor': stage === 0 ? 'start' : stage === 2 ? 'end' : 'middle', class: 'chart-value-label', fill: diagnosticColors[i]}, formatScore(value)));
    });
    svg.append(group);
  });
  $('#diagnostic-plot').replaceChildren(svg);
  all('[data-highlight-model]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.highlightModel === String(highlightedModel))));
  const finals = diagnosticRows.map(row => row[3][index]);
  const gaps = diagnosticRows.map(row => row[3][1] - row[3][0]);
  $('#diagnostic-insight').textContent = key === 'em'
    ? 'Exact match rises for all six models, but the final PR scores range from ' + formatScore(Math.min(...finals)) + '% to ' + formatScore(Math.max(...finals)) + '%. Complete-set recognition remains unresolved on many questions.'
    : key === 'efc'
      ? 'Coverage rises at each stage for all six models. After PR, EFC still exceeds exact match by ' + formatScore(Math.min(...gaps)) + '–' + formatScore(Math.max(...gaps)) + ' points, reflecting remaining correct subsets.'
      : 'False-selection rates fall at each stage for every model, reaching ' + formatScore(Math.min(...finals)) + '–' + formatScore(Math.max(...finals)) + '% after PR.';
  $('#diagnostic-readout').textContent = highlightedModel === null ? diagnosticHelp : diagnosticSeriesLabel(diagnosticRows[highlightedModel], index, metric);
}
const allModels = element('button', 'all-models', 'All models');
allModels.type = 'button'; allModels.dataset.highlightModel = 'null';
allModels.addEventListener('click', () => {highlightedModel = null; renderDiagnosticChart();});
$('#diagnostic-legend').append(allModels);
diagnosticRows.forEach((row, i) => {
  const button = element('button', '');
  button.type = 'button'; button.dataset.highlightModel = i;
  const swatch = element('i'); swatch.style.background = diagnosticColors[i];
  button.append(swatch, document.createTextNode(row[0]));
  button.addEventListener('click', () => {highlightedModel = highlightedModel === i ? null : i; renderDiagnosticChart();});
  $('#diagnostic-legend').append(button);
});

function renderTaxonomyChart() {
  const plot = $('#taxonomy-plot');
  plot.replaceChildren(chartAxis(1800, 3));
  const sorted = [...taxonomy].sort((a, b) => b[1] - a[1]);
  sorted.forEach(([name, total, share, fp, fn]) => {
    const row = element('div', 'taxonomy-row');
    const bar = element('div', 'stacked-bar');
    bar.setAttribute('aria-label', name + ': ' + fp + ' false selections, ' + fn + ' omissions; ' + total + ' errors.');
    for (const [value, className] of [[fp, 'stack-fp'], [fn, 'stack-fn']]) {
      const part = element('span', className, value >= 200 ? String(value) : '');
      part.style.width = (value / 1800 * 100) + '%'; part.dataset.value = value;
      bar.append(part);
    }
    const count = element('span', 'stack-total', total.toLocaleString('en-US'));
    count.style.left = (total / 1800 * 100) + '%'; bar.append(count);
    row.append(element('div', 'plot-label', name), bar);plot.append(row);
  });
  plot.setAttribute('aria-label', sorted.map(row => row[0] + ': ' + row[3] + ' false selections and ' + row[4] + ' omissions').join('; '));
}
function renderTrainingCharts() {
  Object.entries(chartMetrics).forEach(([key, metric]) => {
    const panel = element('div', 'training-plot');
    panel.dataset.metric = key;
    panel.append(element('h4', '', metric.name + (key === 'fsr' ? ' ↓' : ' ↑')), element('p', 'chart-direction', metric.direction));
    const max = {em: 30, efc: 40, fsr: 60}[key];
    panel.append(chartAxis(max, 2));
    postTraining.forEach(row => {
      const item = element('div', 'training-row' + (row[0] === 'GRPO (PEFC)' ? ' pefc-row' : ''));
      item.dataset.method = row[0];
      item.append(element('div', 'plot-label', row[0]), scoreBar(row[metric.index], max, row[0] === 'GRPO (PEFC)' ? 'series-pefc' : 'series-muted', row[0]));
      panel.append(item);
    });
    $('#training-plots').append(panel);
  });
}

function selectResultTab(name, focus = false) {
  all('[data-result-tab]').forEach(button => {
    const selected = button.dataset.resultTab === name;
    button.setAttribute('aria-selected', String(selected)); button.tabIndex = selected ? 0 : -1;
    $('#' + button.getAttribute('aria-controls')).hidden = !selected;
    if (selected && focus) button.focus();
  });
}
const resultTabs = all('[data-result-tab]');
resultTabs.forEach((button, index) => {
  button.addEventListener('click', () => selectResultTab(button.dataset.resultTab));
  button.addEventListener('keydown', event => {
    let next;
    if (event.key === 'ArrowRight') next = (index + 1) % resultTabs.length;
    if (event.key === 'ArrowLeft') next = (index + resultTabs.length - 1) % resultTabs.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = resultTabs.length - 1;
    if (next !== undefined) {event.preventDefault(); selectResultTab(resultTabs[next].dataset.resultTab, true);}
  });
});
all('[data-chart-section]').forEach(button => button.addEventListener('click', () => {
  all('[data-chart-section]').forEach(other => {
    const active = other === button;
    other.setAttribute('aria-pressed', String(active));
    $('#chart-' + other.dataset.chartSection).hidden = !active;
  });
}));
$('#benchmark-metric').addEventListener('change', renderBenchmarkChart);
$('#benchmark-seed').addEventListener('change', renderBenchmarkChart);
$('#diagnostic-metric').addEventListener('change', renderDiagnosticChart);
renderBenchmarkChart(); renderDiagnosticChart(); renderTaxonomyChart(); renderTrainingCharts();
new ResizeObserver(entries => {
  const width = Math.round(entries[0].contentRect.width);
  if (width > 0 && width !== diagnosticWidth) renderDiagnosticChart();
}).observe($('#diagnostic-plot'));
