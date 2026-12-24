/* Other Projects：3秒止まる → 1枚ぶんスッと動く、を繰り返す（無限ループ）
   ・矢印で1つずつ送れる（押したあとはまた3秒止まる）
   ・マウスを乗せている間／キーボードで触っている間は止まる
   ・OSの「視差効果を減らす」設定では自動で動かさない
   既存の js/others.js の代わりに読み込む */
(function () {
  'use strict';
  var track = document.querySelector('.others__track');
  if (!track || track.children.length < 2) return;
  var viewport = track.closest('.others__viewport') || track.parentElement;
  var buttons = document.querySelectorAll('.others__btn');

  var HOLD = 3000;   // 止まっている時間(ms)
  var MOVE = 900;    // 動く時間(ms)
  var EASE = 'cubic-bezier(.65,0,.35,1)';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  var busy = false, timer = null, paused = false;

  viewport.scrollLeft = 0;
  track.style.transform = 'translate3d(0,0,0)';

  function step() {
    var li = track.children;
    return li[1].offsetLeft - li[0].offsetLeft;   // カード幅＋すき間
  }

  function move(dir) {
    if (busy) return;
    busy = true;
    var w = step();
    var dur = reduce.matches ? 0 : MOVE;

    if (dir > 0) {
      track.style.transition = 'transform ' + dur + 'ms ' + EASE;
      track.style.transform = 'translate3d(' + (-w) + 'px,0,0)';
      setTimeout(function () {
        track.style.transition = 'none';
        track.appendChild(track.firstElementChild);   // 先頭を最後へ回して無限ループに
        track.style.transform = 'translate3d(0,0,0)';
        busy = false;
      }, dur + 40);
    } else {
      track.style.transition = 'none';
      track.insertBefore(track.lastElementChild, track.firstElementChild);
      track.style.transform = 'translate3d(' + (-w) + 'px,0,0)';
      void track.offsetWidth;                          // 位置を確定させてから動かす
      track.style.transition = 'transform ' + dur + 'ms ' + EASE;
      track.style.transform = 'translate3d(0,0,0)';
      setTimeout(function () {
        track.style.transition = 'none';
        busy = false;
      }, dur + 40);
    }
  }

  function stop() { clearInterval(timer); timer = null; }
  function start() {
    stop();
    if (reduce.matches) return;
    timer = setInterval(function () {
      if (!paused && !document.hidden) move(1);
    }, HOLD + MOVE);
  }

  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      move(Number(b.getAttribute('data-dir')) || 1);
      start();                                         // 押したあとも、もう一度ちゃんと止まる
    });
  });

  viewport.addEventListener('mouseenter', function () { paused = true; });
  viewport.addEventListener('mouseleave', function () { paused = false; });
  viewport.addEventListener('focusin',    function () { paused = true; });
  viewport.addEventListener('focusout',   function () { paused = false; });

  start();
})();
