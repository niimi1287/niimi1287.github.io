/* TOPボタンが、フッターに重ならないよう、一番下では上に持ち上がる */
(function () {
  var btn = document.querySelector('.to-top');
  var footer = document.querySelector('footer');
  if (!btn || !footer) return;
  function update() {
    var over = window.innerHeight - footer.getBoundingClientRect().top;
    btn.style.setProperty('--lift', Math.max(0, over) + 'px');
  }
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
})();
