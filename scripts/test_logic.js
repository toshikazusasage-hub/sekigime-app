/* くじのテスト： node scripts/test_logic.js */
const assert = require('assert');
const L = require('../app/js/logic.js');
const tbl = (...ns) => ns.map((s, i) => ({ id: 't' + i, name: 'T' + i, numbers: L.parseNumbers(s) }));

// 番号の読み取り
assert.deepStrictEqual(L.parseNumbers('１〜３、8'), [1, 2, 3, 8]);
assert.deepStrictEqual(L.parseNumbers('1 - 3 5'), [1, 2, 3, 5]);
assert.deepStrictEqual(L.parseNumbers(''), []);
['a', '3-1', '0', '1-'].forEach(s => assert.strictEqual(L.parseNumbers(s), null, s));
assert.strictEqual(L.formatNumbers([1, 2, 3, 8]), '1-3, 8');

// 設定の間違い
assert.strictEqual(L.validate([]).length, 1);
assert.strictEqual(L.validate(tbl('1-3', '3-4')).length, 1);
assert.strictEqual(L.validate(tbl('1-3', '4-6')).length, 0);

// 均等に分ける
assert.deepStrictEqual(L.split(8, 3), [[1, 2, 3], [4, 5, 6], [7, 8]]);

// 全部引くと、全番号がちょうど1回ずつ出て、その後は null
const t = tbl('1-7', '9-14', '20');
for (let i = 0; i < 1000; i++) {
  const d = []; let n;
  while ((n = L.draw(t, d, [])) != null) d.push(n);
  assert.deepStrictEqual(d.slice().sort((a, b) => a - b), L.allNumbers(t));
}

// 出さない番号は出ず、解除すると出るようになる
for (let i = 0; i < 1000; i++) {
  const d = [], off = [1, 20]; let n;
  while ((n = L.draw(t, d, off)) != null) d.push(n);
  assert.deepStrictEqual(d.slice().sort((a, b) => a - b), L.allNumbers(t).filter(x => !off.includes(x)));
  assert.strictEqual(L.draw(t, d, [20]), 1);
}

// 公平さ：何番目に引いても、各番号の出る確率はほぼ同じ
const f = tbl('1-3', '4-5'), N = 50000, cnt = {};
for (let i = 0; i < N; i++) { const d = []; for (let k = 0; k < 5; k++) { const n = L.draw(f, d, []); d.push(n); cnt[k + '-' + n] = (cnt[k + '-' + n] || 0) + 1; } }
assert.strictEqual(Object.keys(cnt).length, 25);
Object.values(cnt).forEach(v => assert(Math.abs(v / N - 0.2) < 0.012, v / N));
console.log('OK');
