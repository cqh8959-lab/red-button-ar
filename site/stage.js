// 開場：深夜的發布台
//   按紅色按鈕＝發一則更狠的標題：點閱數字跳上去、留言噴出來、「流量」漲高一點，慢慢淹過角色
//   漲到最高會停下來：「螢幕的另一邊，是一個真實的人。」→ 可以讓流量退潮
//   角色可以按住拿起來、搖一搖（液體會晃、冒泡泡），放開會彈回原位
//   左邊的便利貼換角色：舊的沉下去、新的浮上來
(function () {
  // 【資料區】先把要用到的網頁元素、角色、標題、留言都準備好；下面的程式只負責「動起來」
  // HTML 對照：找到 index.html 裡 <section id="press"> 那個標籤，跟 CSS 寫 #press { } 指到的是同一個
  var stage = document.getElementById('press');
  // 這一頁沒有發布台（找不到 id="press"）就直接結束，後面的程式都不跑，才不會出錯
  if (!stage) return;
  var canvas = document.getElementById('liquid');
  // ctx＝畫筆：之後 ctx.fillRect、ctx.arc 這些都是在這張畫布上畫圖
  var ctx = canvas.getContext('2d');
  var hero = document.getElementById('heroChar');
  var redBtn = document.getElementById('redBtn');
  // matchMedia 檢查一個 CSS 條件；.matches 是 true/false。前面的 window.matchMedia && 是防呆：很舊的瀏覽器沒有這個功能就當作 false
  // CSS 對照：matchMedia 就是在 JS 裡問 @media 的條件；這裡等於 CSS 的 @media (prefers-reduced-motion: reduce)
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 三個角色：圖片、替代文字（給看不到圖的人聽）、流量液體的顏色
  var CHARS = [
    { img: 'img/char1.png', alt: '你，實像媒體新進編輯', liquid: '#c8242d' },
    { img: 'img/char2.png', alt: '李蔓緹，實像媒體主編', liquid: '#7b3fb3' },
    { img: 'img/char3.png', alt: '實像媒體的老闆', liquid: '#2b5fa8' },
  ];
  // 每按一次紅色按鈕換下一則標題（越來越聳動）
  var HEADLINES = [
    '女星宋羽晴深夜現身',
    '宋羽晴深夜崩潰？畫面曝光',
    '【獨家】宋羽晴失控畫面',
    '人設崩塌！網友：退圈吧',
    '「既然隨便」全網抵制宋羽晴',
    '她還有臉出現嗎？',
  ];
  // 從流量裡噴出來的留言小卡片，隨機挑一句
  var CHIPS = ['+1', '已分享', '太扯了吧', '求後續', '退圈啦', '真的假的', '#失控女星', '早就知道'];
  var TICKER = ['實像媒體衝上發燒榜第二名', '女星深夜現身 畫面曝光', '網友熱議：她到底怎麼了', '點閱破千萬 留言湧入', '更多後續 持續更新中'];

  // 快訊跑馬燈
  var track = document.getElementById('tickerTrack');
  // TICKER.concat(TICKER)＝把清單接兩次，跑馬燈捲到一半時剛好接上開頭，看起來永遠捲不完
  // .map(...) 把每句話變成 '<span>句子</span>'，.join('') 再把它們接成一整串 HTML
  track.innerHTML = TICKER.concat(TICKER).map(function (t) { return '<span>' + t + '</span>'; }).join('');

  // ---------- 液體 ----------
  // devicePixelRatio＝1 個 CSS 像素等於幾個真的螢幕點（手機常是 2 或 3）；最多算 2，避免畫布太大跑不動
  var W = 0, H = 0, DPR = Math.min(window.devicePixelRatio || 1, 2);
  // 液面用 64 個點模擬：ys＝每個點的高度偏移、vs＝每個點上下的速度（像彈簧）
  // BASE＝一開始液面在畫面 86% 的高度；每按一次升高 STEP；MAX＝最多按幾次
  var N = 64, ys = new Float32Array(N), vs = new Float32Array(N);
  var BASE = 0.86, STEP = 0.075, presses = 0, MAX = HEADLINES.length;
  // level＝液面「現在」的高度、levelTarget＝液面「要去」的高度；每一幀 level 往 levelTarget 靠近一點，就是緩動
  var level = BASE, levelTarget = BASE;
  var bubbles = [], chips = [];
  // .slice() 複製一份新的陣列；如果直接寫 colorTarget = color，兩個名字會指到同一個陣列，改一個另一個也跟著變
  var color = hex(CHARS[0].liquid), colorTarget = color.slice();

  // 畫布大小跟著舞台：乘上 DPR（螢幕像素密度）讓高解析度螢幕上也清楚
  function resize() {
    var r = stage.getBoundingClientRect();
    W = r.width; H = r.height;
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    // 之後畫圖都用 CSS 像素算，這一行讓畫筆自動乘上 DPR
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  // CSS 對照：CSS 遇到視窗改變大小會自動重新排版；canvas 不會，所以要自己聽 resize 事件、重新算大小
  window.addEventListener('resize', resize);
  resize();

  // 在 x 的位置「打一下水面」：給附近幾個點一個速度，越靠近中心越大
  function splash(x, force) {
    // x / W＝在畫面寬度的幾成（0～1），乘上 N-1 就是第幾個點；Math.max/Math.min 把結果卡在 0～N-1 之間
    var i = Math.max(0, Math.min(N - 1, Math.round(x / W * (N - 1))));
    // 左右各 4 個點都推一下，(1 - |k|/5) 讓離中心越遠推得越小，水花才是圓滑的一個鼓包
    for (var k = -4; k <= 4; k++) { var j = i + k; if (j >= 0 && j < N) vs[j] += force * (1 - Math.abs(k) / 5); }
  }
  // 加一顆往上浮的泡泡（大小、速度、左右搖擺都隨機）
  function addBubble(x, y, big) {
    bubbles.push({ x: x, y: y, r: big ? 3 + Math.random() * 8 : 1.5 + Math.random() * 3.5, vy: 25 + Math.random() * 50, wob: Math.random() * 6 });
  }
  // 噴出一張留言卡片：往上拋、受重力掉下來；畫面上最多 7 張
  function addChip(x, y, big) {
    if (chips.length >= 7) return;
    chips.push({ x: x, y: y, vx: (Math.random() - 0.5) * 220, vy: -160 - Math.random() * 200, text: CHIPS[Math.floor(Math.random() * CHIPS.length)], life: 1, rot: (Math.random() - 0.5) * 0.5, big: big });
  }
  // 一開始先放 24 顆小泡泡在液體裡
  for (var b = 0; b < 24; b++) addBubble(Math.random() * W, H * level + Math.random() * H * (1 - level), false);

  // 算出水平位置 x 的水面高度：兩個點之間用內插，再加上兩條慢慢動的正弦波
  function surface(x, t) {
    // i0、i1＝x 左右兩邊最近的點，k＝離左邊那個點多近（0～1）；ys[i0]*(1-k) + ys[i1]*k 就是「按距離分配」的內插
    var f = x / W * (N - 1), i0 = Math.floor(f), i1 = Math.min(N - 1, i0 + 1), k = f - i0;
    return H * level + ys[i0] * (1 - k) + ys[i1] * k + Math.sin(x * 0.012 + t * 1.5) * 4 + Math.sin(x * 0.03 - t * 1.1) * 2;
  }

  var last = performance.now();
  // 每一幀做的事（requestAnimationFrame 一秒約 60 次）：
  //   1. 模擬水面：每個點被拉回原位、也被左右的點牽動（所以波會傳出去），速度慢慢衰減
  //   2. 液面高度、顏色往目標緩動
  //   3. 把水面畫成一塊漸層色、加一條白色水面線
  //   4. 移動並畫出泡泡、留言卡片
  //   5. 沒被拖著時，角色在原地輕輕浮動
  function frame(now) {
    // dt＝離上一幀過了幾秒（通常約 0.016）；最多算 0.05，切到別的分頁再回來時才不會一次跳太大
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    var t = now / 1000;
    // 一幀分兩小步算，模擬比較穩，不容易爆掉
    for (var s = 0; s < 2; s++) {
      for (var i = 0; i < N; i++) {
        var l = i > 0 ? ys[i - 1] : ys[i], r = i < N - 1 ? ys[i + 1] : ys[i];
        // -ys[i]*40：被拉回平靜水面的力（像彈簧）；(l + r - 2*ys[i])*120：被左右鄰居拉著走的力，波就是這樣傳出去的
        vs[i] += (-ys[i] * 40 + (l + r - 2 * ys[i]) * 120) * dt * 0.5;
        // 阻力：每秒速度剩 35%，波會慢慢平息
        vs[i] *= Math.pow(0.35, dt);
      }
      for (var j = 0; j < N; j++) ys[j] += vs[j] * dt * 0.5;
    }
    // (1 - Math.exp(-dt * 速度))＝這一幀要走「剩下距離的幾成」；不管電腦快慢，走的感覺都一樣
    level += (levelTarget - level) * (1 - Math.exp(-dt * 2.2));          // 漲潮、退潮都慢慢來
    for (var c = 0; c < 3; c++) color[c] += (colorTarget[c] - color[c]) * (1 - Math.exp(-dt * 4));

    // 先把上一幀畫的全部擦掉，再重畫
    ctx.clearRect(0, 0, W, H);
    ctx.beginPath();
    // 從左下角開始，沿著水面畫到右邊，再回到右下角、closePath 封起來，就是液體的形狀
    ctx.moveTo(0, H);
    for (var x = 0; x <= W + 8; x += 8) ctx.lineTo(x, surface(x, t));
    ctx.lineTo(W, H); ctx.closePath();
    // 上下漸層：水面附近比較透明（0.72），越深越不透明（0.95）
    var g = ctx.createLinearGradient(0, H * level, 0, H);
    g.addColorStop(0, rgba(color, 0.72)); g.addColorStop(1, rgba(color, 0.95));
    ctx.fillStyle = g; ctx.fill();
    ctx.beginPath();
    for (var x2 = 0; x2 <= W + 8; x2 += 8) { var y2 = surface(x2, t); if (x2 === 0) ctx.moveTo(x2, y2); else ctx.lineTo(x2, y2); }
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2; ctx.stroke();

    ctx.lineWidth = 1.4;
    // 從最後一個往前跑：迴圈中用 splice 刪東西時，前面的編號才不會被打亂
    for (var n = bubbles.length - 1; n >= 0; n--) {
      var bb = bubbles[n];
      // 往上浮（y 變小），左右用 sin 輕輕搖；wob 讓每顆泡泡搖的節奏不一樣
      bb.y -= bb.vy * dt; bb.x += Math.sin(t * 2 + bb.wob) * 10 * dt;
      // 浮出水面就刪掉，從底下補一顆新的，數量維持在 24 顆左右
      if (bb.y < surface(bb.x, t) + bb.r) { bubbles.splice(n, 1); if (bubbles.length < 24) addBubble(Math.random() * W, H + 10, false); continue; }
      ctx.beginPath(); ctx.arc(bb.x, bb.y, bb.r, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.stroke();
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (var m = chips.length - 1; m >= 0; m--) {
      var ch = chips[m];
      // 420＝重力（每秒往下加速 420 像素）；life 從 1 慢慢減到 0，大約 2 秒後消失
      ch.vy += 420 * dt; ch.x += ch.vx * dt; ch.y += ch.vy * dt; ch.life -= dt * 0.5;
      if (ch.life <= 0 || ch.y > H + 40) { chips.splice(m, 1); continue; }
      ctx.font = '700 ' + (ch.big ? 16 : 14) + 'px "Noto Sans TC", sans-serif';
      var w = ctx.measureText(ch.text).width + 22;
      // save 記住畫筆狀態 → 移到卡片中心、轉一個角度畫 → restore 恢復，才不會影響之後畫的東西
      ctx.save(); ctx.translate(ch.x, ch.y); ctx.rotate(ch.rot); ctx.globalAlpha = Math.min(1, ch.life * 2);
      ctx.fillStyle = '#f3ead3'; roundRect(-w / 2, -15, w, 30, 15); ctx.fill();
      ctx.fillStyle = rgba(color, 1); ctx.fillText(ch.text, 0, 1);
      ctx.restore();
    }
    // CSS 對照：下一行的 requestAnimationFrame 請瀏覽器「下一幀再叫我」；CSS 的 transition／animation 是瀏覽器每一幀幫你算，JS 動畫要自己算
    if (!dragging) idle(t, dt);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  // 在畫布上畫一個圓角長方形的路徑（給留言卡片用）
  function roundRect(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  // ---------- 紅色按鈕：發一則 ----------
  var views = 0, numEl = document.getElementById('viewNum'), headEl = document.getElementById('nextHeadline'), countEl = document.getElementById('pubCount');
  // 點閱數字從現在的數字「滾動」到 to：900 毫秒內用緩動曲線慢慢加上去
  function countTo(to) {
    var from = views, start = performance.now();
    views = to;
    // 先拿掉 bump → void numEl.offsetWidth 逼瀏覽器「重新算一次版面」→ 再加回 bump；這樣同一個 CSS 動畫才能重播
    // CSS 對照：.bump 在 site.css 裡是一段 @keyframes 動畫；先拿掉、讀一次 offsetWidth 讓瀏覽器「重新算版面」、再加回去，同一個動畫才會重新播一次
    numEl.classList.remove('bump'); void numEl.offsetWidth; numEl.classList.add('bump');
    (function tick(now) {
      // k＝過了 900 毫秒的幾成（0～1），e＝緩動後的進度：一開始跳得快、快到目標時變慢
      var k = Math.min(1, (now - start) / 900), e = 1 - Math.pow(1 - k, 3);
      // toLocaleString('zh-TW') 讓數字有千分位逗號，例如 12,345
      // HTML 對照：textContent ＝ 改掉標籤裡面的文字，就像直接改 <span id="viewNum">0</span> 中間的 0
      numEl.textContent = Math.round(from + (to - from) * e).toLocaleString('zh-TW');
      if (k < 1) requestAnimationFrame(tick);
    })(start);
  }
  // 換標題：先加 swap（CSS 讓字淡出），0.25 秒後換字、再淡入
  function setHeadline(text) {
    headEl.classList.add('swap');
    setTimeout(function () { headEl.textContent = text; headEl.classList.remove('swap'); }, 250);
  }
  // 按下紅色按鈕：數字跳上去、液面升高、水花、噴留言；按到最後一次就「淹沒」角色
  redBtn.addEventListener('click', function () {
    // 已經按到最後一次就不理會
    if (presses >= MAX) return;
    presses++;
    redBtn.classList.add('pressed'); setTimeout(function () { redBtn.classList.remove('pressed'); }, 160);
    // presses * presses：按越多次，點閱漲得越兇（平方成長）
    countTo(views + Math.round(80 + presses * presses * 60 + Math.random() * 60));
    levelTarget = BASE - presses * STEP;
    var cx = W / 2 + pos.x;
    // cx（上一行）＝角色現在的水平位置（畫面中間＋角色被拖走的距離），水花從角色那裡濺起
    splash(cx, 180 + presses * 30);
    for (var i = 0; i < 4 + presses; i++) addChip(cx + (Math.random() - 0.5) * W * 0.4, H * levelTarget, presses > 3);
    for (var k = 0; k < 18; k++) addBubble(Math.random() * W, H * level + 30 + Math.random() * 120, true);
    if (presses < MAX) { setHeadline(HEADLINES[presses]); countEl.textContent = '第 ' + (presses + 1) + ' 則'; }
    else {
      redBtn.disabled = true;
      countEl.textContent = '發完了';
      // CSS 對照：querySelector 括號裡就是 CSS 選擇器；加上 alarm 這個 class，site.css 裡 .ticker.alarm 的樣式就會套上
      document.querySelector('.ticker').classList.add('alarm');
      // 淹沒：角色慢慢沉到流量底下，點閱數字淡掉，只剩一句話
      // 等 0.9 秒（讓最後一次的水花先跑完），再開始淹沒角色
      setTimeout(function () {
        stage.classList.add('flooded-on');
        animate(sinkY, H * 0.75, reduce ? 1 : 1600, easeInOut, function (v) { sinkY = v; apply(); });
        // CSS 對照：加上 .show，site.css 裡 .flooded 的 opacity、transform 會照 transition 慢慢浮出來
        document.getElementById('flooded').classList.add('show');
      }, 900);
    }
    document.getElementById('stageHint').style.opacity = '0';
  });
  // 「讓流量退潮」按鈕
  document.getElementById('drainBtn').addEventListener('click', function () {
    if (window.flowTransition) { window.flowTransition(drain); return; }   // 整個畫面被流量淹過，退潮後回到一開始
    drain();
  });
  // 退潮：全部回到一開始的狀態，角色彈回水面
  function drain() {
    presses = 0; levelTarget = BASE;
    document.getElementById('flooded').classList.remove('show');
    stage.classList.remove('flooded-on');
    animate(sinkY, 0, reduce ? 1 : 1100, easeOutBack, function (v) { sinkY = v; apply(); });
    document.querySelector('.ticker').classList.remove('alarm');
    redBtn.disabled = false;
    setHeadline(HEADLINES[0]); countEl.textContent = '第 1 則';
    countTo(0);
    for (var k = 0; k < 30; k++) addBubble(Math.random() * W, H * 0.7 + Math.random() * H * 0.3, true);
  }

  // ---------- 角色：拿起來、搖一搖、放回去 ----------
  // pos＝角色離原位多遠、vel＝速度、rot＝傾斜角度、sinkY＝沉到水裡多深
  var pos = { x: 0, y: 0 }, vel = { x: 0, y: 0 }, rot = 0, sinkY = 0;
  var dragging = false, grab = { x: 0, y: 0 }, lastP = null, lastT = 0;
  // 把位置、角度寫進角色圖片的 CSS transform，畫面才會真的移動
  function apply(extra) { hero.style.transform = 'translate(calc(-50% + ' + pos.x + 'px), ' + (pos.y + sinkY + (extra || 0)) + 'px) rotate(' + rot + 'deg)'; }
  // 沒被拿著時：像彈簧一樣被拉回原位（k＝彈力、d＝阻力），掉進水裡太快會濺水花
  function idle(t, dt) {
    var k = 90, d = 12;
    vel.x += (-k * pos.x - d * vel.x) * dt; vel.y += (-k * pos.y - d * vel.y) * dt;
    pos.x += vel.x * dt; pos.y += vel.y * dt;
    rot += (-rot) * (1 - Math.exp(-dt * 8));
    apply(reduce ? 0 : Math.sin(t * 1.3) * 4);
    if (pos.y > -2 && vel.y > 150) { splash(W / 2 + pos.x, vel.y * 0.25); for (var i = 0; i < 5; i++) addBubble(W / 2 + pos.x + (Math.random() - 0.5) * 80, H * level + 20 + Math.random() * 40, true); }
  }
  // pointer 事件＝滑鼠和手指都適用。按下：開始拖，記住手指和角色差多少
  hero.addEventListener('pointerdown', function (e) {
    // setPointerCapture：手指移出角色範圍也繼續收到 move 事件，拖得太快才不會脫手
    dragging = true; hero.setPointerCapture(e.pointerId); hero.classList.add('dragging');
    // 記住「手指和角色差多少」，移動時角色才不會突然跳到手指正中間
    grab.x = e.clientX - pos.x; grab.y = e.clientY - pos.y; lastP = { x: e.clientX, y: e.clientY }; lastT = performance.now();
    document.getElementById('stageHint').style.opacity = '0';
  });
  // 拖著移動：角色跟著手指，依照移動速度傾斜；甩得很快會濺起水花和留言
  hero.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    var now = performance.now(), dt = Math.max(0.008, (now - lastT) / 1000);
    var vx = (e.clientX - lastP.x) / dt, vy = (e.clientY - lastP.y) / dt;
    // Math.min(0, ...)：只能往上拿，不能往下壓進桌子裡
    pos.x = e.clientX - grab.x; pos.y = Math.min(0, e.clientY - grab.y); vel.x = vx; vel.y = vy;
    // 往右甩就往右傾，傾斜角度最多 ±18 度
    rot += ((vx * 0.012) - rot) * 0.3; rot = Math.max(-18, Math.min(18, rot));
    apply();
    var speed = Math.sqrt(vx * vx + vy * vy);
    if (speed > 600) {
      var cx = W / 2 + pos.x;
      splash(cx, (Math.random() - 0.5) * speed * 0.05);
      if (Math.random() < Math.min(0.3, speed / 6000)) addChip(cx + (Math.random() - 0.5) * 120, H * level, false);
      for (var i = 0; i < 2; i++) addBubble(cx + (Math.random() - 0.5) * 120, H * level + 30 + Math.random() * 60, true);
    }
    lastP = { x: e.clientX, y: e.clientY }; lastT = now;
  });
  // 放開：停止拖曳，保留一點速度讓它自然彈回去
  function release() { if (!dragging) return; dragging = false; hero.classList.remove('dragging'); vel.x *= 0.3; vel.y = Math.max(vel.y, 0) * 0.3; }
  hero.addEventListener('pointerup', release);
  hero.addEventListener('pointercancel', release);

  // ---------- 換角色：沉下去 → 換 → 浮上來 ----------
  var current = 0, switching = false, notes = document.querySelectorAll('.note');
  notes.forEach(function (btn) { btn.addEventListener('click', function () { show(+btn.dataset.i); }); });
  // 通用的小動畫工具：ms 毫秒內把數值從 from 變到 to，每一幀呼叫 step(現在的值)
  // 回傳 Promise，可以用 .then(...) 接「動畫做完之後」要做的事
  function animate(from, to, ms, ease, step) {
    // Promise：先回傳一張「做完會通知你」的單子；動畫跑完時呼叫 done()，.then(...) 裡的事才會開始
    return new Promise(function (done) {
      var s = performance.now();
      (function tick(now) { var k = Math.min(1, (now - s) / ms); step(from + (to - from) * ease(k)); if (k < 1) requestAnimationFrame(tick); else done(); })(s);
    });
  }
  // 三種緩動曲線：easeIn 慢慢開始、easeInOut 頭尾都慢、easeOutBack 最後稍微衝過頭再彈回來
  function easeIn(t) { return t * t * t; }
  function easeInOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function easeOutBack(t) { var c = 1.5; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }
  // 換成第 i 個角色：沉下去 → 濺水花、換圖、換液體顏色 → 浮上來
  function show(i) {
    if (i === current || switching || presses >= MAX) return;   // 淹沒的時候先不能換
    switching = true;
    // CSS 對照：toggle('on', 條件)：條件成立就加上 class="on"，不成立就拿掉；CSS 再用 .on 決定被選中的樣子
    notes.forEach(function (n, k) { n.classList.toggle('on', k === i); n.setAttribute('aria-selected', k === i ? 'true' : 'false'); });
    // 沉到畫面 90% 那麼深，剛好整個看不到
    var depth = H * 0.9;
    animate(0, depth, reduce ? 1 : 420, easeIn, function (v) { sinkY = v; apply(); }).then(function () {
      splash(W / 2, 260);
      for (var n = 0; n < 20; n++) addBubble(W / 2 + (Math.random() - 0.5) * 200, H * level + 20 + Math.random() * 120, true);
      hero.src = CHARS[i].img; hero.alt = CHARS[i].alt;
      colorTarget = hex(CHARS[i].liquid);
      return animate(depth, 0, reduce ? 1 : 700, easeOutBack, function (v) { sinkY = v; apply(); });
    }).then(function () { current = i; switching = false; });
  }

  // 顏色工具：'#c8242d' 轉成 [200, 36, 45]，以及把 [r, g, b] 轉回 CSS 的 rgba(...) 文字
  // parseInt(..., 16) 把 'c8242d' 當 16 進位讀成一個數字；>> 16、>> 8 和 & 255 是把紅、綠、藍三段拆出來
  function hex(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function rgba(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + a + ')'; }
})();
