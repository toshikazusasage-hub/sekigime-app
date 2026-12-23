/* 設定とくじの結果の保存（この端末の中だけ） */
(function (root) {
  'use strict';
  var KEY = 'sekigime.v2';
  function empty() { return { tables: [], drawn: [], off: [], showing: null, screen: 'prep' }; }
  root.Store = {
    empty: empty,
    load: function () {
      try {
        var d = JSON.parse(localStorage.getItem(KEY));
        if (d && Array.isArray(d.tables) && Array.isArray(d.drawn)) return Object.assign(empty(), d);
      } catch (e) { /* 壊れていたら初期状態から */ }
      return empty();
    },
    save: function (d) {
      try { localStorage.setItem(KEY, JSON.stringify(d)); return true; } catch (e) { return false; }
    }
  };
})(this);
