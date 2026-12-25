// 濾鏡明信片：拖著圓形鏡片移動（鏡片會「緩緩跟上」手指），鏡片裡面是戴上濾鏡看到的樣子
//   三張明信片（拍攝現場、簽名會、後台休息室）可以切換；每張都是兩個相反的故事。例如簽名會：紅色鏡片＝被裁過的特寫（她像冷臉不理粉絲）、藍色鏡片＝完整畫面（黑帽男子在對她大吼）
//   「看完整畫面」三顆按鈕：不用拖
//     全部紅色／全部藍色：鏡片從中間慢慢放大到蓋滿整張明信片
//     兩張一起看：明信片分成兩半，左（手機是上）紅、右（手機是下）藍，兩張都是完整畫面
(function () {
  var stage = document.getElementById('lensStage');
  if (!stage) return;
  var red = document.getElementById('lensRed'), blue = document.getElementById('lensBlue'), ring = document.getElementById('lensRing');
  var caption = document.getElementById('lensCaption');
  // 三張明信片（照片 1、2、3）：底圖、紅鏡片、藍鏡片，各自的三種說明
  // 每張明信片三張圖：base＝肉眼看到的底圖、red＝戴紅色鏡片看到的、blue＝戴藍色鏡片看到的
  // 網址後面的 ?v=1 是「版本號」：換圖時把數字加一，瀏覽器就不會拿舊的快取圖
  var CARDS = [
    { base: 'img/postcard_a.jpg?v=1', red: 'img/postcard_a_red.jpg?v=1', blue: 'img/postcard_a_blue.jpg?v=1',
      alt: '濾鏡明信片：拍攝現場，肉眼看是交疊的洋紅色圖案',
      captions: {
        red: '紅色鏡片的頭條：「宋羽晴當眾指著新人飆罵！」——只看得到她伸手指人、新人低頭。',
        blue: '藍色鏡片看見全部：燈架鬆了、歪在新人頭上，她是急著叫他快走開。',
        both: '同一個瞬間，兩個相反的頭條：紅色說她霸凌新人，藍色看見她是在提醒新人小心。' } },
    { base: 'img/postcard.jpg?v=2', red: 'img/postcard_red.jpg?v=2', blue: 'img/postcard_blue.jpg?v=2',
      alt: '濾鏡明信片：簽名會，肉眼看是交疊的洋紅色圖案',
      captions: {
        red: '紅色鏡片的頭條：「宋羽晴冷臉不理粉絲！」——只看得到粉絲在說話，她面無表情。',
        blue: '藍色鏡片看見全部：黑帽男子在對她大吼，綠衣工作人員馬上擋住。她不是冷漠，是嚇呆了。',
        both: '同一個瞬間，兩個相反的頭條：紅色說她冷臉不理粉絲，藍色看見她是被大吼的人。' } },
    { base: 'img/postcard_c.jpg?v=1', red: 'img/postcard_c_red.jpg?v=1', blue: 'img/postcard_c_blue.jpg?v=1',
      alt: '濾鏡明信片：後台休息室，肉眼看是交疊的洋紅色圖案',
      captions: {
        red: '紅色鏡片的頭條：「宋羽晴後台擺臭臉，敷衍比讚！」——只看得到她坐著皺眉。',
        blue: '藍色鏡片看見全部：她腳踝扭傷，綠衣工作人員蹲下來幫她看傷。她比讚，是想說自己沒事。',
        both: '同一個瞬間，兩個相反的頭條：紅色說她擺臭臉，藍色看見她受了傷、還忍痛說沒事。' } }
  ];
  var card = 0, base = stage.querySelector('.lens-base');
  // window.fitOneLine 是 site.js 提供的工具（字太長就縮小到一行放得下）；先檢查它存在再用，site.js 沒載入也不會壞
  if (window.fitOneLine) window.fitOneLine(caption, caption.textContent, 10);
  // 目前這張明信片的某一種說明：key 是 'red'、'blue' 或 'both'
  function captionText(key) { return CARDS[card].captions[key]; }
  // target＝手指希望鏡片在哪（0～1，0.5＝正中間）、cur＝鏡片現在在哪；每一幀 cur 往 target 靠近（緩動）
  var target = { x: 0.5, y: 0.5 }, cur = { x: 0.5, y: 0.5 }, dragging = false, touched = false;
  var lens = 'red', full = null;              // full：null＝拖鏡片、'red'／'blue'＝整張、'both'＝兩張一起
  var rCur = 0, rTarget = 0;

  // 鏡片半徑：舞台短邊的 26%，最小 70 像素；fullRadius＝大到蓋滿整張明信片
  function lensRadius() { return Math.max(70, Math.min(stage.clientWidth, stage.clientHeight) * 0.26); }
  // Math.hypot(寬, 高)＝對角線長度；乘 0.55 的圓就比整張明信片還大，等於全部都看得到
  function fullRadius() { return Math.hypot(stage.clientWidth, stage.clientHeight) * 0.55; }
  // 把位置、半徑寫成 CSS 變數（--x、--y、--r），site.css 用這些變數畫出圓形鏡片的範圍（clip-path）
  function render() {
    var css = { '--x': (cur.x * 100) + '%', '--y': (cur.y * 100) + '%', '--r': rCur + 'px', '--rpx': rCur + 'px' };
    // for (var k in 物件) 一個一個跑過物件的名字；setProperty 把 CSS 變數寫到舞台上
    for (var k in css) stage.style.setProperty(k, css[k]);
  }
  // 把手指的螢幕位置換算成舞台裡的比例（0～1），超出邊界就卡在邊上
  function setFrom(e) {
    var b = stage.getBoundingClientRect();
    // e.clientX＝手指在螢幕上的 x；減掉舞台左邊界、除以舞台寬度，就是「在舞台的幾成位置」
    target.x = Math.min(1, Math.max(0, (e.clientX - b.left) / b.width));
    target.y = Math.min(1, Math.max(0, (e.clientY - b.top) / b.height));
  }
  stage.addEventListener('pointerdown', function (e) {
    if (full) return;                           // 看完整畫面時不用拖
    dragging = true; touched = true; stage.setPointerCapture(e.pointerId); setFrom(e);
  });
  // 只有按著的時候移動才算拖；pointerup（放開）和 pointercancel（被系統打斷，例如來電）都要停止拖
  stage.addEventListener('pointermove', function (e) { if (dragging) setFrom(e); });
  stage.addEventListener('pointerup', function () { dragging = false; });
  stage.addEventListener('pointercancel', function () { dragging = false; });

  var last = performance.now();
  rCur = lensRadius();
  // 每一幀：決定目標（還沒碰過時自己繞小圈示範）、讓位置和大小緩緩跟上、再更新畫面
  (function tick(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    // 看整張的時候：鏡片移到正中間、半徑放到最大，畫面就像鏡片慢慢撐開蓋滿
    if (full === 'red' || full === 'blue') { target.x = 0.5; target.y = 0.5; rTarget = fullRadius(); }
    else {
      rTarget = lensRadius();
      if (!touched) {          // 還沒碰之前：鏡片自己慢慢繞一小圈，提示可以拖
        var t = now / 1000;
        // cos 和 sin 一起用就是繞圓圈；x 繞 0.18、y 繞 0.12，所以是扁扁的橢圓；0.6 決定繞多快
        target.x = 0.5 + Math.cos(t * 0.6) * 0.18;
        target.y = 0.5 + Math.sin(t * 0.6) * 0.12;
      }
    }
    // k 給位置用（比較快跟上）、kr 給大小用（慢一點，撐開時才柔和）
    var k = 1 - Math.exp(-dt * 10), kr = 1 - Math.exp(-dt * 6);   // 位置、大小都慢慢跟上（緩動）
    cur.x += (target.x - cur.x) * k;
    cur.y += (target.y - cur.y) * k;
    rCur += (rTarget - rCur) * kr;
    render();
    requestAnimationFrame(tick);
  })(last);

  // 換說明文字：先淡出、換字、再淡入
  function setCaption(key) {
    caption.style.opacity = '0';
    setTimeout(function () { caption.textContent = captionText(key); if (window.fitOneLine) window.fitOneLine(caption, caption.textContent, 10); caption.style.opacity = '1'; }, 300);
  }
  // 只顯示紅色或藍色其中一片鏡片的圖
  function showLens(which) {
    // 兩片鏡片的圖疊在一起，用透明度決定看到哪一片；CSS 的 transition 讓切換時淡入淡出
    red.style.opacity = which === 'red' ? '1' : '0';
    blue.style.opacity = which === 'blue' ? '1' : '0';
    ring.classList.toggle('blue', which === 'blue');
  }
  // 一排按鈕中，把 data-屬性 等於 value 的那顆標成選取（class 'on'）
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
  // .lp＝「紅色鏡片／藍色鏡片」按鈕；.lf＝「看完整畫面」三顆按鈕；.lc＝換明信片的按鈕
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
  // 換明信片：整張先淡出 → 換三張圖 → 等圖載好再淡入（說明文字也一起換）
  document.querySelectorAll('.lc').forEach(function (btn) {
    btn.addEventListener('click', function () {
      // dataset.card 讀 HTML 上的 data-card="1"（拿到的是文字），前面的 + 把它變成數字
      var next = +btn.dataset.card;
      if (next === card) return;
      card = next;
      mark('.lc', 'card', String(card));
      stage.classList.add('fading');
      setTimeout(function () {
        var c = CARDS[card], imgs = [[base, c.base], [red, c.red], [blue, c.blue]], left = imgs.length;
        base.alt = c.alt;
        imgs.forEach(function (pair) {
          // 三張圖都載好（或載入失敗）才淡入，避免看到一半舊圖一半新圖
          var done = function () { if (--left === 0) requestAnimationFrame(function () { stage.classList.remove('fading'); }); };
          pair[0].addEventListener('load', done, { once: true });
          pair[0].addEventListener('error', done, { once: true });
          // 換圖片網址，瀏覽器就開始下載；圖已經在快取裡時可能「馬上就好」，load 事件不會來，所以下一行用 complete 自己檢查
          pair[0].src = pair[1];
          if (pair[0].complete) { pair[0].removeEventListener('load', done); pair[0].removeEventListener('error', done); done(); }
        });
      }, 260);
      setCaption(full || lens);
    });
  });
  window.addEventListener('resize', render);
})();
