// GPA Calculator
// CANVAS_HEIGHT: 586
// Unweighted GPA = Σ(grade points × credits) ÷ Σ(credits), with A=4, B=3, C=2, D=1, F=0.
// The core-only GPA repeats the calculation using only rows marked "Core," the way many
// colleges recalculate. Each row shows its own grade points × credits; rows left out of the
// core GPA are shaded orange, and the "How each GPA is calculated" panel names them and shows
// both divisions. "What moved it?" reports how the last change shifted each GPA.

let canvasWidth = 400;
let drawHeight = 226;
let controlHeight = 360;
let canvasHeight = drawHeight + controlHeight;
let margin = 15;
let defaultTextSize = 16;

const MAX_ROWS = 8;
const ROW_H = 31;
const HEADER_H = 26;
const gradePoints = { 'A': 4, 'B': 3, 'C': 2, 'D': 1, 'F': 0 };
const LEFT_OUT = 'darkorange';
const LEFT_OUT_BAND = [255, 237, 213];

let rows = [];           // { name, grade, credit, core }  (p5 DOM elements)
let rowCount = 0;
let addButton, removeButton, loadButton;
let moved = null;        // { label, dAll, dCore }
let last = null;         // { all, core } GPAs before the latest change

const emily = [
  ['AP English Language', 'A', '1.0', true],
  ['Precalculus', 'B', '1.0', true],
  ['AP Chemistry', 'B', '1.0', true],
  ['AP U.S. History', 'A', '1.0', true],
  ['Spanish III', 'A', '1.0', true],
  ['Health', 'A', '0.5', false]
];

function setup() {
  updateCanvasSize();
  const canvas = createCanvas(canvasWidth, canvasHeight);
  canvas.parent(document.querySelector('main'));
  textSize(defaultTextSize);

  // Create all eight rows up front; unused rows are hidden.
  for (let i = 0; i < MAX_ROWS; i++) {
    const name = createInput('');
    name.attribute('placeholder', 'Course name');
    const grade = createSelect();
    ['—', 'A', 'B', 'C', 'D', 'F'].forEach(g => grade.option(g));
    const credit = createSelect();
    ['1.0', '0.5'].forEach(c => credit.option(c));
    const core = createCheckbox('', true);
    const r = { name, grade, credit, core };
    name.input(() => recompute(-1));
    grade.changed(() => recompute(i, 'grade'));
    credit.changed(() => recompute(i, 'credit'));
    core.changed(() => recompute(i, 'core'));
    rows.push(r);
  }

  addButton = createButton('Add course');
  addButton.mousePressed(addRow);
  removeButton = createButton('Remove last');
  removeButton.mousePressed(removeRow);
  loadButton = createButton("Load Emily's year");
  loadButton.mousePressed(loadEmily);

  loadEmily();
  positionControls();
  describe('A GPA calculator. A table of up to eight courses lets you set each grade, credit value, and whether it is a core course, and shows each course\'s grade points times credits. Courses that are not core are shaded orange. Two readouts show the unweighted GPA for all courses and the core-only GPA, and a panel shows the division behind each one and names the courses the core GPA leaves out.');
}

// Column x-positions shared by the controls and the drawn table text
function columns() {
  const nameW = constrain(canvasWidth - 330, 100, 300);
  return { nameW, grade: nameW + 22, credit: nameW + 80, core: nameW + 146, points: nameW + 186 };
}

function positionControls() {
  const top = drawHeight + HEADER_H;
  const col = columns();
  for (let i = 0; i < MAX_ROWS; i++) {
    const r = rows[i];
    const y = top + i * ROW_H;
    r.name.position(10, y);
    r.name.size(col.nameW);
    r.grade.position(col.grade, y);
    r.credit.position(col.credit, y);
    r.core.position(col.core, y + 2);
    const visible = i < rowCount;
    [r.name, r.grade, r.credit, r.core].forEach(e => visible ? e.show() : e.hide());
  }
  const by = drawHeight + HEADER_H + MAX_ROWS * ROW_H + 6;
  flowRow([addButton, removeButton, loadButton], 10, by, 32);
}

// Place controls left to right using their real widths; wrap when the row is full.
function flowRow(controls, x0, y, lineH) {
  let x = x0;
  for (const c of controls) {
    c.style('white-space', 'nowrap');
    c.position(x, y);
    const w = c.elt.offsetWidth || c.cachedWidth || 100;
    c.cachedWidth = w;
    if (x > x0 && x + w > canvasWidth - 10) { x = x0; y += lineH; c.position(x, y); }
    x += w + 8;
  }
}

function addRow() {
  if (rowCount >= MAX_ROWS) return;
  const r = rows[rowCount];
  r.name.value('');
  r.grade.selected('—');
  r.credit.selected('1.0');
  r.core.checked(true);
  rowCount++;
  positionControls();
  recompute(-1);
}

function removeRow() {
  if (rowCount <= 1) return;
  const r = rows[rowCount - 1];
  const label = 'Removed ' + courseName(rowCount - 1);
  rowCount--;
  positionControls();
  recompute(-1);
  if (r.grade.value() in gradePoints) report(label);
}

function loadEmily() {
  emily.forEach((p, i) => {
    rows[i].name.value(p[0]);
    rows[i].grade.selected(p[1]);
    rows[i].credit.selected(p[2]);
    rows[i].core.checked(p[3]);
  });
  rowCount = emily.length;
  moved = null;
  last = null;
  positionControls();
  recompute(-1);
}

function courseName(i) {
  return rows[i].name.value().trim() || 'Row ' + (i + 1);
}

function rowHasGrade(i) {
  return rows[i].grade.value() in gradePoints;
}

// Sum points × credits and credits for the visible rows that have a grade
function totals(coreOnly) {
  let pts = 0, cred = 0;
  for (let i = 0; i < rowCount; i++) {
    if (!rowHasGrade(i)) continue;
    if (coreOnly && !rows[i].core.checked()) continue;
    const c = parseFloat(rows[i].credit.value());
    pts += gradePoints[rows[i].grade.value()] * c;
    cred += c;
  }
  return { pts, cred, gpa: cred > 0 ? pts / cred : null };
}

// Graded courses the core-only GPA leaves out
function leftOut() {
  const names = [];
  for (let i = 0; i < rowCount; i++) {
    if (rowHasGrade(i) && !rows[i].core.checked()) names.push(courseName(i));
  }
  return names;
}

function recompute(changedRow, what) {
  if (changedRow >= 0) {
    const r = rows[changedRow];
    const name = courseName(changedRow);
    let label;
    if (what === 'core') label = name + (r.core.checked() ? ' marked core' : ' marked not core');
    else if (what === 'credit') label = name + ' set to ' + r.credit.value() + ' credit';
    else label = name + (rowHasGrade(changedRow) ? ' changed to ' + r.grade.value() : ' grade cleared');
    report(label);
  } else {
    last = { all: totals(false).gpa, core: totals(true).gpa };
  }
}

// Compare both GPAs with their values before this change and remember the result
function report(label) {
  const now = { all: totals(false).gpa, core: totals(true).gpa };
  if (last) {
    moved = { label, dAll: diff(last.all, now.all), dCore: diff(last.core, now.core) };
  }
  last = now;
}

function diff(a, b) {
  return (a === null || b === null) ? null : b - a;
}

function fmtDelta(d) {
  if (d === null) return 'n/a';
  const r = Math.round(d * 100) / 100;
  if (r === 0) return 'no change';
  return (r > 0 ? '+' : '−') + nf(Math.abs(r), 1, 2);
}

function draw() {
  fill('aliceblue');
  stroke('silver');
  strokeWeight(1);
  rect(0, 0, canvasWidth, drawHeight);
  fill('white');
  rect(0, drawHeight, canvasWidth, controlHeight);

  noStroke();
  fill('black');
  textAlign(CENTER, TOP);
  textSize(22);
  text('GPA Calculator', canvasWidth / 2, 8);

  const all = totals(false), core = totals(true);
  const wide = canvasWidth >= 600;
  if (wide) {
    const readW = canvasWidth * 0.5;
    drawReadout(margin, 42, readW, 'Unweighted GPA (all courses)', all, 26);
    drawReadout(margin, 112, readW, 'Core-only GPA', core, 26);
    const px = margin + readW + 16;
    drawMathPanel(px, 38, canvasWidth - px - margin, 140, all, core);
    drawMoved(margin, 188, canvasWidth - 2 * margin, 28);
  } else {
    const readW = canvasWidth - 2 * margin;
    drawReadout(margin, 40, readW, 'All courses', all, 14);
    drawReadout(margin, 80, readW, 'Core only', core, 14);
    drawMathCompact(margin, 122, readW, all, core);
    drawMoved(margin, 186, readW, 34);
  }

  drawTable();
}

function drawReadout(x, y, w, label, t, gap) {
  noStroke();
  fill('black');
  textAlign(LEFT, TOP);
  textSize(15);
  text(label, x, y);
  textAlign(RIGHT, TOP);
  textSize(gap > 20 ? 24 : 18);
  textStyle(BOLD);
  fill('navy');
  text(t.gpa === null ? '—' : nf(t.gpa, 1, 2), x + w, y - (gap > 20 ? 4 : 2));
  textStyle(NORMAL);

  // bar 0.0 → 4.0
  const by = y + gap - (gap > 20 ? 0 : -6), bh = gap > 20 ? 16 : 10;
  fill('gainsboro');
  rect(x, by, w, bh, 4);
  if (t.gpa !== null) {
    fill('steelblue');
    rect(x, by, w * t.gpa / 4, bh, 4);
  }
  if (gap > 20) {
    fill('dimgray');
    textSize(11);
    for (let v = 0; v <= 4; v++) {
      textAlign(v === 0 ? LEFT : (v === 4 ? RIGHT : CENTER), TOP);
      text(nf(v, 1, 1), x + w * v / 4, by + bh + 2);
    }
  }
}

function division(t) {
  if (t.gpa === null) return 'no graded courses yet';
  return nf(t.pts, 1, 1) + ' points ÷ ' + nf(t.cred, 1, 1) + ' credits = ' + nf(t.gpa, 1, 2);
}

function leftOutText() {
  const names = leftOut();
  return names.length ? 'leaves out ' + names.join(', ') : 'every graded course is core';
}

function drawMathPanel(x, y, w, h, all, core) {
  stroke('silver');
  fill('white');
  rect(x, y, w, h, 8);
  noStroke();
  textAlign(LEFT, TOP);
  textWrap(WORD);

  fill('black');
  textSize(14);
  textStyle(BOLD);
  text('How each GPA is calculated', x + 10, y + 8);
  textStyle(NORMAL);

  fill('dimgray');
  textSize(12);
  text('All courses', x + 10, y + 32);
  fill('navy');
  textSize(14);
  text(division(all), x + 10, y + 47, w - 20);

  fill('dimgray');
  textSize(12);
  const coreLabel = 'Core only: ';
  text(coreLabel, x + 10, y + 76);
  fill(leftOut().length ? LEFT_OUT : 'dimgray');
  text(leftOutText(), x + 10 + textWidth(coreLabel), y + 76, w - 20 - textWidth(coreLabel), 15);
  fill('navy');
  textSize(14);
  text(division(core), x + 10, y + 91, w - 20);

  fill('dimgray');
  textSize(11);
  text('Points = grade points × credits, summed.', x + 10, y + 114, w - 20);
}

function drawMathCompact(x, y, w, all, core) {
  noStroke();
  textAlign(LEFT, TOP);
  textSize(12);
  fill('navy');
  text('All: ' + division(all), x, y, w);
  text('Core: ' + division(core), x, y + 17, w);
  fill(leftOut().length ? LEFT_OUT : 'dimgray');
  text('Core ' + leftOutText(), x, y + 34, w, 30);
}

function drawMoved(x, y, w, h) {
  noStroke();
  textAlign(LEFT, TOP);
  textSize(13);
  fill('black');
  textStyle(BOLD);
  const head = 'What moved it? ';
  text(head, x, y);
  const hw = textWidth(head);
  textStyle(NORMAL);
  if (!moved) {
    fill('dimgray');
    text('Change a grade, credit, or core box to see its effect on each GPA.', x + hw, y, w - hw, h);
    return;
  }
  fill('black');
  const msg = moved.label + ' → all courses ' + fmtDelta(moved.dAll) + ', core only ' + fmtDelta(moved.dCore);
  text(msg, x + hw, y, w - hw, h);
}

function drawTable() {
  const col = columns();
  const top = drawHeight + HEADER_H;
  const roomForTag = canvasWidth - col.points > 175;

  // Shade rows that the core-only GPA leaves out
  noStroke();
  for (let i = 0; i < rowCount; i++) {
    if (!rows[i].core.checked()) {
      fill(...LEFT_OUT_BAND);
      rect(4, top + i * ROW_H - 4, canvasWidth - 8, ROW_H - 2, 4);
    }
  }

  // header
  fill('dimgray');
  textSize(13);
  textAlign(LEFT, CENTER);
  textStyle(NORMAL);
  const hy = drawHeight + HEADER_H / 2;
  text('Course', 12, hy);
  text('Grade', col.grade, hy);
  text('Credits', col.credit, hy);
  text('Core?', col.core - 4, hy);
  text('Points', col.points, hy);

  // per-row points × credits
  textSize(13);
  for (let i = 0; i < rowCount; i++) {
    const cy = top + i * ROW_H + 10;
    const isCore = rows[i].core.checked();
    if (!rowHasGrade(i)) {
      fill('gray');
      text('—', col.points, cy);
      continue;
    }
    const g = gradePoints[rows[i].grade.value()];
    const c = parseFloat(rows[i].credit.value());
    fill(isCore ? 'black' : LEFT_OUT);
    const s = g + ' × ' + nf(c, 1, 1) + ' = ' + nf(g * c, 1, 1);
    text(s, col.points, cy);
    if (!isCore && roomForTag) {
      const sw = textWidth(s);
      textSize(11);
      text('not in core GPA', col.points + sw + 10, cy);
      textSize(13);
    }
  }

  if (rowCount >= MAX_ROWS && canvasWidth >= 500) {
    fill('gray');
    textAlign(RIGHT, CENTER);
    text('8 rows max', canvasWidth - 10, top + MAX_ROWS * ROW_H + 18);
  }
}

function windowResized() {
  updateCanvasSize();
  resizeCanvas(canvasWidth, canvasHeight);
  positionControls();
}

function updateCanvasSize() {
  const container = document.querySelector('main');
  if (container) canvasWidth = Math.floor(container.getBoundingClientRect().width);
}
