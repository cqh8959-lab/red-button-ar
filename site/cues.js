// 網站的互動規則（每個會動的東西，看動作就知道能做什麼）
//   彈一下＋小箭頭 ＝ 可以點擊（滑到這一區時依序彈一次；大卡片右下角有小箭頭）
//   左右移動動畫 ＝ 可以拖曳
//   卡片微微旋轉 ＝ 可以翻面
//   邊框亮起     ＝ 目前選取
//   手指動畫     ＝ 第一次操作的引導（每一種只出現一次，記在這台裝置上）
(function () {
  // 這四個字串是 CSS 選擇器：分別列出「可以點」「可以拖」「可以翻面」「已經選取」的元素
  // 想讓新的東西也有提示，就把它的 class 加進對應的那一行
  var TAP = '.choice, .red-btn, .person, .lc, .lp, .lf, #gachaSpin, .opt, .survey-card, .tool, .cmt-chips button, .cmt-score button, .member-actions a, .member-actions button, .who-btn, .pill, .note';
  var DRAG = '#heroChar';   // 濾鏡圈不晃：圈一動，裡面的畫面會對不齊
  var FLIP = '.flip, #gachaCard';
  var SELECTED = '.on, [aria-selected="true"], [aria-checked="true"]';

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // 小工具：用 localStorage（瀏覽器裡的小筆記本，關掉網頁還會記得）存或讀一個值
  // store(k) 讀、store(k, v) 寫；包在 try 裡，因為無痕模式可能不能存
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }

  // 標上提示：已經點過／拖過／翻過的就不再提示；被選取的換成亮邊框
  // 幫每個可以互動的元素加上對應的 class（cue-tap／cue-drag／cue-flip／cue-on），動畫樣子寫在 site.css
  function tag() {
    document.querySelectorAll(TAP).forEach(function (el) {
      if (el.closest('.topbar') || el.closest('.cue-legend')) return;
      var on = el.matches(SELECTED);
      el.classList.toggle('cue-on', on);
      el.classList.toggle('cue-tap', !on && !el.dataset.cueDone && !el.disabled);
    });
    document.querySelectorAll(DRAG).forEach(function (el) { el.classList.toggle('cue-drag', !el.dataset.cueDone); });
    document.querySelectorAll(FLIP).forEach(function (el) {
      var ready = el.id !== 'gachaCard' || el.classList.contains('show');
      el.classList.toggle('cue-flip', ready && !el.dataset.cueDone);
    });
  }

  // 玩家動過了：那一個就不再提示
  // 點擊／翻面用 click 才算（iPad 手指按著卡片滑頁面不算點過）；拖曳用按下就算
  function used(el) {
    // 同一組（同一排的選項、同一列的卡片）點過一個，整組都不再發紅光
    var group = el.parentElement ? Array.prototype.filter.call(el.parentElement.children, function (c) { return c.matches(TAP + ',' + FLIP); }) : [];
    if (group.indexOf(el) < 0) group.push(el);
    group.forEach(function (g) { g.dataset.cueDone = '1'; g.classList.remove('cue-tap', 'cue-drag', 'cue-flip'); });
    hideFinger();
    setTimeout(tag, 60);
  }
  document.addEventListener('click', function (e) {
    // 第三個參數 true＝「捕獲階段」：在元素自己的 click 處理之前先收到，確保每次點擊都會被記下來
    // e.target.closest(...)＝從被點的東西往外找，找到第一個符合選擇器的元素
    var el = e.target.closest(TAP + ',' + FLIP);
    if (el) used(el);
  }, true);
  document.addEventListener('pointerdown', function (e) {
    var el = e.target.closest(DRAG);
    if (el) used(el);
    else if (e.target.closest('#lensStage')) hideFinger();
  }, true);

  // ---------- 手指動畫：第一次看到某一種可以操作的東西時，示範一次 ----------
  var finger = null, fingerTimer = null;
  var followRaf = 0, demoEl = null;
  // 把示範的手指藏起來，停止跟隨
  function hideFinger() {
    cancelAnimationFrame(followRaf);
    if (demoEl) { demoEl.classList.remove('cue-demo-move'); demoEl = null; }
    if (!finger) return;
    finger.classList.remove('show');
    clearTimeout(fingerTimer);
  }
  // 把手指放到 el 的正中間（加上捲動距離，換算成整頁的位置）
  function placeFinger(el) {
    var r = el.getBoundingClientRect();
    finger.style.left = (r.left + r.width / 2 + window.scrollX) + 'px';
    finger.style.top = (r.top + r.height / 2 + window.scrollY) + 'px';
  }
  // 每一個示範的地方各自記：發布台的角色、濾鏡明信片的圈……各出現一次就好
  function fingerKey(el, kind) { return 'rb_cue_' + (el.id || kind); }
  // 第一次看到 el 時播一次手指示範；已經在 localStorage 記過的就不再播
  function showFinger(el, kind) {
    if (reduce || store(fingerKey(el, kind))) return;
    store(fingerKey(el, kind), '1');
    if (!finger) {
      finger = document.createElement('img');
      finger.src = 'img/hand.png';
      finger.alt = '';
      finger.className = 'cue-finger';
      finger.setAttribute('aria-hidden', 'true');
      document.body.appendChild(finger);
    }
    cancelAnimationFrame(followRaf);
    placeFinger(el);
    // 濾鏡明信片的圈自己會慢慢繞：手指每一格都跟著圈的中心走，看起來就像手指在拖著圈
    //   發布台中間的角色：示範時角色自己左右滑一點，手指一樣跟著角色走
    var follow = el.id === 'lensRing' || el.id === 'heroChar';
    if (el.id === 'heroChar') { demoEl = el; el.classList.add('cue-demo-move'); }
    finger.dataset.kind = follow ? 'follow' : kind;
    finger.classList.remove('show'); void finger.offsetWidth;
    finger.classList.add('show');
    if (follow) (function track() { placeFinger(el); followRaf = requestAnimationFrame(track); })();
    clearTimeout(fingerTimer);
    fingerTimer = setTimeout(hideFinger, follow ? 5200 : 4200);
  }

  // 元素有一半以上進入畫面時，0.7 秒後播手指示範（每一種只挑第一個）
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting || en.intersectionRatio < 0.5) return;
        var el = en.target, kind = el.dataset.cueKind || (el.matches(DRAG) ? 'drag' : el.matches(FLIP) ? 'flip' : 'tap');
        io.unobserve(el);
        if (el.dataset.cueDone || store(fingerKey(el, kind))) return;
        setTimeout(function () { if (!el.dataset.cueDone) showFinger(el, kind); }, 700);
      });
    }, { threshold: [0.5] });
    // 每一種挑第一個當示範
    // 發布台中間的角色（拖曳）、濾鏡明信片的圈（拖曳）：第一次看到時手指示範一次
    var lensRing = document.getElementById('lensRing');
    if (lensRing) lensRing.dataset.cueKind = 'drag';
    ['#redBtn', '#heroChar', '#lensRing', '.flip'].forEach(function (s) { var el = document.querySelector(s); if (el) io.observe(el); });
  }

  // ---------- 左下角「互動說明」：五條規則，每條旁邊有小示範 ----------
  // 在左下角做一個「互動說明」按鈕和說明面板（用 JavaScript 產生 HTML，所以不用改 index.html）
  function legend() {
    var wrap = document.createElement('div');
    wrap.className = 'cue-legend';
    wrap.innerHTML =
      '<button class="cue-legend-btn" type="button" aria-expanded="false" aria-controls="cueLegendPanel">互動說明</button>' +
      '<div class="cue-legend-panel" id="cueLegendPanel" hidden>' +
      '<p class="cue-legend-title">看動作，就知道能做什麼</p>' +
      '<ul>' +
      '<li><span class="cue-demo cue-demo-tap"></span><b>彈一下、小箭頭</b><span>可以點擊</span></li>' +
      '<li><span class="cue-demo cue-demo-drag"></span><b>左右移動</b><span>可以拖曳</span></li>' +
      '<li><span class="cue-demo cue-demo-flip"></span><b>微微旋轉</b><span>可以翻面</span></li>' +
      '<li><span class="cue-demo cue-demo-on"></span><b>邊框亮起</b><span>目前選取</span></li>' +
      '<li><img class="cue-demo cue-demo-finger" src="img/hand.png" alt=""><b>手指動畫</b><span>第一次操作的引導</span></li>' +
      '</ul></div>';
    document.body.appendChild(wrap);
    var btn = wrap.querySelector('.cue-legend-btn'), panel = wrap.querySelector('.cue-legend-panel');
    btn.addEventListener('click', function () {
      var open = panel.hidden;
      panel.hidden = !open;
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.classList.toggle('on', open);
    });
    document.addEventListener('click', function (e) {
      if (!panel.hidden && !wrap.contains(e.target)) { panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); btn.classList.remove('on'); }
    });
  }

  // ---------- 彈一下：一組可以點的東西第一次滑進畫面時，依序輕輕彈一次（之後就安靜） ----------
  // WeakSet：記住「哪些元素已經彈過了」的集合；元素被刪掉時會自動忘記，不佔記憶體
  var bounced = typeof WeakSet !== 'undefined' ? new WeakSet() : null;
  var watched = typeof WeakSet !== 'undefined' ? new WeakSet() : null;
  var bounceIO = (!reduce && 'IntersectionObserver' in window && bounced) ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      var el = en.target, parent = el.parentElement;
      bounceIO.unobserve(el);
      if (!parent || bounced.has(parent) || el.dataset.cueDone) return;
      bounced.add(parent);
      var group = Array.prototype.filter.call(parent.children, function (c) { return c.classList.contains('cue-tap'); });
      group.forEach(function (g, i) {
        g.style.setProperty('--cue-d', (0.25 + i * 0.09) + 's');
        g.classList.add('cue-bounce');
        g.addEventListener('animationend', function done(ev) {
          if (ev.animationName !== 'cueBounce') return;
          g.classList.remove('cue-bounce');
          g.removeEventListener('animationend', done);
        });
      });
    });
  }, { threshold: [0.5] }) : null;
  // 開始觀察所有 cue-tap 元素：一組第一次進入畫面時，一個接一個輕輕彈一下（間隔 0.09 秒）
  function watchBounce() {
    if (!bounceIO) return;
    document.querySelectorAll('.cue-tap').forEach(function (el) {
      if (watched.has(el)) return;
      watched.add(el);
      bounceIO.observe(el);
    });
  }

  legend();
  tag();
  watchBounce();
  // 選取狀態、動態長出來的按鈕（測驗選項、團隊卡）：有變化就重新標
  var pending = false;
  new MutationObserver(function () {
    if (pending) return;
    pending = true;
    requestAnimationFrame(function () { pending = false; tag(); watchBounce(); });
  }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'aria-selected', 'aria-checked', 'disabled'] });
})();
