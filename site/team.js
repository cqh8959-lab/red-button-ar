// 製作團隊：讀 ../team/members.js 的成員資料（跟 AR 名片同一份），排成四張卡片
//   每張卡片：頭像（兩色漸層外框）、名字、角色、一句介紹、擅長，下面兩顆按鈕「預覽 AR 名片」「手機掃描用」
//   捲到才出現，一張接一張浮上來（有緩動）；滑過去卡片輕輕抬起
(function () {
  var grid = document.getElementById('teamGrid');
  // window.TEAM＝../team/members.js 裡的成員清單（index.html 先載入那個檔案，這裡才拿得到）
  var team = window.TEAM || [];
  if (!grid || !team.length) return;

  function colorsOf(p) { return p.colors && p.colors.length >= 2 ? p.colors : [p.accent, p.accent]; }
  function stopsOf(p) {   // 每個顏色在漸層的位置（0～1）：有寫 stops 就照寫的，沒寫就平均分配
    var c = colorsOf(p);
    if (p.stops && p.stops.length === c.length) return p.stops;
    return c.map(function (_, i) { return i / (c.length - 1); });
  }
  function cssGradient(p) {
    var c = colorsOf(p), s = stopsOf(p);
    return 'linear-gradient(135deg, ' + c.map(function (col, i) { return col + ' ' + Math.round(s[i] * 100) + '%'; }).join(', ') + ')';
  }
  function portrait(c, s) {   // 還沒放照片：程式畫的人像（成員代表色漸層底）
    var id = 'tg' + c.join('').replace(/#/g, '');
    return '<svg viewBox="0 0 60 60" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1">' +
      c.map(function (col, i) { return '<stop offset="' + s[i] + '" stop-color="' + col + '"/>'; }).join('') + '</linearGradient></defs>' +
      '<circle cx="30" cy="30" r="30" fill="url(#' + id + ')"/><circle cx="30" cy="24" r="10" fill="rgba(255,255,255,.92)"/>' +
      '<path d="M12 54c2-11 9-16 18-16s16 5 18 16a30 30 0 0 1-36 0z" fill="rgba(255,255,255,.92)"/></svg>';
  }
  function isLight(hex) {   // 顏色很淺時，按鈕上的字改用深色
    var n = parseInt(hex.replace('#', ''), 16);
    return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255 > 0.62;
  }
  // 小工具：建立一個 <tag> 元素，設定 class 和文字，回傳它
  function text(tag, cls, value) { var el = document.createElement(tag); if (cls) el.className = cls; el.textContent = value; return el; }

  // 每一位成員做一張卡片：頭像 → 名字 → 角色 → 介紹 → 擅長 → 兩顆按鈕，最後放進 #teamGrid
  // CSS 變數 --c1、--grad 是這位成員的代表色，site.css 用它們畫外框和按鈕
  team.forEach(function (p, i) {
    var c = colorsOf(p);
    var card = document.createElement('article');
    card.className = 'member reveal';
    card.style.setProperty('--c1', c[0]); card.style.setProperty('--grad', cssGradient(p));
    card.style.transitionDelay = (i * 0.08) + 's';

    var face = document.createElement('div');
    face.className = 'member-face';
    face.innerHTML = portrait(c, stopsOf(p));
    if (p.photo) {   // 照片找得到才換上（找不到就留著人像）；跟 AR 名片一樣可以放大、移動
      // 先在背景載入照片，onload（載好了）才換上去；照片路徑錯了就繼續用程式畫的人像
      var img = new Image();
      img.onload = function () {
        var z = Math.max(1, p.photoZoom || 1) * 100;
        face.innerHTML = '';
        face.style.backgroundImage = 'url(' + img.src + ')';
        face.style.backgroundSize = img.height >= img.width ? z + '% auto' : 'auto ' + z + '%';
        face.style.backgroundPosition = (50 + 50 * (p.photoX || 0)) + '% ' + (50 + 50 * (p.photoY || 0)) + '%';
      };
      img.src = '../team/' + p.photo;
    }
    card.appendChild(face);
    card.appendChild(text('h3', 'member-name', p.name));
    card.appendChild(text('p', 'member-role', p.role));
    card.appendChild(text('p', 'member-intro', p.intro));
    var tags = document.createElement('ul');
    tags.className = 'member-tags';
    (p.skills || []).forEach(function (s) { tags.appendChild(text('li', '', s)); });
    card.appendChild(tags);

    var actions = document.createElement('div');
    actions.className = 'member-actions';
    var preview = text('a', 'member-btn', '預覽 AR 名片');
    preview.href = '../team/?preview&p=' + (i + 1);
    if (c.every(isLight)) preview.classList.add('light');
    var scan = text('a', 'member-link', '手機掃描用');
    scan.href = '../team/?p=' + (i + 1);
    actions.appendChild(preview); actions.appendChild(scan);
    card.appendChild(actions);
    grid.appendChild(card);
  });

  // 捲到才出現（跟網站其他區塊一樣）
  var cards = grid.querySelectorAll('.member');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.15 });
    cards.forEach(function (el) { io.observe(el); });
  } else cards.forEach(function (el) { el.classList.add('in'); });
})();
