/* 画面：準備（幹事）／くじ引き（当日）／一覧 */
(function () {
  'use strict';
  var data = Store.load();
  var appEl = document.getElementById('app'), layer = document.getElementById('layer'), toastEl = document.getElementById('toast');
  var toastTimer = null;
  var refreshPrep = null; // 準備画面の人数などの表示だけを更新する（入力欄やボタンは作り直さない）
  var readyAt = 0;        // この時刻までは引けない（「次の人へ」の連打で次のくじを引かないため）

  /* ---------- 部品 ---------- */
  function h(tag, props) {
    var el = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      if (k === 'on') Object.keys(props.on).forEach(function (ev) { el.addEventListener(ev, props.on[ev]); });
      else if (k in el) el[k] = props[k];
      else el.setAttribute(k, props[k]);
    });
    [].slice.call(arguments, 2).forEach(function add(c) {
      if (Array.isArray(c)) c.forEach(add);
      else if (c != null && c !== false) el.appendChild(typeof c === 'object' ? c : document.createTextNode(c));
    });
    return el;
  }
  function btn(label, cls, fn, disabled) {
    return h('button', { type: 'button', className: 'btn ' + (cls || ''), disabled: !!disabled, on: { click: fn } }, label);
  }
  function toast(msg) {
    toastEl.textContent = msg; toastEl.className = 'show';
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { toastEl.className = ''; }, 3000);
  }
  function closeLayer() { layer.textContent = ''; }
  function sheet(title, body, buttons) {
    closeLayer();
    layer.appendChild(h('div', { className: 'overlay' },
      h('div', { className: 'sheet', role: 'dialog', 'aria-label': title },
        h('h2', {}, title), body, h('div', { className: 'row end' }, buttons))));
  }
  function ask(title, text, okLabel, fn) {
    sheet(title, h('p', {}, text), [
      btn('やめる', '', closeLayer),
      btn(okLabel, 'danger', function () { closeLayer(); fn(); })
    ]);
  }
  function save() { if (!Store.save(data)) toast('保存できなかった。端末の空き容量などを確認'); }
  function commit() { save(); render(); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  function tableOf(num) { return data.tables.filter(function (t) { return t.numbers.indexOf(num) >= 0; })[0]; }
  function rest() { return Logic.remaining(data.tables, data.drawn, data.off); }
  function offCount() { return data.off.filter(function (n) { return data.drawn.indexOf(n) < 0; }).length; }
  function go(name) { data.screen = name; commit(); window.scrollTo(0, 0); }
  function tableName(i) { return (i < 26 ? String.fromCharCode(65 + i) : i + 1) + 'テーブル'; }

  /* ---------- 準備 ---------- */
  /* テーブルを差し替える。引き終わった番号が無くなるときは確認する */
  function setTables(next, inPlace) {
    var nums = Logic.allNumbers(next);
    var lost = data.drawn.filter(function (n) { return nums.indexOf(n) < 0; });
    function apply() {
      var exists = function (n) { return nums.indexOf(n) >= 0; };
      data.drawn = data.drawn.filter(exists); data.off = data.off.filter(exists); data.tables = next;
    }
    function run() { apply(); commit(); }
    // 欄を直してすぐ別のボタンや欄をタップしたとき、画面を作り直すとそのタップが効かなくなる
    if (!lost.length && inPlace) { apply(); save(); refreshPrep(); return; }
    if (!lost.length) return run();
    render();
    ask('席の番号を変える', 'すでに引かれた番号 ' + lost.join(', ') + ' が無くなる。', '変える', run);
  }
  function current(t) { return data.tables.filter(function (x) { return x.id === t.id; })[0] || t; }
  function changeTable(t, patch) {
    setTables(data.tables.map(function (x) { return x.id === t.id ? Object.assign({}, x, patch) : x; }), true);
  }

  function prepScreen() {
    var nums = Logic.allNumbers(data.tables), drawn = data.drawn.length, status = h('p');
    var make = makeCard(nums), tables = data.tables.length > 0 && tablesCard();
    refreshPrep = function () {
      var errs = Logic.validate(data.tables), n = Logic.allNumbers(data.tables).length;
      status.className = errs.length ? 'errors' : 'ready';
      status.textContent = errs[0] || '準備完了: くじ ' + n + ' 本' + (offCount() ? '(うち出さない番号 ' + offCount() + ')' : '');
      make.querySelector('input').value = n || '';
      if (tables) tables.querySelector('small').textContent = n + ' 席';
    };
    refreshPrep();
    return h('main', { className: 'body prep' },
      drawn > 0 && h('p', { className: 'note' }, 'くじは ' + drawn + ' 本引かれている。'),
      make, tables,
      h('section', { className: 'card' },
        status,
        h('div', { className: 'row' }, btn(drawn ? 'くじ引きを続ける' : 'くじ引きを始める', 'primary big', startKuji)),
        h('div', { className: 'row end' }, btn('最初からやり直す', 'small', resetDraws, !drawn))));
  }
  function startKuji() {
    var errs = Logic.validate(data.tables);
    if (errs.length) { toast(errs[0]); return; }
    go('kuji');
  }
  function resetDraws() {
    ask('最初からやり直す', '引いた ' + data.drawn.length + ' 本をすべて戻す。席の番号と「出さない」の設定は残る。', '戻す', function () { data.drawn = []; commit(); });
  }

  function makeCard(nums) {
    var people = h('input', { type: 'number', inputMode: 'numeric', min: 1, max: 99, value: nums.length || '', placeholder: '例 20', 'aria-label': '人数' });
    var count = h('input', { type: 'number', inputMode: 'numeric', min: 1, max: 20, value: data.tables.length || 1, 'aria-label': 'テーブルの数' });
    return h('section', { className: 'card' },
      h('h2', {}, '人数から番号を作る'),
      h('div', { className: 'make' },
        h('label', {}, '人数', people), h('label', {}, 'テーブルの数', count),
        btn('作る', 'primary', function () {
          var n = Math.floor(+people.value), k = Math.floor(+count.value);
          if (!(n >= 1 && n <= 99)) { toast('人数は 1〜99 で入力する'); return; }
          if (!(k >= 1 && k <= 20 && k <= n)) { toast('テーブルの数は 1〜' + Math.min(n, 20) + ' で入力する'); return; }
          document.activeElement.blur();
          setTables(Logic.split(n, k).map(function (nums, i) { return { id: uid(), name: tableName(i), numbers: nums }; }));
        })));
  }

  function tablesCard() {
    return h('section', { className: 'card' },
      h('h2', {}, 'テーブルと番号 ', h('small', {})),
      h('p', { className: 'hint' }, '番号は「1-6」「1, 3, 5」のように直せる。出さない番号は「一覧」で選べる'),
      data.tables.map(function (t) {
        return h('div', { className: 'table-row' },
          h('input', { value: t.name, 'aria-label': 'テーブル名', on: { change: function () {
            var name = this.value.trim();
            if (name) { t.name = name; changeTable(t, { name: name }); } else this.value = t.name;
          } } }),
          h('input', {
            value: Logic.formatNumbers(t.numbers), placeholder: '番号', 'aria-label': t.name + ' の番号',
            on: { change: function () {
              var n = Logic.parseNumbers(this.value);
              if (n) { this.value = Logic.formatNumbers(n); changeTable(t, { numbers: n }); }
              else { this.value = Logic.formatNumbers(current(t).numbers); toast('番号を読み取れなかった。「1-6」のように入力する'); }
            } }
          }),
          h('button', { type: 'button', className: 'x', 'aria-label': t.name + ' を削除', on: { click: function () {
            setTables(data.tables.filter(function (x) { return x.id !== t.id; }));
          } } }, '×'));
      }),
      h('div', { className: 'row' }, btn('テーブルを追加', '', function () {
        var nums = Logic.allNumbers(data.tables);
        var max = nums.length ? Math.max.apply(null, nums) : 0, name, i = data.tables.length;
        do { name = tableName(i++); } while (data.tables.some(function (t) { return t.name === name; }));
        setTables(data.tables.concat({ id: uid(), name: name, numbers: [max + 1, max + 2, max + 3, max + 4] }));
      })));
  }

  /* ---------- くじ引き ---------- */
  function drawOne() {
    if (layer.firstChild || Date.now() < readyAt) return;
    var num = Logic.draw(data.tables, data.drawn, data.off);
    if (num == null) return;
    var nums = rest();                       // 回っている間も、出さない番号は見せない
    data.drawn.push(num); data.showing = num; save();   // 途中で閉じても、開き直せば同じ番号を見せられるよう先に保存する
    showResult(num, nums);
  }
  /* 結果の画面。nums があれば数字を回してから見せる */
  function showResult(num, nums) {
    var long = Math.max.apply(null, Logic.allNumbers(data.tables)) > 99 ? ' long' : '';   // 3桁は文字を小さくする
    var numEl = h('div', { className: 'num rolling' + long }, '?'), foot = h('div', { className: 'result-foot' });
    layer.appendChild(h('div', { className: 'overlay result' }, numEl, foot));
    var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var timer = nums && setInterval(function () { numEl.textContent = nums[Math.floor(Math.random() * nums.length)]; }, 70);
    setTimeout(function () {
      clearInterval(timer);
      numEl.textContent = num; numEl.className = 'num fixed' + long;
      foot.appendChild(h('p', {}, data.tables.length > 1 ? tableOf(num).name : '番の席へどうぞ'));
      foot.appendChild(btn('次の人へ', 'primary big', function () { readyAt = Date.now() + 700; data.showing = null; closeLayer(); commit(); }));
    }, calm || !nums ? 0 : 1800);
  }

  function kujiScreen() {
    var left = rest().length;
    return h('main', { className: 'body kuji' },
      left
        ? h('button', { type: 'button', className: 'draw', on: { click: drawOne } }, 'くじを引く')
        : h('p', { className: 'lead' }, !data.drawn.length ? '出せる番号がない' : offCount() ? '出せる番号は全部引かれた' : 'くじは全部引かれた'),
      h('p', { className: 'left' }, left ? '残り ' + left + ' 本' : ''),
      !left && btn('一覧を見る', 'primary big', function () { go('list'); }));
  }

  /* ---------- 一覧 ---------- */
  function listScreen() {
    if (!data.tables.length) return h('main', { className: 'body' }, h('p', { className: 'hint' }, 'まず「準備」で席の番号を作る'));
    var last = data.drawn[data.drawn.length - 1];
    return h('main', { className: 'body' },
      h('p', { className: 'counts' }, '出た ' + data.drawn.length + ' / 残り ' + rest().length + ' / 出さない ' + offCount() +
        (last != null ? ' (最後 ' + last + ')' : '')),
      h('p', { className: 'hint' }, '白い番号をタップすると「出さない」に切り替わる。もう一度で戻る。' + (last != null ? '赤い番号はくじに戻せる。' : '')),
      h('div', { className: 'tables' }, data.tables.map(function (t) {
        return h('section', { className: 'card table' }, h('h2', {}, t.name),
          h('div', { className: 'seats' }, t.numbers.map(function (n) {
            var done = data.drawn.indexOf(n) >= 0, off = !done && data.off.indexOf(n) >= 0;
            return h('button', { type: 'button', className: 'seat' + (done ? ' done' : off ? ' off' : ''), 'aria-label': n + ' 番 ' + (done ? '出た' : off ? '出さない' : '残り'),
              on: { click: function () {
                if (!done) {
                  data.off = off ? data.off.filter(function (x) { return x !== n; }) : data.off.concat(n);
                  commit(); return;
                }
                ask(n + ' 番をくじに戻す', '間違えて引いたときに使う。この番号はもう一度引けるようになる。', '戻す', function () {
                  data.drawn = data.drawn.filter(function (x) { return x !== n; }); commit();
                });
              } } }, String(n));
          })));
      })));
  }

  /* ---------- 全体 ---------- */
  function render() {
    if (data.screen === 'kuji' && Logic.validate(data.tables).length) data.screen = 'prep';
    var kuji = data.screen === 'kuji';
    var tab = function (id, label, fn) {
      return h('button', { type: 'button', className: 'tab', 'aria-current': data.screen === id ? 'page' : 'false', on: { click: fn || function () { go(id); } } }, label);
    };
    appEl.textContent = '';
    appEl.appendChild(h('header', { className: 'bar' },
      h('h1', {}, kuji ? '席くじ' : '席決め'),
      kuji ? btn('幹事用', 'small', function () { go('list'); }) : h('nav', {}, tab('prep', '準備'), tab('kuji', 'くじ', startKuji), tab('list', '一覧'))));
    appEl.appendChild(kuji ? kujiScreen() : data.screen === 'list' ? listScreen() : prepScreen());
  }

  render();
  if (data.showing != null && data.screen === 'kuji' && tableOf(data.showing)) showResult(data.showing);   // 「次の人へ」の前に閉じていた
  // Mac での確認中は古いファイルが残らないよう、キャッシュを使わない（?sw を付けると使う）
  var local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && location.search.indexOf('sw') < 0;
  if ('serviceWorker' in navigator && !local) navigator.serviceWorker.register('sw.js').catch(function () {});
})();
