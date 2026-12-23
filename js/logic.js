/* くじのロジック（画面に依存しない。Node のテストからも読み込む）
 * tables: [{id, name, numbers:[1,2,...]}]
 * drawn : 引き終わった番号（引いた順）
 * off   : 出さない番号
 */
(function (root) {
  'use strict';

  /* 「1-6, 8」→ [1,2,3,4,5,6,8]。読めなければ null。全角・「、」「〜」も可 */
  function parseNumbers(text) {
    var s = String(text).normalize('NFKC').replace(/[〜~ー−–—‐]/g, '-').replace(/、/g, ',').replace(/\s*-\s*/g, '-').trim();
    if (!s) return [];
    var out = [], parts = s.split(/[,\s]+/).filter(Boolean);
    for (var i = 0; i < parts.length; i++) {
      var m = /^(\d{1,3})(?:-(\d{1,3}))?$/.exec(parts[i]);
      if (!m) return null;
      var a = +m[1], b = m[2] ? +m[2] : a;
      if (a < 1 || b < a) return null;
      for (var n = a; n <= b; n++) if (out.indexOf(n) < 0) out.push(n);
    }
    return out.sort(function (x, y) { return x - y; });
  }

  /* [1,2,3,8] → "1-3, 8" */
  function formatNumbers(nums) {
    var out = [];
    for (var i = 0; i < nums.length; i++) {
      var a = nums[i];
      while (i + 1 < nums.length && nums[i + 1] === nums[i] + 1) i++;
      out.push(a === nums[i] ? String(a) : a + '-' + nums[i]);
    }
    return out.join(', ');
  }

  function allNumbers(tables) {
    return tables.reduce(function (acc, t) { return acc.concat(t.numbers); }, []);
  }

  /* 設定の間違いを日本語で返す（空なら問題なし） */
  function validate(tables) {
    var nums = allNumbers(tables), dup = [];
    if (!nums.length) return ['席の番号がまだない'];
    nums.forEach(function (n, i) { if (nums.indexOf(n) !== i && dup.indexOf(n) < 0) dup.push(n); });
    return dup.length ? ['番号 ' + dup.join(', ') + ' が複数のテーブルで重なっている'] : [];
  }

  /* これから出る番号（引かれた番号と、出さない番号を除く） */
  function remaining(tables, drawn, off) {
    return allNumbers(tables).filter(function (n) { return drawn.indexOf(n) < 0 && off.indexOf(n) < 0; });
  }

  /* 残りから1つ引く。残りがなければ null */
  function draw(tables, drawn, off, rnd) {
    var rest = remaining(tables, drawn, off);
    return rest.length ? rest[Math.floor((rnd || Math.random)() * rest.length)] : null;
  }

  /* total 席を count 卓に均等に分け、1から連番を振る */
  function split(total, count) {
    var out = [], start = 1;
    for (var i = 0; i < count; i++) {
      var size = Math.floor(total / count) + (i < total % count ? 1 : 0), nums = [];
      for (var n = 0; n < size; n++) nums.push(start++);
      out.push(nums);
    }
    return out;
  }

  var api = {
    parseNumbers: parseNumbers, formatNumbers: formatNumbers, allNumbers: allNumbers,
    validate: validate, remaining: remaining, draw: draw, split: split
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Logic = api;
})(this);
