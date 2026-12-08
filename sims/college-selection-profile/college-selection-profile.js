// College Selection Profile
// CANVAS_HEIGHT: computed from the width and the most crowded factor column
// Pick a college and see how it says it chooses students, straight from its Common Data Set:
// admit rate (C1), test policy (C8A), early plans (C21-C22), the relative importance of 18
// admission factors (C7), and the middle 50% SAT/ACT range of enrolled students (C9).
// Click any factor to see how every college in the data set rates it.
// The college data lives in data.json, one record per college; see the lesson page for sources.

let canvasWidth = 400;
let drawHeight = 590;
let layout = {};      // y positions computed from the canvas width
let controlHeight = 80;
let canvasHeight = drawHeight + controlHeight;
let margin = 15;
let defaultTextSize = 16;

// C7 factors, in Common Data Set order. The first six are academic.
const FACTORS = [
  { short: 'Rigor', full: 'Rigor of secondary school record', phrase: 'course rigor' },
  { short: 'Class rank', full: 'Class rank', phrase: 'class rank' },
  { short: 'GPA', full: 'Academic GPA', phrase: 'GPA' },
  { short: 'Test scores', full: 'Standardized test scores', phrase: 'test scores' },
  { short: 'Essay', full: 'Application essay', phrase: 'essay' },
  { short: 'Recommend.', full: 'Recommendation(s)', phrase: 'recommendations' },
  { short: 'Interview', full: 'Interview', phrase: 'interview' },
  { short: 'Activities', full: 'Extracurricular activities', phrase: 'activities' },
  { short: 'Talent', full: 'Talent/ability', phrase: 'talent' },
  { short: 'Character', full: 'Character/personal qualities', phrase: 'character' },
  { short: 'First-gen', full: 'First generation', phrase: 'first-generation status' },
  { short: 'Legacy', full: 'Alumni/ae relation (legacy)', phrase: 'legacy' },
  { short: 'Geography', full: 'Geographical residence', phrase: 'geography' },
  { short: 'In-state', full: 'State residency', phrase: 'state residency' },
  { short: 'Religion', full: 'Religious affiliation/commitment', phrase: 'religion' },
  { short: 'Volunteer', full: 'Volunteer work', phrase: 'volunteer work' },
  { short: 'Work', full: 'Work experience', phrase: 'work experience' },
  { short: 'Interest', full: "Level of applicant's interest (demonstrated interest)", phrase: 'demonstrated interest' }
];
const ACADEMIC_COUNT = 6;
const LEVELS = ['V', 'I', 'C', 'N'];
const LEVEL_NAMES = { V: 'Very Important', I: 'Important', C: 'Considered', N: 'Not Considered' };

// Data transcribed from each college's Common Data Set (section C), loaded from data.json.
// c7 is one letter per factor above: V = Very Important, I = Important, C = Considered,
// N = Not Considered, - = the college left that row blank.
// sat/act are 25th and 75th percentiles of enrolled first-year students; null = not reported.
let COLLEGES = [];
let ORDER = [];          // indexes of COLLEGES in alphabetical order for the picker
const DEFAULT_ID = 'michigan';

function preload() {
  loadJSON('data.json', d => { COLLEGES = Object.values(d); });
}

// Sort "University of Michigan" under M, not U.
function sortKey(c) {
  return c.name.replace(/^(The |University of |University at )/, '');
}

let searchInput, collegeSelect, testSelect, scoreInput;
let current = 0;
let selectedFactor = -1;
let chipBoxes = [];   // { x, y, w, h, i } for click hit-testing

function setup() {
  updateCanvasSize();
  const canvas = createCanvas(canvasWidth, canvasHeight);
  canvas.parent(document.querySelector('main'));
  textSize(defaultTextSize);

  ORDER = COLLEGES.map((c, i) => i).sort((a, b) => sortKey(COLLEGES[a]).localeCompare(sortKey(COLLEGES[b])));
  current = Math.max(0, COLLEGES.findIndex(c => c.id === DEFAULT_ID));
  searchInput = createInput('');
  searchInput.attribute('placeholder', 'Search ' + COLLEGES.length + ' colleges');
  searchInput.input(filterColleges);
  collegeSelect = createSelect();
  fillCollegeSelect(ORDER);
  collegeSelect.changed(() => {
    const v = collegeSelect.value();
    if (v !== '') current = int(v);
  });

  testSelect = createSelect();
  ['SAT', 'ACT', 'No score'].forEach(t => testSelect.option(t));
  scoreInput = createInput('1400', 'number');
  scoreInput.attribute('placeholder', 'Your score');
  testSelect.changed(() => {
    if (testSelect.value() === 'SAT') scoreInput.value('1400');
    else if (testSelect.value() === 'ACT') scoreInput.value('30');
  });

  positionControls();
  describe('College Selection Profile. Search for and choose one of ' + COLLEGES.length + ' colleges to see its admit rate, test policy, early application plans, and how important it rates 18 admission factors, sorted into Very Important, Important, Considered, and Not Considered columns. Enter an SAT or ACT score to see where it falls in the college\'s middle 50 percent range. Click a factor to see how all the colleges rate it.');
}

function fillCollegeSelect(indexes) {
  collegeSelect.elt.innerHTML = '';
  if (!indexes.length) {
    collegeSelect.option('No college matches that search', '');
    return;
  }
  indexes.forEach(i => collegeSelect.option(COLLEGES[i].name, i));
  if (!indexes.includes(current)) current = indexes[0];
  collegeSelect.selected(String(current));
}

// Every search word must start a word of the name, short name, id or nickname,
// so "uva", "mich" and "ohio state" all work and "kansas" does not match Arkansas.
function filterColleges() {
  const q = searchInput.value().trim().toLowerCase();
  if (!q) { fillCollegeSelect(ORDER); return; }
  const words = q.split(/\s+/);
  const hits = ORDER.filter(i => {
    const c = COLLEGES[i];
    const hay = [c.name, c.short, c.id, c.aka || ''].join(' ').toLowerCase().split(/[\s,.()-]+/);
    return words.every(w => hay.some(h => h.startsWith(w)));
  });
  fillCollegeSelect(hits);
}

function positionControls() {
  const y = drawHeight + 10;
  const searchW = canvasWidth < 560 ? 120 : 160;
  searchInput.position(10, y);
  searchInput.size(searchW);
  collegeSelect.position(searchW + 24, y);
  collegeSelect.style('max-width', Math.max(140, canvasWidth - searchW - 34) + 'px');
  testSelect.position(10, y + 34);
  scoreInput.position(100, y + 34);
  scoreInput.size(80);
}

function draw() {
  const c = COLLEGES[current];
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
  text('How Does This College Choose?', canvasWidth / 2, 8);

  textSize(15);
  textStyle(BOLD);
  fill('navy');
  text(c.name, canvasWidth / 2, 38);
  textStyle(NORMAL);
  fill('dimgray');
  textSize(12);
  text((c.type === 'public' ? 'Public' : 'Private') + ' · Common Data Set ' + c.cds + ' · ' + c.cls + ' entering class', canvasWidth / 2, 57);

  drawCards(c, 78);
  drawGrid(c, layout.grid);
  drawInfo(c, layout.info);
  drawScore(c, layout.score);
}

// ---------- three summary cards ----------
function drawCards(c, y) {
  const gap = 8;
  const w = (canvasWidth - 2 * margin - 2 * gap) / 3;
  const h = 72;
  const rate = c.admitted / c.applied;
  const oneIn = Math.max(1, Math.round(c.applied / c.admitted));
  const small = canvasWidth < 560;

  let early = 'None';
  if (c.ed && c.ea) early = 'ED + EA';
  else if (c.ed) early = 'Early Decision';
  else if (c.ea) early = c.eaRestrictive ? 'Restrictive EA' : 'Early Action';
  else if (c.rolling) early = 'Rolling';
  let earlySub = c.rolling ? 'decisions as you apply' : (c.ed || c.ea ? '' : 'no early round');
  if (c.edApplied) earlySub = 'ED admit rate ' + Math.round(100 * c.edAdmitted / c.edApplied) + '%';
  else if (c.ea && c.eaRestrictive) earlySub = 'nonbinding, limits other early apps';
  else if (c.ea && !c.ed) earlySub = 'nonbinding';
  else if (c.ed && c.ea) earlySub = 'binding + nonbinding';
  else if (c.ed) earlySub = 'binding';

  const cards = [
    { head: 'Admit rate', big: nf(rate * 100, 1, rate < 0.1 ? 1 : 0) + '%',
      sub: oneIn <= 1 ? 'most applicants admitted' : 'about 1 in ' + oneIn + ' admitted' },
    { head: 'SAT/ACT', big: c.tests, sub: c.policyYear ? 'for ' + c.policyYear + ' applicants' : 'current policy' },
    { head: 'Early rounds', big: early, sub: earlySub }
  ];
  cards.forEach((k, i) => {
    const x = margin + i * (w + gap);
    stroke('silver');
    fill('white');
    rect(x, y, w, h, 8);
    noStroke();
    textAlign(CENTER, TOP);
    fill('dimgray');
    textSize(12);
    text(k.head, x + w / 2, y + 7);
    fill('navy');
    textStyle(BOLD);
    textSize(small ? 15 : 20);
    text(k.big, x + w / 2, y + 24);
    textStyle(NORMAL);
    fill('dimgray');
    textSize(small ? 10 : 12);
    text(k.sub, x + 4, y + 52, w - 8);
  });
}

// ---------- C7 factor grid ----------
const LEVEL_COLORS = { V: [25, 55, 109], I: [70, 130, 180], C: [176, 196, 222], N: [225, 225, 225] };

function drawGrid(c, y) {
  const gap = 6;
  const colW = (canvasWidth - 2 * margin - 3 * gap) / 4;
  const chipH = CHIP_H, chipGap = CHIP_GAP, perRow = layout.perRow;
  const small = canvasWidth < 560;
  chipBoxes = [];

  noStroke();
  fill('black');
  textAlign(LEFT, TOP);
  textSize(13);
  textStyle(BOLD);
  text('What it weighs (C7)', margin, y);
  textStyle(NORMAL);
  // legend
  textSize(11);
  textAlign(RIGHT, TOP);
  fill('dimgray');
  const lx = canvasWidth - margin;
  text('academic', lx - 72, y + 1);
  text('personal', lx, y + 1);
  fill('darkorange'); rect(lx - 72 - textWidth('academic') - 10, y + 2, 6, 10, 1);
  fill('mediumpurple'); rect(lx - textWidth('personal') - 10, y + 2, 6, 10, 1);

  const top = y + 20;
  LEVELS.forEach((lv, k) => {
    const x = margin + k * (colW + gap);
    const col = LEVEL_COLORS[lv];
    fill(col[0], col[1], col[2]);
    rect(x, top, colW, 22, 5, 5, 0, 0);
    fill(lv === 'V' || lv === 'I' ? 'white' : 'black');
    textAlign(CENTER, CENTER);
    textSize(small ? 10 : 12);
    textStyle(BOLD);
    text(LEVEL_NAMES[lv], x + colW / 2, top + 11);
    textStyle(NORMAL);
    fill(255, 255, 255, 170);
    rect(x, top + 22, colW, layout.boxH, 0, 0, 5, 5);

    let n = 0;
    for (let i = 0; i < FACTORS.length; i++) {
      if (c.c7[i] !== lv) continue;
      const cw = (colW - 8 - (perRow - 1) * 4) / perRow;
      const cx = x + 4 + (n % perRow) * (cw + 4);
      const cy = top + 27 + Math.floor(n / perRow) * (chipH + chipGap);
      const isSel = i === selectedFactor;
      stroke(isSel ? 'black' : col[0], isSel ? 0 : col[1], isSel ? 0 : col[2]);
      strokeWeight(isSel ? 2 : 1);
      fill(isSel ? 'lightyellow' : 'white');
      rect(cx, cy, cw, chipH, 4);
      noStroke();
      fill(i < ACADEMIC_COUNT ? 'darkorange' : 'mediumpurple');
      rect(cx + 1, cy + 1, 5, chipH - 2, 3, 0, 0, 3);
      fill('black');
      textAlign(LEFT, CENTER);
      let ts = small ? 10 : 12;
      textSize(ts);
      while (ts > 8 && textWidth(FACTORS[i].short) > cw - 13) textSize(--ts);
      text(FACTORS[i].short, cx + 10, cy + chipH / 2 + 1);
      chipBoxes.push({ x: cx, y: cy, w: cw, h: chipH, i });
      n++;
    }
  });
  strokeWeight(1);

  const blank = FACTORS.filter((f, i) => c.c7[i] === '-').map(f => f.short);
  if (blank.length) {
    noStroke();
    fill('dimgray');
    textAlign(RIGHT, TOP);
    textSize(11);
    text('Left blank on its form: ' + blank.join(', '), canvasWidth - margin, top + 22 + layout.boxH + 1);
  }
}

// ---------- info panel: what stands out, or the clicked factor ----------
function drawInfo(c, y) {
  const w = canvasWidth - 2 * margin, h = INFO_H;
  stroke('silver');
  fill('white');
  rect(margin, y, w, h, 8);
  noStroke();
  textAlign(LEFT, TOP);
  textWrap(WORD);
  const small = canvasWidth < 560;
  textSize(small ? 11 : 13);

  if (selectedFactor >= 0) {
    drawFactorAcross(c, y, w, small);
    return;
  }

  fill('black');
  textStyle(BOLD);
  text('What stands out', margin + 10, y + 8);
  textStyle(NORMAL);
  fill('dimgray');
  text(standOut(c), margin + 10, y + 26, w - 20, h - 30);
}

// How every college in the data set rates the clicked factor: a stacked bar of counts,
// plus the share of publics and privates that call it Very Important or Important.
function drawFactorAcross(c, y, w, small) {
  const i = selectedFactor;
  const f = FACTORS[i];
  const mine = c.c7[i];
  const count = { V: 0, I: 0, C: 0, N: 0 };
  let answered = 0;
  COLLEGES.forEach(k => { if (count[k.c7[i]] !== undefined) { count[k.c7[i]]++; answered++; } });

  fill('black');
  textStyle(BOLD);
  const here = mine === '-' ? 'left blank here' : LEVEL_NAMES[mine] + ' here';
  text(f.full + ': ' + here, margin + 10, y + 8, w - 20);
  textStyle(NORMAL);

  const bx = margin + 10, bw = w - 20, by = y + 30, bh = 16;
  let x = bx;
  LEVELS.forEach(lv => {
    if (!count[lv]) return;
    const segW = bw * count[lv] / answered;
    const col = LEVEL_COLORS[lv];
    fill(col[0], col[1], col[2]);
    rect(x, by, segW, bh);
    if (lv === mine) {
      stroke('darkorange');
      strokeWeight(3);
      noFill();
      rect(x + 1.5, by + 1.5, segW - 3, bh - 3);
      noStroke();
      strokeWeight(1);
    }
    fill(lv === 'V' || lv === 'I' ? 'white' : 'black');
    textAlign(CENTER, CENTER);
    textSize(11);
    if (segW > 22) text(count[lv], x + segW / 2, by + bh / 2 + 1);
    x += segW;
  });

  const share = kind => {
    const g = COLLEGES.filter(k => k.type === kind && k.c7[i] !== '-');
    const high = g.filter(k => k.c7[i] === 'V' || k.c7[i] === 'I').length;
    return g.length ? Math.round(100 * high / g.length) : 0;
  };
  fill('dimgray');
  textAlign(LEFT, TOP);
  textSize(small ? 10 : 12);
  text('How many of the ' + answered + ' colleges put it in each column (orange outline = this college). '
    + 'Very Important or Important at ' + share('public') + '% of publics and ' + share('private') + '% of privates.', bx, by + bh + 4, bw);
  textSize(10);
  text('Click the factor again, or anywhere else, to go back.', bx, y + INFO_H - 16, bw);
}

function namesAt(c, lv, from, to) {
  const out = [];
  for (let i = from; i < to; i++) if (c.c7[i] === lv) out.push(FACTORS[i].phrase);
  return out;
}

function listText(a) {
  if (a.length <= 1) return a.join('');
  return a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
}

function standOut(c) {
  const parts = [];
  const vi = namesAt(c, 'V', 0, FACTORS.length);
  if (vi.length) parts.push('Very Important: ' + listText(vi) + '.');

  let personal = 0;
  for (let i = ACADEMIC_COUNT; i < FACTORS.length; i++) if (c.c7[i] !== 'N' && c.c7[i] !== '-') personal++;
  const total = FACTORS.length - ACADEMIC_COUNT;
  if (personal <= 2) parts.push('Only ' + personal + ' of ' + total + ' personal factors ' + (personal === 1 ? 'counts' : 'count') + ', so your academic record does most of the work.');
  else if (personal >= 9) parts.push(personal + ' of ' + total + ' personal factors count: a broad, holistic read of who you are.');
  else parts.push(personal + ' of ' + total + ' personal factors count.');

  const interest = c.c7[17];
  if (interest === 'V' || interest === 'I') parts.push('Demonstrated interest is ' + LEVEL_NAMES[interest] + ', so visits and contact can help.');
  else if (interest === 'N') parts.push('It does not track demonstrated interest.');
  if (c.c7[6] === 'V' || c.c7[6] === 'I') parts.push('Interviews are ' + LEVEL_NAMES[c.c7[6]] + '.');
  return parts.join(' ');
}

// ---------- score vs middle 50% ----------
function drawScore(c, y) {
  const w = canvasWidth - 2 * margin;
  noStroke();
  fill('black');
  textAlign(LEFT, TOP);
  textSize(13);
  textStyle(BOLD);
  text('Where your score falls (C9)', margin, y);
  textStyle(NORMAL);

  const type = testSelect.value();
  const small = canvasWidth < 560;
  textSize(small ? 11 : 12);
  fill('dimgray');
  if (type === 'No score') {
    const forYear = c.policyYear ? ' for ' + c.policyYear + ' applicants' : '';
    let msg;
    if (c.tests === 'Required') msg = 'This college requires an SAT or ACT score' + forYear + '.';
    else if (c.tests === 'Required for some') msg = 'Some applicants must send a score' + forYear + '; check which programs or students need one.';
    else if (c.tests === 'Not considered') msg = 'This college does not consider SAT or ACT scores in admission decisions' + forYear + '.';
    else msg = 'Scores are ' + c.tests.toLowerCase() + ' here' + forYear + ', so you can apply without one.';
    text(msg, margin, y + 20, w);
    return;
  }
  const range = type === 'SAT' ? c.sat : c.act;
  const pct = type === 'SAT' ? c.satPct : c.actPct;
  if (!range) {
    text(c.note || ('No ' + type + ' range reported.'), margin, y + 20, w);
    return;
  }
  const lo = type === 'SAT' ? 400 : 1, hi = type === 'SAT' ? 1600 : 36;
  const vmin = type === 'SAT' ? 900 : 15;
  const bx = margin, bw = w, by = y + 22, bh = 12;
  const sx = v => bx + bw * (constrain(v, vmin, hi) - vmin) / (hi - vmin);
  fill('gainsboro');
  rect(bx, by, bw, bh, 4);
  fill('steelblue');
  rect(sx(range[0]), by, sx(range[1]) - sx(range[0]), bh, 4);
  fill('dimgray');
  textSize(10);
  textAlign(CENTER, TOP);
  text(range[0], sx(range[0]), by + bh + 2);
  text(range[1], sx(range[1]), by + bh + 2);

  const score = parseFloat(scoreInput.value());
  textSize(small ? 11 : 12);
  textAlign(LEFT, TOP);
  if (!isNaN(score) && score >= lo && score <= hi) {
    const mx = sx(score);
    fill('darkorange');
    triangle(mx - 6, by - 7, mx + 6, by - 7, mx, by + 1);
    let where;
    if (score < range[0]) where = 'below the middle 50%';
    else if (score > range[1]) where = 'above the middle 50%';
    else where = 'inside the middle 50%';
    fill('black');
    let msg = 'Your ' + type + ' of ' + score + ' is ' + where + ' of enrolled students (' + range[0] + '–' + range[1] + ').';
    if (c.tests === 'Not considered') msg += ' This college does not use scores to decide admission.';
    else if (score < range[0] && (c.tests === 'Optional' || c.tests === 'Recommended')) msg += ' Tests are ' + c.tests.toLowerCase() + ' here, so you could choose not to send it.';
    if (pct !== null) msg += ' ' + pct + '% of enrolled students sent an ' + type + '.';
    text(msg, margin, by + 28, w);
  } else {
    fill('dimgray');
    text('Enter a ' + type + ' score (' + (type === 'SAT' ? '400–1600' : '1–36') + ') below to place it on the range.', margin, by + 28, w);
  }
}

function mousePressed() {
  if (mouseY > drawHeight || mouseY < 0 || mouseX < 0 || mouseX > canvasWidth) return;
  for (const b of chipBoxes) {
    if (mouseX >= b.x && mouseX <= b.x + b.w && mouseY >= b.y && mouseY <= b.y + b.h) {
      selectedFactor = selectedFactor === b.i ? -1 : b.i;
      return;
    }
  }
  selectedFactor = -1;
}

function windowResized() {
  updateCanvasSize();
  resizeCanvas(canvasWidth, canvasHeight);
  positionControls();
}

function updateCanvasSize() {
  const container = document.querySelector('main');
  if (container) canvasWidth = Math.floor(container.getBoundingClientRect().width);
  computeLayout();
  canvasHeight = drawHeight + controlHeight;
}

// Size the factor columns for the most crowded column across all colleges, so the
// layout stays put when you switch colleges.
const CHIP_H = 18, CHIP_GAP = 3, INFO_H = 96;
function computeLayout() {
  const colW = (canvasWidth - 2 * margin - 3 * 6) / 4;
  const perRow = colW >= 130 ? 2 : 1;
  let maxCount = 0;
  COLLEGES.forEach(c => LEVELS.forEach(lv => {
    maxCount = Math.max(maxCount, c.c7.split('').filter(x => x === lv).length);
  }));
  const boxH = Math.ceil(maxCount / perRow) * (CHIP_H + CHIP_GAP) + 8;
  layout.perRow = perRow;
  layout.boxH = boxH;
  layout.grid = 160;
  layout.info = 160 + 20 + 22 + boxH + 18;   // room for the "left blank" note
  layout.score = layout.info + INFO_H + 10;
  drawHeight = layout.score + 92;
}
