// Run: node tests/exams.test.js — checks the built-in answer keys against the totals printed on the official 정답표
global.window = global;
const EXAMS = require('../js/exams.js');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('✗ ' + m); } };
// answer-frequency rows (답지 빈도) from each official key: [listening ①②③④], [reading ①②③④]
const FREQ = { topik35b: [[8, 8, 7, 7], [10, 9, 11, 10]] };
for (const e of EXAMS) {
  ok(e.key.length === 70 && e.points.length === 70, `${e.id}: 70 answers and 70 points`);
  ok(e.key.every(x => x >= 1 && x <= 4), `${e.id}: answers are 1–4`);
  const sum = a => a.reduce((x, y) => x + y, 0);
  ok(sum(e.points.slice(0, 30)) === 100, `${e.id}: listening points total 100`);
  ok(sum(e.points.slice(30)) === 100, `${e.id}: reading points total 100`);
  const f = FREQ[e.id];
  if (f) [e.key.slice(0, 30), e.key.slice(30)].forEach((part, k) => {
    const got = [1, 2, 3, 4].map(c => part.filter(x => x === c).length);
    ok(String(got) === String(f[k]), `${e.id} ${k ? 'reading' : 'listening'} answer counts ${got} vs official ${f[k]}`);
  });
}
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
