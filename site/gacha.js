// 標題扭蛋機：轉把手 → 機器裡的膠囊彈一彈 → 一顆掉到出口 → 飛到右邊變大 → 裂開，長出標題卡
//   點卡片翻面＝真相（全部是遊戲裡的文字）；六顆轉完之前不會重複
//   所有動作都有緩動；膠囊只上下彈，不左右搖
(function () {
  // 六顆膠囊的內容：顏色、章節、點閱漲幅、聳動標題（正面），以及翻到背面的「真相」
  // ITEMS 是一個陣列，裡面每一顆都是物件 { 欄位: 值 }；之後用 ITEMS[0].headline 這樣拿第一顆的標題
  var ITEMS = [
    { color: '#f2b33d', tag: '第一章', views: '+900%', headline: '《宋羽晴當眾霸凌新人》', truthLabel: '照片外', truth: '燈架歪在新人頭上，她急著叫他快走開。' },
    { color: '#f2b33d', tag: '第一章', views: '+1100%', headline: '《宋羽晴簽名會冷臉對粉絲》', truthLabel: '照片外', truth: '黑帽男子對她大吼，工作人員擋了下來，她是嚇呆了。' },
    { color: '#f2b33d', tag: '第一章', views: '+1350%', headline: '《宋羽晴讓助理跪地服侍》', truthLabel: '照片外', truth: '她腳踝扭傷，是工作人員蹲下來幫她看傷。' },
    { color: '#ef7fa8', tag: '第二章', views: '+650%', headline: '《「憑什麼迎合你們？」宋羽晴嗆網友》', truthLabel: '完整的話', truth: '「為什麼女人一定要迎合你們的眼光？」\n她在說穿著的自由。' },
    { color: '#ef7fa8', tag: '第二章', views: '+1400%', headline: '《「被你們逼死了！」宋羽晴情緒勒索》', truthLabel: '被剪掉的前半句', truth: '「連自己的身體都不能掌控，不是很可悲嗎？」' },
    { color: '#e5283c', tag: '第三章', views: '3600 萬', headline: '《退圈後精神失控？宋羽晴天天靠藥物》', truthLabel: '被剪掉的前一句', truth: '「你打了我、拿影片威脅我……」\n她在向勒索她的人求救。' },
  ];

  // HTML 對照：抓到 index.html 裡 id="gachaStage" 的扭蛋區
  var stage = document.getElementById('gachaStage');
  if (!stage) return;
  var spinBtn = document.getElementById('gachaSpin');
  var knobBtn = document.getElementById('gachaKnobBtn');
  var knob = document.getElementById('gachaKnob');
  var balls = document.getElementById('gachaBalls');
  var drop = document.getElementById('gachaDrop');
  var capsule = document.getElementById('gachaCapsule');
  var card = document.getElementById('gachaCard');
  var empty = document.getElementById('gachaEmpty');
  var count = document.getElementById('gachaCount');
  // 自己做一個短名字的小工具：寫 $('gTag') 就等於 document.getElementById('gTag')
  var $ = function (id) { return document.getElementById(id); };
  // SVG 元素要用這個「命名空間」才建得出來（document.createElementNS）
  var NS = 'http://www.w3.org/2000/svg';
  // 三種緩動曲線（跟 CSS 的 transition-timing-function 一樣寫法）：EASE 慢慢停、EASE_IN 慢慢開始、BACK 衝過頭再彈回
  var EASE = 'cubic-bezier(.22,.8,.25,1)', EASE_IN = 'cubic-bezier(.55,0,.9,.4)', BACK = 'cubic-bezier(.34,1.56,.64,1)';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 機器裡的膠囊（SVG 畫，上半有顏色、下半米色）
  // 用 SVG 畫一顆膠囊：上半圓（有顏色）＋下半圓（米色）＋一個小亮點，放在 (x, y)
  function capsuleSvg(parent, x, y, r, color) {
    // <g> 是 SVG 的「群組」，可以把幾個形狀包在一起一起移動；translate(x y) 把整組搬到 (x, y)
    var g = document.createElementNS(NS, 'g');
    g.setAttribute('transform', 'translate(' + x + ' ' + y + ')');
    var inner = document.createElementNS(NS, 'g');
    var top = document.createElementNS(NS, 'path');
    // d 是畫線的指令：M 移到起點、A 畫一段圓弧、Z 回到起點封起來，合起來就是半個圓
    top.setAttribute('d', 'M' + (-r) + ' 0 A' + r + ' ' + r + ' 0 0 1 ' + r + ' 0 Z'); top.setAttribute('fill', color);
    var bot = document.createElementNS(NS, 'path');
    bot.setAttribute('d', 'M' + (-r) + ' 0 A' + r + ' ' + r + ' 0 0 0 ' + r + ' 0 Z'); bot.setAttribute('fill', '#f3ead3');
    var shine = document.createElementNS(NS, 'circle');
    shine.setAttribute('cx', -r * 0.35); shine.setAttribute('cy', -r * 0.45); shine.setAttribute('r', r * 0.18); shine.setAttribute('fill', 'rgba(255,255,255,.6)');
    // 回傳 inner（裡面那一層），之後動畫只動 inner，外面的 g 負責位置，兩個不會互相打架
    inner.append(top, bot, shine); g.appendChild(inner); parent.appendChild(g);
    return inner;
  }
  var colors = ['#f2b33d', '#ef7fa8', '#e5283c', '#7fe9ff', '#5cbd85'];
  // 機器裡每一顆膠囊的位置（x, y），顏色依序輪流
  var spots = [[95, 170], [130, 178], [168, 176], [205, 168], [112, 140], [150, 146], [190, 138], [80, 132], [222, 130], [132, 108], [172, 104], [100, 98], [205, 96], [150, 72]];
  // spots.map 把每個位置都畫成一顆膠囊；i % colors.length 讓顏色 0,1,2,3,4,0,1… 輪流用
  var inside = spots.map(function (p, i) { return capsuleSvg(balls, p[0], p[1], 17, colors[i % colors.length]); });
  var dropCap = capsuleSvg(drop, 150, 328, 20, '#f2b33d');

  // 抽籤袋：六顆轉完才重來，不會一直抽到同一顆
  // bag＝還沒抽的號碼、got＝抽過哪幾顆（用來算收集進度）、busy＝動畫跑到一半不能再按、current＝現在這張卡
  var bag = [], got = {}, busy = false, current = null;
  // 抽一顆：袋子空了就把六顆放回去再洗牌（Fisher–Yates 洗牌法），然後拿最後一顆
  function draw() {
    if (!bag.length) { bag = ITEMS.map(function (_, i) { return i; }); for (var i = bag.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = bag[i]; bag[i] = bag[j]; bag[j] = t; } }
    // pop() 拿走陣列最後一個並回傳它，袋子就少一顆
    return bag.pop();
  }
  // 用瀏覽器內建的 Web Animations（el.animate）播動畫，回傳「播完」的 Promise，可以 await 等它
  function anim(el, frames, opts) {
    // 玩家在系統設定裡選了「減少動態」，就把動畫時間改成 1 毫秒，等於直接跳到結果
    // Object.assign({}, A, B)＝做一個新物件，先抄 A 再用 B 蓋過去，原本的 opts 不會被改到
    if (reduce) opts = Object.assign({}, opts, { duration: 1 });
    // fill: 'forwards'＝動畫播完停在最後一格，不會彈回原狀
    var a = el.animate(frames, Object.assign({ fill: 'forwards' }, opts));
    // .catch(...) 吞掉「動畫被中途取消」的錯誤，await 才不會整個卡住
    return a.finished.catch(function () {});
  }
  // 等 ms 毫秒（配合 await 使用，例如 await wait(500)）
  function wait(ms) { return new Promise(function (r) { setTimeout(r, reduce ? 0 : ms); }); }

  // 動畫跑的時候把按鈕關掉，結束再打開
  function setBusy(b) { busy = b; spinBtn.disabled = b; }

  // async 函式：裡面可以用 await「等上一步動畫做完再做下一步」，寫起來就像照順序的劇本
  async function spin() {
    // 上一次還沒轉完就不理，避免兩段動畫疊在一起
    if (busy) return;
    setBusy(true);
    // 1. 上一張卡片收起來（往下縮小淡出）
    if (current !== null) {
      card.classList.remove('show');
      await anim(card, [{ opacity: 1, transform: card.classList.contains('flipped') ? 'rotateY(180deg)' : 'none' }, { opacity: 0, transform: 'translateY(24px) scale(.9)' }], { duration: 280, easing: EASE_IN });
      card.classList.remove('flipped');
      // 把卡片身上還留著的動畫全部取消，下次重新開始才乾淨
      card.getAnimations().forEach(function (a) { a.cancel(); });
      // CSS 對照：直接寫行內樣式 style="opacity: 0"，先把卡片藏起來
      card.style.opacity = '0';
    }
    // draw() 回傳一個號碼（0～5），用它從 ITEMS 拿出那一顆的內容
    var item = ITEMS[draw()];
    current = item;

    // 2. 轉把手（先往回一點蓄力，再轉一圈），機器裡的膠囊上下彈
    // offset: 0.2 表示「整段動畫 20% 的時候」到這一格：先往回轉一點蓄力，再轉一整圈
    knob.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(-25deg)', offset: 0.2 }, { transform: 'rotate(360deg)' }], { duration: reduce ? 1 : 900, easing: 'cubic-bezier(.45,0,.2,1)' });
    // 每顆膠囊彈的高度（i % 4）和開始時間（i % 5）都不太一樣，看起來才不會整齊得像機器人
    inside.forEach(function (c, i) {
      c.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-' + (8 + (i % 4) * 4) + 'px)', offset: 0.35 }, { transform: 'translateY(0)', offset: 0.6 }, { transform: 'translateY(-4px)', offset: 0.8 }, { transform: 'translateY(0)' }],
        { duration: reduce ? 1 : 820, delay: reduce ? 0 : 80 + (i % 5) * 40, easing: EASE });
    });
    // 等把手轉完、膠囊彈完（820 毫秒），才往下一步
    await wait(820);

    // 3. 一顆膠囊從上面掉進出口，彈一下
    // HTML 對照：SVG 也是 HTML 標籤；改 <path fill="…"> 這個屬性，扭蛋殼就換顏色
    dropCap.querySelector('path').setAttribute('fill', item.color);
    drop.setAttribute('opacity', '1');
    await anim(dropCap, [{ transform: 'translateY(-46px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1, offset: 0.7 }, { transform: 'translateY(-6px)', offset: 0.85 }, { transform: 'translateY(0)', opacity: 1 }], { duration: 520, easing: EASE_IN });

    // 4. 形變：出口的膠囊飛到右邊、慢慢變大（同一顆，不換頁）
    // getBoundingClientRect() 回傳元素現在在螢幕上的位置和大小（top、bottom、left、width…）
    var sr = stage.getBoundingClientRect();
    if (sr.top < 60 || sr.bottom > innerHeight) {          // 手機：卡片在下面看不到 → 先慢慢捲過去
      stage.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      await wait(550);
    }
    capsule.style.setProperty('--cap', item.color);
    // 形變的關鍵：量出起點（出口那顆）和終點（右邊大的那顆）的位置
    // dx、dy＝兩個中心點差多少；s0＝起點比終點小幾倍
    var from = dropCap.getBoundingClientRect(), to = capsule.getBoundingClientRect();
    var dx = (from.left + from.width / 2) - (to.left + to.width / 2), dy = (from.top + from.height / 2) - (to.top + to.height / 2);
    var s0 = from.width / to.width;
    drop.setAttribute('opacity', '0');
    dropCap.getAnimations().forEach(function (a) { a.cancel(); });
    anim(empty, [{ opacity: getComputedStyle(empty).opacity }, { opacity: 0 }], { duration: 300, easing: EASE });
    // 先把大膠囊「搬到出口、縮小」，再動畫回到原位原大小：看起來就像同一顆從出口飛過去長大
    await anim(capsule, [{ opacity: 1, transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + s0 + ')' }, { opacity: 1, transform: 'none' }], { duration: 650, easing: 'cubic-bezier(.65,0,.25,1)' });

    // 5. 蓄力：上下壓扁、鼓起來兩次
    await anim(capsule, [{ transform: 'none' }, { transform: 'scale(1.1,.86)', offset: 0.25 }, { transform: 'scale(.94,1.08)', offset: 0.5 }, { transform: 'scale(1.12,.84)', offset: 0.75 }, { transform: 'none', opacity: 1 }], { duration: 560, easing: 'ease-in-out' });

    // 6. 裂開：上半往上飛、下半往下掉，卡片從中間長出來
    // 裂開之前先把卡片的文字換成這一顆的內容（用 textContent，標題裡有符號也不會變成 HTML）
    // HTML 對照：把標籤中間的文字換成這張卡的標籤文字
    $('gTag').textContent = item.tag;
    $('gHeadline').textContent = item.headline;
    $('gViews').textContent = item.views;
    $('gTruthLabel').textContent = item.truthLabel;
    $('gTruth').textContent = item.truth;
    var top = capsule.querySelector('.g-top'), bot = capsule.querySelector('.g-bottom');
    anim(top, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-70px) rotate(-18deg)', opacity: 0 }], { duration: 420, easing: EASE });
    anim(bot, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(60px) rotate(10deg)', opacity: 0 }], { duration: 420, easing: EASE });
    card.style.opacity = '';
    await anim(card, [{ opacity: 0, transform: 'scale(.25)' }, { opacity: 1, transform: 'none' }], { duration: 560, delay: reduce ? 0 : 90, easing: BACK });
    card.getAnimations().forEach(function (a) { a.cancel(); });
    card.style.opacity = '1';
    [capsule, top, bot].forEach(function (el) { el.getAnimations().forEach(function (a) { a.cancel(); }); });
    capsule.style.opacity = '0';
    // CSS 對照：加上 .show，site.css 裡的 transition 會讓卡片慢慢出現
    card.classList.add('show');

    // indexOf 找出這一顆是第幾個，記在 got 裡；Object.keys(got).length 就是收集了幾種
    got[ITEMS.indexOf(item)] = true;
    var n = Object.keys(got).length;
    // 三元運算子：條件 ? 成立時 : 不成立時
    count.textContent = n >= ITEMS.length ? '全部收集完了！' : n + ' ／ ' + ITEMS.length;
    spinBtn.textContent = '再轉一次';
    setBusy(false);
  }

  // 點卡片（或用鍵盤按 Enter／空白鍵）翻面看真相
  // CSS 對照：.flipped 在 CSS 裡是 transform: rotateY(180deg)，翻面的動畫完全交給 CSS
  function flip() { if (!busy && card.classList.contains('show')) card.classList.toggle('flipped'); }
  card.addEventListener('click', flip);
  // 鍵盤也能翻卡：e.key 是按了哪個鍵；e.preventDefault() 擋住空白鍵原本的「往下捲動」
  card.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
  spinBtn.addEventListener('click', spin);
  knobBtn.addEventListener('click', spin);
})();
