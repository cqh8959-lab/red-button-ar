/* =====================================================================
 * site.js — 介紹網站（/site/）的「整頁小互動」
 * ---------------------------------------------------------------------
 * 這個檔案在 index.html 最下面用 <script src="site.js"> 載入。
 * 瀏覽器讀到它時，網頁的 HTML 已經建好了，所以可以直接用
 * document.querySelector(...) 找到網頁上的元素，再幫它們加上互動。
 *
 * 讀這個檔案前先認識幾個名詞：
 *   document.querySelector('.abc')     找「第一個」class 叫 abc 的元素
 *   document.querySelectorAll('.abc')  找「全部」class 叫 abc 的元素（一個清單）
 *   el.addEventListener('click', fn)   「當 el 被點的時候，執行 fn 這個函式」
 *   el.classList.add / remove / toggle 幫元素加上／拿掉／切換一個 class，
 *                                       真正的樣子（顏色、動畫）寫在 site.css 裡
 *   requestAnimationFrame(fn)          「下一次畫面要更新時（大約 1/60 秒後）執行 fn」，
 *                                       做動畫時一直呼叫自己，就變成每一幀都更新
 *   (function () { ... })();           立即執行的函式：把變數包在裡面，不會跟別的檔案撞名
 * ===================================================================== */

// 字不要換行：放不下就把字慢慢縮小（最小 minPx），永遠一行
// 掛在 window 上，其他檔案（例如 quiz.js）也能呼叫 window.fitOneLine(...)
// 參數：el＝要放字的元素、text＝要放的字、minPx＝字最小可以縮到幾像素
window.fitOneLine = function (el, text, minPx) {
  if (!el) return;
  if (text != null) el.dataset.fitText = text;
  var full = el.dataset.fitText != null ? el.dataset.fitText : el.textContent;
  var shown = el.textContent;
  el.style.whiteSpace = 'nowrap';
  el.style.fontSize = '';
  var size = parseFloat(getComputedStyle(el).fontSize), min = minPx || 11;
  el.textContent = full;                                   // 用整句量（打字機還沒打完也先算好大小）
  while (el.scrollWidth > el.clientWidth + 1 && size > min) { size -= 0.5; el.style.fontSize = size + 'px'; }
  el.textContent = shown;
};
// 視窗大小改變時，所有用過 fitOneLine 的字重新算一次大小
window.addEventListener('resize', function () {
  document.querySelectorAll('[data-fit-text]').forEach(function (el) { window.fitOneLine(el); });
});

// 整頁的小互動：捲動出現、編輯台換標題、便條紙翻面、角色卡跟著滑鼠傾斜＋點了說話、波浪分隔線
(function () {
  // 緩動曲線：t 從 0 到 1，一開始變化快、最後慢慢停下（ease-out）
  function ease(t) { return 1 - Math.pow(1 - t, 3); }

  // ---------- 上方選單：往下捲之後加深色底 ----------
  var topbar = document.querySelector('.topbar');
  var floatPlay = document.getElementById('floatPlay');
  function onScroll() {
    if (topbar) topbar.classList.toggle('scrolled', window.scrollY > 40);
    if (floatPlay) floatPlay.classList.toggle('show', window.scrollY > window.innerHeight * 0.6);   // 捲過首頁才出現
  }
  // passive: true＝告訴瀏覽器「這個函式不會阻止捲動」，手機捲起來比較順
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ---------- 立即試玩：有填遊戲網址就開新分頁；沒有就捲到下面的故事介紹 ----------
  var play = document.getElementById('playBtn');
  if (play && play.dataset.playUrl) { play.href = play.dataset.playUrl; play.target = '_blank'; play.rel = 'noopener noreferrer'; }

  // ---------- 問卷與評論表單（網址在 forms.js） ----------
  var forms = window.RB_FORMS || {};
  document.querySelectorAll('[data-form]').forEach(function (a) {
    var url = forms[a.dataset.form];
    if (url) { a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; }
    else {
      a.classList.add('soon');
      a.setAttribute('aria-disabled', 'true');
      var em = a.querySelector('em');
      if (em) em.textContent = '準備中';
      if (a.classList.contains('feedback-open')) a.hidden = true;
      a.addEventListener('click', function (e) { e.preventDefault(); });
    }
  });
  // 評論區改成網站上自己的留言框（comment.js）

  // ---------- 捲動到才出現 ----------
  // 做法：IntersectionObserver 會在元素「進入畫面」時通知我們，
  //       我們就加上 class 'in'，CSS 裡寫好 .reveal.in 的樣子（淡入、往上滑）
  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.15 });
    // 每三個一組，前後差 0.08 秒出現，看起來一個接一個
    items.forEach(function (el, i) { el.style.transitionDelay = (i % 3) * 0.08 + 's'; io.observe(el); });
  } else items.forEach(function (el) { el.classList.add('in'); });

  // ---------- 編輯台：換標題，流量和良心跟著變 ----------
  // 每個選項按鈕的 data-t＝新標題、data-v＝流量（%）、data-c＝良心（%），寫在 index.html 裡
  var title = document.getElementById('draftTitle');
  window.fitOneLine(title, title.textContent, 14);
  document.querySelectorAll('.choice').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.choice').forEach(function (b) { var on = b === btn; b.classList.toggle('on', on); b.setAttribute('aria-checked', on ? 'true' : 'false'); });
      title.classList.add('swap');
      setTimeout(function () { title.textContent = btn.dataset.t; window.fitOneLine(title, btn.dataset.t, 14); title.classList.remove('swap'); }, 250);
      document.getElementById('gTraffic').style.width = btn.dataset.v + '%';
      document.getElementById('gConscience').style.width = btn.dataset.c + '%';
    });
  });

  // ---------- 便條紙翻面 ----------
  document.querySelectorAll('.flip').forEach(function (f) {
    f.addEventListener('click', function () { f.classList.toggle('open'); });
  });

  // ---------- 角色卡：跟著滑鼠輕輕傾斜；點了說一句話（打字機） ----------
  document.querySelectorAll('.person').forEach(function (card) {
    // rx, ry＝現在的傾斜角度；tx, ty＝滑鼠希望的角度。每一幀讓現在的角度往目標靠近 12%（緩動）
    var rx = 0, ry = 0, tx = 0, ty = 0, running = false, typing = null;
    function loop() {
      rx += (tx - rx) * 0.12; ry += (ty - ry) * 0.12;
      card.style.transform = 'perspective(800px) rotateX(' + rx + 'deg) rotateY(' + ry + 'deg)';
      if (Math.abs(tx - rx) > 0.01 || Math.abs(ty - ry) > 0.01) requestAnimationFrame(loop); else running = false;
    }
    function go() { if (!running) { running = true; requestAnimationFrame(loop); } }
    card.addEventListener('pointermove', function (e) {
      var b = card.getBoundingClientRect();
      ty = ((e.clientX - b.left) / b.width - 0.5) * 12;
      tx = -((e.clientY - b.top) / b.height - 0.5) * 10;
      go();
    });
    card.addEventListener('pointerleave', function () { tx = ty = 0; go(); });
    card.addEventListener('click', function () {
      var on = card.classList.toggle('chibi-on');          // 變成 Q 版／變回來
      if (!on) { card.classList.remove('talk'); return; }
      var bubble = card.querySelector('.bubble'), text = card.dataset.say, i = 0;
      if (typing) clearInterval(typing);
      bubble.textContent = '';
      window.fitOneLine(bubble, text, 10);                 // 一句話一行：放不下就縮小字
      card.classList.add('talk');
      typing = setInterval(function () {
        bubble.textContent = text.slice(0, ++i);
        if (i >= text.length) {
          clearInterval(typing);
          typing = setTimeout(function () { card.classList.remove('talk'); }, 2600);
        }
      }, 55);
    });
  });

  // ---------- 波浪分隔線：一條會慢慢晃的「流量」，捲越快晃越大 ----------
  // 用 <canvas> 自己畫：每一幀依照時間 t 算出正弦波（Math.sin）的高度，連成一條線再填色
  // energy＝捲動的速度，捲越快波越高，然後每一幀慢慢衰減（*0.96）
  var seps = [];
  document.querySelectorAll('.wave-sep canvas').forEach(function (c) { seps.push({ c: c, ctx: c.getContext('2d'), flip: c.parentNode.classList.contains('flip-y') }); });
  var lastY = window.scrollY, energy = 0;
  window.addEventListener('scroll', function () { energy = Math.min(1, energy + Math.abs(window.scrollY - lastY) / 600); lastY = window.scrollY; }, { passive: true });
  function draw(now) {
    var t = now / 1000;
    energy *= 0.96;
    seps.forEach(function (s) {
      var w = s.c.clientWidth, h = s.c.clientHeight, d = Math.min(window.devicePixelRatio || 1, 2);
      if (s.c.width !== Math.round(w * d)) { s.c.width = Math.round(w * d); s.c.height = Math.round(h * d); }
      var ctx = s.ctx; ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, w, h);
      var amp = 6 + energy * 18;
      for (var layer = 0; layer < 2; layer++) {
        ctx.beginPath();
        ctx.moveTo(0, s.flip ? 0 : h);
        for (var x = 0; x <= w + 10; x += 10) {
          var y = h * 0.5 + Math.sin(x * 0.01 + t * (1.2 + layer * 0.4) + layer * 2) * amp + Math.sin(x * 0.027 - t) * amp * 0.4;
          ctx.lineTo(x, s.flip ? h - y : y);
        }
        ctx.lineTo(w, s.flip ? 0 : h); ctx.closePath();
        ctx.fillStyle = layer === 0 ? 'rgba(200,36,45,.35)' : '#1b1830';
        ctx.fill();
      }
    });
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
})();

// ---------- 上方選單：捲到哪一區，選單上那個字就變亮、底下長出紅線 ----------
(function () {
  var links = Array.prototype.slice.call(document.querySelectorAll('.topbar nav a[href^="#"]'));
  var pairs = links.map(function (a) { return { a: a, sec: document.querySelector(a.getAttribute('href')) }; }).filter(function (p) { return p.sec; });
  if (!pairs.length) return;
  var current = null, ticking = false;
  function update() {
    ticking = false;
    var line = innerHeight * 0.4, hit = null;          // 畫面 40% 高的那條線落在哪一區
    pairs.forEach(function (p) { var r = p.sec.getBoundingClientRect(); if (r.top <= line && r.bottom > line) hit = p; });
    if (hit === current) return;
    if (current) current.a.classList.remove('on');
    current = hit;
    if (current) current.a.classList.add('on');
  }
  addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener('resize', update);
  update();
})();

// 背景的大紅色按鈕：跟著捲動左右慢慢滑；到了「發布台」（有水的那一頁）沉進水裡消失，離開後再浮上來
(function () {
  var el = document.getElementById('bgButton');
  var press = document.getElementById('press');
  if (!el) return;
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var x = null, sunk = false, ticking = false;
  function target() {
    var w = el.offsetWidth, vw = window.innerWidth;
    var swing = still ? 0 : Math.sin(window.scrollY / 700);        // 往下捲：左右來回
    return { x: (vw - w) / 2 + swing * (vw - w) * 0.42, tilt: swing * 8 };
  }
  function frame() {
    ticking = false;
    var t = target();
    if (x === null) x = t.x;
    x += (t.x - x) * 0.12;                                        // 緩動跟上，不會一下跳過去
    el.style.transform = 'translate(' + x.toFixed(1) + 'px, -50%) rotate(' + t.tilt.toFixed(2) + 'deg)';
    if (Math.abs(t.x - x) > 0.5) request();
  }
  function request() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request);
  request();
  // 會讓按鈕消失的頁面：發布台（水）、濾鏡明信片（紅色鏡片會跟背景的紅色按鈕撞在一起）
  var hideIn = [press, document.getElementById('lens')].filter(Boolean);
  if (hideIn.length && 'IntersectionObserver' in window) {
    var inside = {};
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { inside[e.target.id] = e.isIntersecting; });
      var hide = Object.keys(inside).some(function (k) { return inside[k]; });
      if (hide && !sunk) { sunk = true; el.classList.remove('rise'); el.classList.add('sink'); }
      else if (!hide && sunk) { sunk = false; el.classList.remove('sink'); void el.offsetWidth; el.classList.add('rise'); }
    }, { rootMargin: '-35% 0px -35% 0px' });
    hideIn.forEach(function (sec) { io.observe(sec); });
  }
})();
