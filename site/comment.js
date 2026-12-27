// 評論區：網站上自己的留言框
//   送出前先檢查不雅字眼（空格、符號、注音夾在中間也抓得到）；有的話不送，請玩家修改
//   送到 Google 表單（forms.js 的 feedbackPost），回覆存進 Google 試算表；表單那邊也設了同樣的檢查（兩道關卡）
//   同一台裝置 30 秒內只能送一則，避免洗版
(function () {
  // 整個檔案被 (function () { ... })(); 包起來，叫「立即執行的函式」：裡面的變數不會跟別的檔案撞名
  // HTML 對照：抓到 <form id="cmtForm">；表單平常按送出會換頁，這裡會用 JS 攔下來自己送
  var form = document.getElementById('cmtForm');
  if (!form) return;
  // cfg＝forms.js 裡的設定（表單網址、每個欄位的代號）；|| {} 是「沒有的話就用空的」，避免出錯
  var cfg = window.RB_FORMS || {};
  var nameEl = document.getElementById('cmtName');
  var textEl = document.getElementById('cmtText');
  var roleBox = document.getElementById('cmtRole');
  var scoreBox = document.getElementById('cmtScore');
  var msg = document.getElementById('cmtMsg');
  var send = document.getElementById('cmtSend');
  // 先把提醒區原本的文字存起來，之後沒有問題時可以換回來
  var DEFAULT_MSG = msg.innerHTML;

  // ---------- 不雅字眼 ----------
  //   比對前先「正規化」：轉小寫、全形轉半形、拿掉空白和標點（「幹 你」「f.u.c.k」也抓得到）
  //   只放「一定是髒話」的寫法，避免誤擋正常的字（例如「幹部」「能幹」「垃圾桶」不會被擋）
  var BAD = [
    '幹你', '幹妳', '幹您', '幹他', '幹她', '幹林', '幹拎', '幹恁', '幹爆', '幹三小', '幹話',
    '靠北', '靠杯', '靠腰', '靠夭', '靠么', '靠背',
    '他媽的', '她媽的', '你媽的', '妳媽的', '去你的', '你娘', '妳娘', '恁娘', '恁祖媽', '林北', '林祖媽',
    '操你', '操妳', '操他', '肏', '屌', '雞掰', '機掰', '雞巴', '機巴', '懶覺', '懶叫', '卵叫', '三小', '殺小', '啥小', '撒小',
    '王八蛋', '王八', '混帳', '婊子', '賤人', '賤貨', '畜生', '畜牲', '去死', '死全家', '北七', '白癡', '白痴', '智障', '腦殘', '低能兒', '廢物',
    '草泥馬', '尼瑪', '屁眼',
    'fuck', 'fuk', 'fck', 'shit', 'bitch', 'asshole', 'bastard', 'dick', 'pussy', 'cunt', 'wtf', 'stfu', 'motherf', 'cnm', 'nmsl', 'sb'
  ];
  // 「幹」單獨一個字（前後都不是字，例如「幹！」「…幹」）也擋
  // /.../ 是「正規表達式」：一種描述文字樣子的小語言。[^...] 是「不是這些字」，(?=...) 是「後面接著…但不吃掉它」
  var LONE = /(^|[^一-鿿A-Za-z0-9])幹(?=$|[^一-鿿A-Za-z0-9])/;
  // 正規化：全形字母數字轉半形、轉小寫、拿掉空白和各種標點符號，讓「Ｆ.U.C.K」也變成「fuck」
  function normalize(t) {
    // 全形字（！到～）的編號剛好比半形大 0xFEE0，減掉就變回半形；結尾的 g 是「整段裡全部都換」
    return t.replace(/[！-～]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); })
      .toLowerCase()
      .replace(/[\s　.,!?;:'"`~_\-+=*\/\\|()[\]{}<>@#$%^&，。、！？；：「」『』（）《》〈〉…—～·・ㄅ-ㄯˊˇˋ˙]/g, '');
  }
  // 用注音拼的（「靠ㄅㄟ」「ㄍㄢˋ」「機ㄅ」）：先比對原文
  var ZHUYIN = /靠[ㄅㄆ]|[雞機]ㄅ|ㄍㄢ|ㄐㄅ|ㄎㄅ|ㄒㄅ|三ㄒ|殺ㄒ/;
  // 檢查一段文字有沒有不雅字眼：有就回傳 true
  function hasBad(t) {
    if (!t) return false;
    // .test(文字) 回傳 true/false：這段文字符不符合那個樣子
    if (LONE.test(t) || ZHUYIN.test(t)) return true;
    // 先正規化一次，下面的迴圈就拿乾淨的 n 一個一個比對髒話清單
    var n = normalize(t);
    for (var i = 0; i < BAD.length; i++) {
      var w = BAD[i];
      if (w === 'sb') { if (/(^|[^a-z])sb([^a-z]|$)/.test(t.toLowerCase())) return true; continue; }   // 太短，只擋單獨的
      // indexOf 找不到會回傳 -1，找到就回傳位置（0 以上），所以 >= 0 就是「有找到」
      if (n.indexOf(w) >= 0) return true;
    }
    return false;
  }
  // 掛在 window 上，就能在瀏覽器 F12 的 Console 打 RB_hasBadWords('測試文字') 直接試
  window.RB_hasBadWords = hasBad;   // 方便測試

  // ---------- 選項（身分、分數）：點一下選起來，輕輕放大 ----------
  // 一組按鈕（例如分數 1～5）裡只能選一個：被點的加上 on，其他拿掉
  function pick(box, btn) {
    // querySelectorAll 找出盒子裡所有按鈕；b === btn 只有被點的那一顆是 true
    // aria-checked 告訴螢幕閱讀器「這顆有沒有被選」
    box.querySelectorAll('button').forEach(function (b) { var on = b === btn; b.classList.toggle('on', on); b.setAttribute('aria-checked', on ? 'true' : 'false'); });
  }
  // HTML 對照：closest('button') 從被點到的東西往外找最近的 <button>（像 CSS 選擇器往「外層」找）
  roleBox.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) pick(roleBox, b); });
  scoreBox.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    pick(scoreBox, b);
    // dataset.v 讀 HTML 上的 data-v="3"；前面的 + 把文字 "3" 變成數字 3
    var v = +b.dataset.v;   // 1～v 都塗上顏色
    scoreBox.querySelectorAll('button').forEach(function (x) { x.classList.toggle('lit', +x.dataset.v <= v); });
  });

  // ---------- 即時提醒 ----------
  // 在留言框下面顯示提醒文字；kind＝'warn'（黃色警告）或 'ok'（完成）
  // className 一次換掉整串 class：沒有 kind 就只有 cmt-msg，有的話變成 'cmt-msg warn' 之類
  function say(html, kind) { msg.innerHTML = html; msg.className = 'cmt-msg' + (kind ? ' ' + kind : ''); }
  // 每打一個字就檢查一次：有不雅字眼就把框變紅並提醒
  function refresh() {
    var bad = hasBad(textEl.value) || hasBad(nameEl.value);
    textEl.classList.toggle('bad', hasBad(textEl.value));
    nameEl.classList.toggle('bad', hasBad(nameEl.value));
    if (bad) say('留言裡有不適合的字眼，請換個說法再送出。', 'warn');
    // 沒問題時換回原本的提醒文字，並把裡面的字數換成現在打了幾個字
    else say(DEFAULT_MSG.replace(/<span id="cmtLen">\d+<\/span>/, '<span id="cmtLen">' + textEl.value.length + '</span>'));
  }
  // input 事件：每打一個字、刪一個字都會觸發
  textEl.addEventListener('input', refresh);
  nameEl.addEventListener('input', refresh);

  // ---------- 送出 ----------
  // 記在 localStorage 的「上次送出時間」，用來限制 30 秒只能送一則
  var KEY = 'rb_cmt_last';
  // localStorage 存的是文字，前面的 + 把它變成數字；沒存過會是 null，|| 0 讓它變成 0
  function lastSent() { try { return +localStorage.getItem(KEY) || 0; } catch (e) { return 0; } }
  // 按下「送出留言」：e.preventDefault() 先擋住瀏覽器原本的送出（會換頁），改成我們自己用 fetch 送
  // 依序檢查：不雅字眼 → 有沒有選分數 → 有沒有寫字 → 30 秒內送過沒 → 表單設定好了沒
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var text = textEl.value.trim(), name = nameEl.value.trim();
    // 找被選起來的身分按鈕；沒選就用空物件 {} 代替，避免出錯，最後再用「玩家」當預設
    // CSS 對照：'.on' 是 CSS 選擇器，找出目前被選中（有 class="on"）的那個按鈕
    var role = (roleBox.querySelector('.on') || {}).textContent || '玩家';
    var scoreBtn = scoreBox.querySelector('.on');
    if (hasBad(text) || hasBad(name)) { refresh(); textEl.focus(); return; }
    if (!scoreBtn) { say('請先選一個分數（1～5）。', 'warn'); return; }
    if (!text) { say('請寫一點想法再送出喔。', 'warn'); textEl.focus(); return; }   // 沒有字數限制，只要不是空白就能送
    // Date.now() 是現在的毫秒數；相減除以 1000 是「距離上次送出幾秒」，30 減掉它就是還要等幾秒
    var wait = 30 - Math.floor((Date.now() - lastSent()) / 1000);
    if (wait > 0) { say('剛剛已經送出一則了，' + wait + ' 秒後可以再送。', 'warn'); return; }
    var en = cfg.feedbackEntries || {};
    if (!cfg.feedbackPost || !en.text) { say('評論區還在準備中，很快就會開放，謝謝你！', 'warn'); return; }

    // 把每個欄位照 Google 表單的欄位代號（entry.xxxx）放進去，就像有人在表單上填好送出
    var data = new URLSearchParams();
    if (en.name) data.append(en.name, name);
    if (en.role) data.append(en.role, role);
    if (en.score) data.append(en.score, scoreBtn.dataset.v);
    data.append(en.text, text);
    // 送出中先把按鈕關掉，避免玩家連點送出好幾則
    // HTML 對照：disabled ＝ <button disabled>，按鈕暫時不能按，CSS 的 :disabled 樣式會出現
    send.disabled = true; send.textContent = '送出中…';
    // fetch＝在背景送資料、不換頁。mode: 'no-cors'＝Google 不讓我們讀回應，但資料一樣會送到
    // .then(...) 接「送完之後」、.catch(...) 接「網路出錯時」要做的事
    fetch(cfg.feedbackPost, { method: 'POST', mode: 'no-cors', body: data })
      .then(function () {
        try { localStorage.setItem(KEY, String(Date.now())); } catch (err) {}
        // CSS 對照：加上 class="sent"，site.css 的 .cmt.sent 會讓表單輕輕縮一下，表示送出了
        form.classList.add('sent');
        say('謝謝你的留言！我們每一則都會看。', 'ok');
        textEl.value = ''; nameEl.value = '';
        // sent 這個 class 讓表單做一個「送出了」的小動畫，1.2 秒後拿掉，下次才能再播
        setTimeout(function () { form.classList.remove('sent'); }, 1200);
      })
      .catch(function () { say('網路好像有點問題，請稍後再試一次。', 'warn'); })
      // 最後這個 .then 不管成功或失敗都會跑：把按鈕恢復原狀
      .then(function () { send.disabled = false; send.textContent = '送出留言'; });
  });
})();
