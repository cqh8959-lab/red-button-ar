// 標題扭蛋機：轉把手 → 機器裡的膠囊彈一彈 → 一顆掉到出口 → 飛到右邊變大 → 裂開，長出標題卡
//   點卡片翻面＝真相（全部是遊戲裡的文字）；六顆轉完之前不會重複
//   所有動作都有緩動；膠囊只上下彈，不左右搖
(function () {
  var ITEMS = [
    { ch: 1, color: '#f2b33d', tag: '第一章・你下的標題', views: '+900%',
      headline: '《【假面巨嬰】螢幕親切私下目中無人！宋羽晴當眾霸凌新人 惡劣行徑引全網出征！》',
      truthLabel: '照片外，她在動態上寫',
      truth: '「今天拍攝現場燈光設備差點砸到新人，還好及時拉開他……事後提醒他要小心，結果大家都在看我，我是不是語氣太兇了？」' },
    { ch: 1, color: '#f2b33d', tag: '第一章・你下的標題', views: '+500%',
      headline: '《【抓包】紅了就嫌棄粉絲？宋羽晴簽名會冷眼「甩開粉絲手」 網怒轟：大牌氣焰太囂張！》',
      truthLabel: '照片外，她在動態上寫',
      truth: '「今天的簽名會突然有人用力抓我的手臂，真的嚇死我了……還好保鑣有擋住，我希望大家支持我也要保持安全距離……」' },
    { ch: 1, color: '#f2b33d', tag: '第一章・你下的標題', views: '+600%',
      headline: '《【震撼】前輩站著妳坐著？宋羽晴後台擺足大牌架子 傲慢無禮全被拍！》',
      truthLabel: '照片外，她在動態上寫',
      truth: '「腳踝扭傷好痛，謝謝前輩特別跑來休息室看我，還一直要我坐著冰敷不要站起來，前輩真的好溫暖……」' },
    { ch: 2, color: '#ef7fa8', tag: '第二章・你剪的音檔', views: '+650%',
      headline: '《【挑釁傳統】「憑什麼迎合你們？」宋羽晴親口嗆網友 網怒轟：故意博眼球！》',
      truthLabel: '她完整說的是',
      truth: '「我穿不穿內衣是我的自由，為什麼女人一定要迎合你們的眼光？」\n她在談的是自己的身體自主，不是在嗆網友。' },
    { ch: 2, color: '#ef7fa8', tag: '第二章・你剪的音檔', views: '+1400%',
      headline: '《【情緒勒索】「被你們逼死了！」宋羽晴拿性別議題當護身符 網怒轟：巨嬰裝受害者！》',
      truthLabel: '她完整說的是',
      truth: '「如果連自己的身體都不能掌控，那不是很可悲嗎？我真的快被你們逼死了！」\n被剪掉的前半句，才是她真正想說的。' },
    { ch: 3, color: '#e5283c', tag: '第三章・你播的直播標題', views: '3600 萬',
      headline: '【突發爆料】退圈後精神徹底失控？宋羽晴私訊曝光：天天靠藥物維生',
      truthLabel: '被剪掉的前後文',
      truth: '「我現在每天都在吃身心科的藥」的前一句，她寫的是：「你打了我、拿影片威脅我，現在還要逼死我嗎？」\n這是她在向勒索她的前男友求救。' },
  ];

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
  var $ = function (id) { return document.getElementById(id); };
  var NS = 'http://www.w3.org/2000/svg';
  var EASE = 'cubic-bezier(.22,.8,.25,1)', EASE_IN = 'cubic-bezier(.55,0,.9,.4)', BACK = 'cubic-bezier(.34,1.56,.64,1)';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 機器裡的膠囊（SVG 畫，上半有顏色、下半米色）
  function capsuleSvg(parent, x, y, r, color) {
    var g = document.createElementNS(NS, 'g');
    g.setAttribute('transform', 'translate(' + x + ' ' + y + ')');
    var inner = document.createElementNS(NS, 'g');
    var top = document.createElementNS(NS, 'path');
    top.setAttribute('d', 'M' + (-r) + ' 0 A' + r + ' ' + r + ' 0 0 1 ' + r + ' 0 Z'); top.setAttribute('fill', color);
    var bot = document.createElementNS(NS, 'path');
    bot.setAttribute('d', 'M' + (-r) + ' 0 A' + r + ' ' + r + ' 0 0 0 ' + r + ' 0 Z'); bot.setAttribute('fill', '#f3ead3');
    var shine = document.createElementNS(NS, 'circle');
    shine.setAttribute('cx', -r * 0.35); shine.setAttribute('cy', -r * 0.45); shine.setAttribute('r', r * 0.18); shine.setAttribute('fill', 'rgba(255,255,255,.6)');
    inner.append(top, bot, shine); g.appendChild(inner); parent.appendChild(g);
    return inner;
  }
  var colors = ['#f2b33d', '#ef7fa8', '#e5283c', '#7fe9ff', '#5cbd85'];
  var spots = [[95, 170], [130, 178], [168, 176], [205, 168], [112, 140], [150, 146], [190, 138], [80, 132], [222, 130], [132, 108], [172, 104], [100, 98], [205, 96], [150, 72]];
  var inside = spots.map(function (p, i) { return capsuleSvg(balls, p[0], p[1], 17, colors[i % colors.length]); });
  var dropCap = capsuleSvg(drop, 150, 328, 20, '#f2b33d');

  // 抽籤袋：六顆轉完才重來，不會一直抽到同一顆
  var bag = [], got = {}, busy = false, current = null;
  function draw() {
    if (!bag.length) { bag = ITEMS.map(function (_, i) { return i; }); for (var i = bag.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = bag[i]; bag[i] = bag[j]; bag[j] = t; } }
    return bag.pop();
  }
  function anim(el, frames, opts) {
    if (reduce) opts = Object.assign({}, opts, { duration: 1 });
    var a = el.animate(frames, Object.assign({ fill: 'forwards' }, opts));
    return a.finished.catch(function () {});
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, reduce ? 0 : ms); }); }

  function setBusy(b) { busy = b; spinBtn.disabled = b; }

  async function spin() {
    if (busy) return;
    setBusy(true);
    // 1. 上一張卡片收起來（往下縮小淡出）
    if (current !== null) {
      card.classList.remove('show');
      await anim(card, [{ opacity: 1, transform: card.classList.contains('flipped') ? 'rotateY(180deg)' : 'none' }, { opacity: 0, transform: 'translateY(24px) scale(.9)' }], { duration: 280, easing: EASE_IN });
      card.classList.remove('flipped');
      card.getAnimations().forEach(function (a) { a.cancel(); });
      card.style.opacity = '0';
    }
    var item = ITEMS[draw()];
    current = item;

    // 2. 轉把手（先往回一點蓄力，再轉一圈），機器裡的膠囊上下彈
    knob.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(-25deg)', offset: 0.2 }, { transform: 'rotate(360deg)' }], { duration: reduce ? 1 : 900, easing: 'cubic-bezier(.45,0,.2,1)' });
    inside.forEach(function (c, i) {
      c.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-' + (8 + (i % 4) * 4) + 'px)', offset: 0.35 }, { transform: 'translateY(0)', offset: 0.6 }, { transform: 'translateY(-4px)', offset: 0.8 }, { transform: 'translateY(0)' }],
        { duration: reduce ? 1 : 820, delay: reduce ? 0 : 80 + (i % 5) * 40, easing: EASE });
    });
    await wait(820);

    // 3. 一顆膠囊從上面掉進出口，彈一下
    dropCap.querySelector('path').setAttribute('fill', item.color);
    drop.setAttribute('opacity', '1');
    await anim(dropCap, [{ transform: 'translateY(-46px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1, offset: 0.7 }, { transform: 'translateY(-6px)', offset: 0.85 }, { transform: 'translateY(0)', opacity: 1 }], { duration: 520, easing: EASE_IN });

    // 4. 形變：出口的膠囊飛到右邊、慢慢變大（同一顆，不換頁）
    var sr = stage.getBoundingClientRect();
    if (sr.top < 60 || sr.bottom > innerHeight) {          // 手機：卡片在下面看不到 → 先慢慢捲過去
      stage.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      await wait(550);
    }
    capsule.style.setProperty('--cap', item.color);
    var from = dropCap.getBoundingClientRect(), to = capsule.getBoundingClientRect();
    var dx = (from.left + from.width / 2) - (to.left + to.width / 2), dy = (from.top + from.height / 2) - (to.top + to.height / 2);
    var s0 = from.width / to.width;
    drop.setAttribute('opacity', '0');
    dropCap.getAnimations().forEach(function (a) { a.cancel(); });
    anim(empty, [{ opacity: getComputedStyle(empty).opacity }, { opacity: 0 }], { duration: 300, easing: EASE });
    await anim(capsule, [{ opacity: 1, transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + s0 + ')' }, { opacity: 1, transform: 'none' }], { duration: 650, easing: 'cubic-bezier(.65,0,.25,1)' });

    // 5. 蓄力：上下壓扁、鼓起來兩次
    await anim(capsule, [{ transform: 'none' }, { transform: 'scale(1.1,.86)', offset: 0.25 }, { transform: 'scale(.94,1.08)', offset: 0.5 }, { transform: 'scale(1.12,.84)', offset: 0.75 }, { transform: 'none', opacity: 1 }], { duration: 560, easing: 'ease-in-out' });

    // 6. 裂開：上半往上飛、下半往下掉，卡片從中間長出來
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
    card.classList.add('show');

    got[ITEMS.indexOf(item)] = true;
    var n = Object.keys(got).length;
    count.textContent = n >= ITEMS.length ? '六顆都收集到了！再轉會重新抽' : '已收集 ' + n + ' ／ ' + ITEMS.length;
    spinBtn.textContent = '再轉一次';
    setBusy(false);
  }

  function flip() { if (!busy && card.classList.contains('show')) card.classList.toggle('flipped'); }
  card.addEventListener('click', flip);
  card.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
  spinBtn.addEventListener('click', spin);
  knobBtn.addEventListener('click', spin);
})();
