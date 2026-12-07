// 濾鏡明信片：拖著圓形鏡片移動（鏡片會「緩緩跟上」手指），鏡片裡面是戴上濾鏡看到的樣子
//   同一張簽名會照片、兩個相反的故事：紅色鏡片＝被裁過的特寫（她像在甩開粉絲）、藍色鏡片＝完整畫面（她是被強拉的人）
//   「看完整畫面」三顆按鈕：不用拖
//     全部紅色／全部藍色：鏡片從中間慢慢放大到蓋滿整張明信片
//     兩張一起看：明信片分成兩半，左（手機是上）紅、右（手機是下）藍，兩張都是完整畫面
(function () {
  var stage = document.getElementById('lensStage');
  if (!stage) return;
  var red = document.getElementById('lensRed'), blue = document.getElementById('lensBlue'), ring = document.getElementById('lensRing');
  var caption = document.getElementById('lensCaption');
  var CAPTIONS = {
    red: '紅色鏡片的頭條：「宋羽晴當場甩開粉絲！」——只看得到她收回手的那一瞬間。',
    blue: '藍色鏡片的頭條：「私生飯強拉女星，她嚇得往後退。」——看見全部，故事完全相反。',
    both: '同一個瞬間，兩個相反的頭條：紅色說她甩開粉絲，藍色看見她是被強拉的人。'
  };
  var target = { x: 0.5, y: 0.5 }, cur = { x: 0.5, y: 0.5 }, dragging = false, touched = false;
  var lens = 'red', full = null;              // full：null＝拖鏡片、'red'／'blue'＝整張、'both'＝兩張一起
  var rCur = 0, rTarget = 0;

  function lensRadius() { return Math.max(70, Math.min(stage.clientWidth, stage.clientHeight) * 0.26); }
  function fullRadius() { return Math.hypot(stage.clientWidth, stage.clientHeight) * 0.55; }
  function render() {
    var css = { '--x': (cur.x * 100) + '%', '--y': (cur.y * 100) + '%', '--r': rCur + 'px', '--rpx': rCur + 'px' };
    for (var k in css) stage.style.setProperty(k, css[k]);
  }
  function setFrom(e) {
    var b = stage.getBoundingClientRect();
    target.x = Math.min(1, Math.max(0, (e.clientX - b.left) / b.width));
    target.y = Math.min(1, Math.max(0, (e.clientY - b.top) / b.height));
  }
  stage.addEventListener('pointerdown', function (e) {
    if (full) return;                           // 看完整畫面時不用拖
    dragging = true; touched = true; stage.setPointerCapture(e.pointerId); setFrom(e);
  });
  stage.addEventListener('pointermove', function (e) { if (dragging) setFrom(e); });
  stage.addEventListener('pointerup', function () { dragging = false; });
  stage.addEventListener('pointercancel', function () { dragging = false; });

  var last = performance.now();
  rCur = lensRadius();
  (function tick(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (full === 'red' || full === 'blue') { target.x = 0.5; target.y = 0.5; rTarget = fullRadius(); }
    else {
      rTarget = lensRadius();
      if (!touched) {          // 還沒碰之前：鏡片自己慢慢繞一小圈，提示可以拖
        var t = now / 1000;
        target.x = 0.5 + Math.cos(t * 0.6) * 0.18;
        target.y = 0.5 + Math.sin(t * 0.6) * 0.12;
      }
    }
    var k = 1 - Math.exp(-dt * 10), kr = 1 - Math.exp(-dt * 6);   // 位置、大小都慢慢跟上（緩動）
    cur.x += (target.x - cur.x) * k;
    cur.y += (target.y - cur.y) * k;
    rCur += (rTarget - rCur) * kr;
    render();
    requestAnimationFrame(tick);
  })(last);

  function setCaption(key) {
    caption.style.opacity = '0';
    setTimeout(function () { caption.textContent = CAPTIONS[key]; caption.style.opacity = '1'; }, 300);
  }
  function showLens(which) {
    red.style.opacity = which === 'red' ? '1' : '0';
    blue.style.opacity = which === 'blue' ? '1' : '0';
    ring.classList.toggle('blue', which === 'blue');
  }
  function mark(sel, attr, value) {
    document.querySelectorAll(sel).forEach(function (b) {
      var on = b.dataset[attr] === value;
      b.classList.toggle('on', on);
      if (b.hasAttribute('aria-selected')) b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }
  // 「兩張一起看」要換版面：先淡出 → 換 → 再淡入
  function setBoth(on, then) {
    if (stage.classList.contains('both') === on) { then(); return; }
    stage.classList.add('fading');
    setTimeout(function () {
      stage.classList.toggle('both', on);
      then();
      requestAnimationFrame(function () { stage.classList.remove('fading'); });
    }, 260);
  }

  // 用鏡片看（拖）
  document.querySelectorAll('.lp').forEach(function (btn) {
    btn.addEventListener('click', function () {
      lens = btn.dataset.lens; full = null;
      mark('.lp', 'lens', lens); mark('.lf', 'full', '');
      stage.classList.remove('full');
      setBoth(false, function () { showLens(lens); });
      setCaption(lens);
    });
  });
  // 看完整畫面
  document.querySelectorAll('.lf').forEach(function (btn) {
    btn.addEventListener('click', function () {
      full = btn.dataset.full;
      mark('.lf', 'full', full); mark('.lp', 'lens', '');
      stage.classList.toggle('full', full !== 'both');
      if (full === 'both') setBoth(true, function () { red.style.opacity = '1'; blue.style.opacity = '1'; });
      else { lens = full; setBoth(false, function () { showLens(full); }); }
      setCaption(full);
    });
  });
  window.addEventListener('resize', render);
})();
