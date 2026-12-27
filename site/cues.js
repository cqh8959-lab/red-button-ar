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
    // querySelectorAll 可以一次放好幾個選擇器（用逗號隔開），找出全頁所有符合的元素
    document.querySelectorAll(TAP).forEach(function (el) {
      // 最上面的選單列和互動說明面板本身不用提示（在 forEach 裡，return 是「跳過這一個」）
      if (el.closest('.topbar') || el.closest('.cue-legend')) return;
      // el.matches(選擇器)：這個元素符不符合，回傳 true/false
      var on = el.matches(SELECTED);
      // CSS 對照：cue-on 在 site.css 裡是一圈黃色 outline（外框），有 transition；JS 只決定什麼時候加上、拿掉
      el.classList.toggle('cue-on', on);
      // 三個都成立才加上 cue-tap：沒被選取、還沒點過、按鈕沒被關掉
      el.classList.toggle('cue-tap', !on && !el.dataset.cueDone && !el.disabled);
    });
    document.querySelectorAll(DRAG).forEach(function (el) { el.classList.toggle('cue-drag', !el.dataset.cueDone); });
    document.querySelectorAll(FLIP).forEach(function (el) {
      // 扭蛋卡片要等它出現了（有 show）才提示可以翻；其他卡片隨時都可以
      var ready = el.id !== 'gachaCard' || el.classList.contains('show');
      el.classList.toggle('cue-flip', ready && !el.dataset.cueDone);
    });
  }

  // 玩家動過了：那一個就不再提示
  // 點擊／翻面用 click 才算（iPad 手指按著卡片滑頁面不算點過）；拖曳用按下就算
  function used(el) {
    // 同一組（同一排的選項、同一列的卡片）點過一個，整組都不再發紅光
    // children 不是真的陣列，借用陣列的 filter（Array.prototype.filter.call）來篩：只留同一層、可以點或翻的兄弟
    var group = el.parentElement ? Array.prototype.filter.call(el.parentElement.children, function (c) { return c.matches(TAP + ',' + FLIP); }) : [];
    if (group.indexOf(el) < 0) group.push(el);
    // dataset.cueDone = '1' 會在 HTML 上變成 data-cue-done="1"，當作「這個玩過了」的記號
    group.forEach(function (g) { g.dataset.cueDone = '1'; g.classList.remove('cue-tap', 'cue-drag', 'cue-flip'); });
    hideFinger();
    // 等 0.06 秒讓按鈕自己的 click 先做完（例如選起來），再重新標一次
    setTimeout(tag, 60);
  }
  document.addEventListener('click', function (e) {
    // 第三個參數 true＝「捕獲階段」：在元素自己的 click 處理之前先收到，確保每次點擊都會被記下來
    // e.target.closest(...)＝從被點的東西往外找，找到第一個符合選擇器的元素
    var el = e.target.closest(TAP + ',' + FLIP);
    if (el) used(el);
  }, true);
  document.addEventListener('pointerdown', function (e) {
    // pointerdown＝按下去的那一刻（滑鼠、手指、觸控筆都算），拖曳不用等放開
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
    // 上一行 cancelAnimationFrame 停掉「手指跟著東西走」的動畫迴圈（requestAnimationFrame 的反向）
    if (demoEl) { demoEl.classList.remove('cue-demo-move'); demoEl = null; }
    if (!finger) return;
    finger.classList.remove('show');
    clearTimeout(fingerTimer);
  }
  // 把手指放到 el 的正中間（加上捲動距離，換算成整頁的位置）
  function placeFinger(el) {
    var r = el.getBoundingClientRect();
    // getBoundingClientRect 是「螢幕上」的位置；加上 scrollX/scrollY（已經捲了多少）才是「整頁」的位置
    // CSS 對照：等於寫 style="left: 123px"；手指圖示是 position: absolute，所以改 left、top 就能移動
    finger.style.left = (r.left + r.width / 2 + window.scrollX) + 'px';
    finger.style.top = (r.top + r.height / 2 + window.scrollY) + 'px';
  }
  // 每一個示範的地方各自記：發布台的角色、濾鏡明信片的圈……各出現一次就好
  function fingerKey(el, kind) { return 'rb_cue_' + (el.id || kind); }
  // 第一次看到 el 時播一次手指示範；已經在 localStorage 記過的就不再播
  function showFinger(el, kind) {
    // 系統設定「減少動態」或這台裝置已經看過這個示範，就不播
    if (reduce || store(fingerKey(el, kind))) return;
    // 先記下來再播：就算玩家立刻離開，下次也不會再出現
    store(fingerKey(el, kind), '1');
    // 手指圖片只做一次，之後每次示範都用同一張搬位置
    if (!finger) {
      // HTML 對照：用程式做出一個 <img>，之後設定 src、class 再放進網頁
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
    // CSS 對照：cue-demo-move 是 CSS 的 @keyframes 左右示範動畫
    if (el.id === 'heroChar') { demoEl = el; el.classList.add('cue-demo-move'); }
    finger.dataset.kind = follow ? 'follow' : kind;
    // 先拿掉 show、讀一次 offsetWidth 強迫瀏覽器「重算版面」，再加回 show，CSS 動畫才會從頭播一次
    finger.classList.remove('show'); void finger.offsetWidth;
    finger.classList.add('show');
    // track 自己排下一幀再呼叫自己：每一幀都把手指搬到圈圈中間，直到 hideFinger 把它停掉
    if (follow) (function track() { placeFinger(el); followRaf = requestAnimationFrame(track); })();
    clearTimeout(fingerTimer);
    // 示範幾秒後自動收起來；跟著走的示範比較長
    fingerTimer = setTimeout(hideFinger, follow ? 5200 : 4200);
  }

  // 元素有一半以上進入畫面時，0.7 秒後播手指示範（每一種只挑第一個）
  // IntersectionObserver＝「元素進入畫面時通知我」的工具；先確定瀏覽器有這個功能再用
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        // isIntersecting＝有沒有在畫面裡；intersectionRatio＝露出幾成（0～1），不到一半就先不管
        if (!en.isIntersecting || en.intersectionRatio < 0.5) return;
        var el = en.target, kind = el.dataset.cueKind || (el.matches(DRAG) ? 'drag' : el.matches(FLIP) ? 'flip' : 'tap');
        // 看到一次就停止觀察，之後不會再通知
        io.unobserve(el);
        if (el.dataset.cueDone || store(fingerKey(el, kind))) return;
        setTimeout(function () { if (!el.dataset.cueDone) showFinger(el, kind); }, 700);
      });
    }, { threshold: [0.5] });
    // 每一種挑第一個當示範
    // 發布台中間的角色（拖曳）、濾鏡明信片的圈（拖曳）：第一次看到時手指示範一次
    var lensRing = document.getElementById('lensRing');
    if (lensRing) lensRing.dataset.cueKind = 'drag';
    // 這四個是要示範的代表：紅色按鈕、發布台角色、濾鏡圈、第一張翻牌；querySelector 只拿第一個符合的
    ['#redBtn', '#heroChar', '#lensRing', '.flip'].forEach(function (s) { var el = document.querySelector(s); if (el) io.observe(el); });
  }

  // ---------- 左下角「互動說明」：五條規則，每條旁邊有小示範 ----------
  // 在左下角做一個「互動說明」按鈕和說明面板（用 JavaScript 產生 HTML，所以不用改 index.html）
  function legend() {
    var wrap = document.createElement('div');
    wrap.className = 'cue-legend';
    // 用 + 把一段一段 HTML 文字接起來；hidden 屬性讓面板一開始藏著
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
    // 按一下打開、再按一下關起來；aria-expanded 告訴螢幕閱讀器面板現在是開還是關
    btn.addEventListener('click', function () {
      var open = panel.hidden;
      panel.hidden = !open;
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.classList.toggle('on', open);
    });
    document.addEventListener('click', function (e) {
      // 點到面板「外面」就把它關起來；wrap.contains(e.target)＝被點的東西在不在面板裡
      if (!panel.hidden && !wrap.contains(e.target)) { panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); btn.classList.remove('on'); }
    });
  }

  // ---------- 彈一下：一組可以點的東西第一次滑進畫面時，依序輕輕彈一次（之後就安靜） ----------
  // WeakSet：記住「哪些元素已經彈過了」的集合；元素被刪掉時會自動忘記，不佔記憶體
  var bounced = typeof WeakSet !== 'undefined' ? new WeakSet() : null;
  var watched = typeof WeakSet !== 'undefined' ? new WeakSet() : null;
  // 三個條件都成立才建立觀察器，不然就是 null（不做彈一下的效果）
  var bounceIO = (!reduce && 'IntersectionObserver' in window && bounced) ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      var el = en.target, parent = el.parentElement;
      bounceIO.unobserve(el);
      // 以「整組」（同一個父元素）為單位：這組彈過了就不再彈
      if (!parent || bounced.has(parent) || el.dataset.cueDone) return;
      bounced.add(parent);
      var group = Array.prototype.filter.call(parent.children, function (c) { return c.classList.contains('cue-tap'); });
      group.forEach(function (g, i) {
        // --cue-d 是 CSS 變數，site.css 用它當 animation-delay：第 i 個晚 0.09 秒，看起來一個接一個彈
        g.style.setProperty('--cue-d', (0.25 + i * 0.09) + 's');
        g.classList.add('cue-bounce');
        // animationend＝CSS 動畫播完；彈完就把 class 和這個監聽拿掉，下次需要時才能再加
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
  // MutationObserver＝「網頁內容有變化時通知我」：測驗換題、按鈕被選起來，都會觸發
  new MutationObserver(function () {
    // 一次變化可能通知好幾十次，用 pending 合併成「下一幀只重新標一次」，不會卡
    if (pending) return;
    pending = true;
    requestAnimationFrame(function () { pending = false; tag(); watchBounce(); });
  }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'aria-selected', 'aria-checked', 'disabled'] });
})();
