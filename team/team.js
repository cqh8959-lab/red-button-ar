// 團隊 AR 名片（4 位成員）
//   手機掃名片背面 → 認出是誰 → 螢幕中間出現那個人的透明玻璃介紹：頭像、名字、自我介紹、擅長、三個特質、聯絡按鈕
//   介紹固定在螢幕上（不黏在名片上，所以不會歪、不會跑出螢幕），一隻手指轉、兩隻手指放大
//   辨識檔 backs/backs.mind：四張背面上的照片（用原始的高解析度照片做，比較好認；四張版型一樣，只有照片不同）
//   上方四顆圓形按鈕可以切換成員；網址加 ?p=2 會直接打開第 2 位（每個人的名片 QR Code 指向自己的號碼）
//   ?preview：不用相機，直接在畫面上看（電腦也能看）
//   全部動作都有緩動：玻璃片一片一片浮上來、特質卡翻面、按鈕按下去會彈一下
import * as THREE from 'three';

// 成員資料在 members.js（AR 名片和宣傳網站共用）
// 【給初學者】團隊 AR 名片：手機掃名片背面 → 一片片玻璃介面從名片上立起來（頭像、名字、介紹、專長、按鈕）
//   每一片介面都是「先在畫布上畫好字和圖 → 變成貼圖 → 貼到 3D 平面上」
//   成員資料在 members.js，這個檔案只負責怎麼畫、怎麼動
const TEAM = window.TEAM || [];
const WORK_LINK = '../site/';                  // 「代表作」沒填的人，按了會打開遊戲的宣傳網站
const CARD_W = 1134, CARD_H = 709;            // 名片背面圖的大小（backs/back1.jpg～back4.jpg）
const CARD_ASPECT = CARD_H / CARD_W;          // 名片的高 ÷ 寬
const PX = 640;                                // 每 1 單位（名片寬）畫多少像素，越大字越清楚
const FONT = '"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';

const params = new URLSearchParams(location.search);
const PREVIEW = params.has('preview');
let current = Math.min(TEAM.length - 1, Math.max(0, (parseInt(params.get('p'), 10) || 1) - 1));

// ---------------- 緩動 ----------------
const clamp01 = t => Math.min(1, Math.max(0, t));
const easeOut = t => 1 - Math.pow(1 - t, 3);
const easeIn = t => t * t * t;
const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOutBack = t => { const c = 1.4; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const now = () => performance.now() / 1000;

// ---------------- 畫布小工具 ----------------
// 畫布：實際用 res 倍的像素畫（手機螢幕很細，字和照片才不會糊），畫的程式照原本的尺寸寫就好
//   回傳的 c 只有 width／height（原本的尺寸）和 real（真正的畫布）
const RES = 2;
// 建立一張畫布：w、h 是 3D 世界裡的大小（名片寬＝1），乘上 PX 換成像素；res 再放大讓字更清楚
function canvasFor(w, h, res = RES) {
  const real = document.createElement('canvas');
  const cw = Math.round(w * PX), ch = Math.round(h * PX);
  real.width = cw * res; real.height = ch * res;
  const g = real.getContext('2d');
  g.scale(res, res);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';   // 照片縮小時用高品質
  return [{ width: cw, height: ch, real }, g];
}
// 把畫好的畫布變成 Three.js 的貼圖
function toTexture(c, sharp = false) {
  const t = new THREE.CanvasTexture(c.real || c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (sharp) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }   // 照片：不用模糊的縮小版，直接用原圖取樣，看起來比較清楚
  return t;
}

// 透明玻璃：淡淡的白、上面亮一點，加一圈細邊
// 畫一塊「毛玻璃」底：半透明圓角方塊＋上方一點反光
function glass(g, w, h, r, tint = 'rgba(255,255,255,0.10)', edge = 'rgba(255,255,255,0.55)') {
  g.beginPath(); g.roundRect(3, 3, w - 6, h - 6, r);
  g.fillStyle = tint; g.fill();
  const shine = g.createLinearGradient(0, 0, 0, h);
  shine.addColorStop(0, 'rgba(255,255,255,0.16)'); shine.addColorStop(0.45, 'rgba(255,255,255,0.02)'); shine.addColorStop(1, 'rgba(255,255,255,0.06)');
  g.fillStyle = shine; g.fill();
  g.lineWidth = 3; g.strokeStyle = edge; g.stroke();
}

// 中文一個字一個字換行；超過行數就在最後加「…」
// 自動換行：一個字一個字量寬度，超過 maxW 就換下一行；最後一行只剩一兩個字時，從上一行借兩個字過來比較好看
function wrapLines(g, text, maxW, maxLines) {
  const lines = []; let line = '';
  for (const ch of text) {
    if (g.measureText(line + ch).width > maxW && line) { lines.push(line); line = ch; } else line += ch;
  }
  if (line) lines.push(line);
  // 最後一行不要只剩一、兩個字（例如「喜。」自己一行）：從上一行搬兩個字下來，兩行比較平均
  if (lines.length > 1 && [...lines[lines.length - 1]].length <= 2) {
    const prev = [...lines[lines.length - 2]];
    const moved = prev.splice(prev.length - 2, 2).join('');
    lines[lines.length - 2] = prev.join('');
    lines[lines.length - 1] = moved + lines[lines.length - 1];
  }
  if (lines.length > maxLines) { lines.length = maxLines; lines[maxLines - 1] = lines[maxLines - 1].slice(0, -1) + '…'; }
  return lines;
}

// ---------------- 每一片的內容 ----------------
//   版面（由上到下）：頭像＋名字 → 分隔線 → 關於我 → 擅長 → 特質（三張卡）→ 兩顆按鈕
//   只有最外面那片玻璃有邊框，裡面靠留白和小標題分區，看起來比較乾淨、有質感
const PLATE_W = 1.0, PLATE_H = 1.36;
const PAD = 0.07;                                 // 左右留白
const INNER = PLATE_W - PAD * 2;

function label(g, text, x, y, color = 'rgba(255,255,255,0.5)') {
  g.save();
  g.font = `700 22px ${FONT}`; g.fillStyle = color; g.textBaseline = 'top';
  if ('letterSpacing' in g) g.letterSpacing = '4px';
  g.fillText(text, x, y);
  g.restore();
}

// 成員的兩個顏色；畫在某個範圍上時，從左上漸到右下
function colorsOf(p) { return p.colors && p.colors.length >= 2 ? p.colors : [p.accent, p.accent]; }
// 每個顏色在漸層的位置（0～1）：有寫 stops 就照寫的，沒寫就平均分配
function stopsOf(p) {
  const c = colorsOf(p);
  if (p.stops && p.stops.length === c.length) return p.stops;
  return c.map((_, i) => c.length === 1 ? 0 : i / (c.length - 1));
}
function accentGrad(g, p, x, y, w, h) {
  const c = colorsOf(p), s = stopsOf(p);
  const grad = g.createLinearGradient(x, y, x + w, y + h);
  c.forEach((col, i) => grad.addColorStop(Math.min(1, Math.max(0, s[i])), col));
  return grad;
}
// 顏色很淺（例如粉彩色）時，上面的字改用深色才看得清楚
// 判斷顏色是不是很淺（用亮度公式），很淺的話按鈕上的字改用深色才看得清楚
function isLight(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62;
}

function drawBack(p) {
  const [c, g] = canvasFor(PLATE_W, PLATE_H);
  glass(g, c.width, c.height, 40, 'rgba(18,20,48,0.97)', 'rgba(255,255,255,0.32)');   // 底比較不透明：後面名片上的字不會跟按鈕疊在一起
  // 上緣一道很淡的成員代表色光（不是發光邊框，是玻璃裡透出來的顏色）
  const top = g.createLinearGradient(0, 0, 0, c.height * 0.35);
  top.addColorStop(0, colorsOf(p)[0] + '33'); top.addColorStop(1, colorsOf(p)[0] + '00');
  g.beginPath(); g.roundRect(3, 3, c.width - 6, c.height * 0.35, 40); g.fillStyle = top; g.fill();
  // 頭像區下面的細分隔線
  g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(PAD * PX, c.height - 0.98 * PX, INNER * PX, 2);
  return c;
}

// 畫圓形頭像：有照片就照 photoZoom／photoX／photoY 放大和移動；沒有照片就畫預設人像
function drawAvatar(p, img) {
  const [c, g] = canvasFor(0.3, 0.3, Math.min(3, Math.max(2, window.devicePixelRatio || 1)));   // 頭像的像素跟著螢幕密度：夠清楚，又不會縮太多變糊
  const s = c.width, r = s / 2 - 8;
  g.save(); g.beginPath(); g.arc(s / 2, s / 2, r, 0, Math.PI * 2); g.closePath();
  g.fillStyle = 'rgba(255,255,255,0.08)'; g.fill();
  if (img) {
    g.clip();                                              // 頭像：等比例放大填滿圓形（不變形，多的裁掉）
    const zoom = Math.max(1, p.photoZoom || 1);            // 放大倍數（1 = 剛好填滿圓形）
    const k = Math.max((r * 2) / img.width, (r * 2) / img.height) * zoom;
    const w = img.width * k, h = img.height * k;
    // 往左右／上下移：-1 ～ 1（0 = 置中），只在多出來的範圍裡移動，圓形裡永遠不會露出空白
    const dx = (w - r * 2) / 2 * Math.max(-1, Math.min(1, p.photoX || 0));
    const dy = (h - r * 2) / 2 * Math.max(-1, Math.min(1, p.photoY || 0));
    g.drawImage(img, s / 2 - w / 2 - dx, s / 2 - h / 2 - dy, w, h);
  }
  g.restore();
  g.beginPath(); g.arc(s / 2, s / 2, r, 0, Math.PI * 2);
  g.lineWidth = 5; g.strokeStyle = accentGrad(g, p, s / 2 - r, s / 2 - r, r * 2, r * 2);
  if (!img) g.setLineDash([12, 9]);
  g.stroke(); g.setLineDash([]);
  if (!img) {
    g.fillStyle = 'rgba(255,255,255,0.8)'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `700 30px ${FONT}`; g.fillText('頭像', s / 2, s / 2);
  }
  return c;
}

function drawName(p) {
  const [c, g] = canvasFor(0.56, 0.3);
  g.textBaseline = 'alphabetic';
  g.fillStyle = '#ffffff'; g.font = `900 66px ${FONT}`; g.fillText(p.name, 4, 104);
  g.fillStyle = accentGrad(g, p, 6, 128, 44, 5); g.fillRect(6, 128, 44, 5);
  g.fillStyle = 'rgba(255,255,255,0.75)'; g.font = `500 27px ${FONT}`;
  wrapLines(g, p.role, c.width - 10, 1).forEach(l => g.fillText(l, 4, 178));
  return c;
}

function drawIntro(p) {
  const [c, g] = canvasFor(INNER, 0.2);
  label(g, '關於我', 0, 0);
  g.fillStyle = '#f1f6ff'; g.font = `400 31px ${FONT}`; g.textBaseline = 'top';
  wrapLines(g, p.intro, c.width, 2).forEach((l, i) => g.fillText(l, 0, 40 + i * 42));
  return c;
}

function drawSkills(p) {
  const [c, g] = canvasFor(INNER, 0.15);
  label(g, '擅長', 0, 0);
  g.font = `500 26px ${FONT}`; g.textBaseline = 'middle';
  let x = 0; const y = 40, h = 46;
  for (const s of p.skills) {
    const w = g.measureText(s).width + 34;
    if (x + w > c.width) break;                             // 放不下就不畫，不會超出去
    g.beginPath(); g.roundRect(x, y, w, h, h / 2);
    g.fillStyle = 'rgba(255,255,255,0.10)'; g.fill();
    g.fillStyle = '#ffffff'; g.fillText(s, x + 17, y + h / 2 + 1);
    x += w + 10;
  }
  return c;
}

function drawSectionLabel(text) {
  const [c, g] = canvasFor(INNER, 0.06);
  label(g, text, 0, 6);
  return c;
}

function drawTrait(p, t, back) {
  const [c, g] = canvasFor(0.27, 0.2);
  glass(g, c.width, c.height, 20, back ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.07)', back ? accentGrad(g, p, 0, 0, c.width, c.height) : 'rgba(255,255,255,0.28)');
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (!back) {
    g.fillStyle = '#ffffff'; g.font = `800 34px ${FONT}`; g.fillText(t.word, c.width / 2, c.height / 2 - 6);
    // 右下角一個小小的翻頁角（程式畫的三角形）
    g.beginPath(); g.moveTo(c.width - 14, c.height - 38); g.lineTo(c.width - 14, c.height - 14); g.lineTo(c.width - 38, c.height - 14); g.closePath();
    g.fillStyle = accentGrad(g, p, c.width - 38, c.height - 38, 24, 24); g.fill();
  } else {
    g.fillStyle = '#ffffff'; g.font = `400 20px ${FONT}`;
    const lines = wrapLines(g, t.example, c.width - 34, 3);
    const lh = 28, top = c.height / 2 - (lines.length - 1) * lh / 2;
    lines.forEach((l, i) => g.fillText(l, c.width / 2, top + i * lh));
  }
  return c;
}

// 聯絡方式：直接用文字顯示（小標題＋信箱），字太長會自動縮小，不會超出框
function drawContact(p) {
  const [c, g] = canvasFor(0.41, 0.11);
  g.beginPath(); g.roundRect(3, 3, c.width - 6, c.height - 6, 20);
  g.fillStyle = 'rgba(255,255,255,0.08)'; g.fill();
  g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,0.45)'; g.stroke();
  g.textBaseline = 'middle';
  g.fillStyle = 'rgba(255,255,255,0.6)'; g.font = `700 20px ${FONT}`; g.fillText('聯絡方式', 20, 20);
  const text = p.contact || '之後填上信箱';
  let size = 28;
  do { g.font = `600 ${size}px ${FONT}`; size--; } while (g.measureText(text).width > c.width - 36 && size > 12);
  g.fillStyle = p.contact ? '#ffffff' : 'rgba(255,255,255,0.5)';
  g.fillText(text, 20, 50);
  return c;
}

// 按鈕：p 有給的話，用那個人的兩色漸層（左上到右下）；顏色很淺時字改成深色
function drawButton(label, fill, solid, p) {
  const [c, g] = canvasFor(0.41, 0.11);
  g.beginPath(); g.roundRect(3, 3, c.width - 6, c.height - 6, (c.height - 6) / 2);
  g.fillStyle = p ? accentGrad(g, p, 0, 0, c.width, c.height) : fill; g.fill();
  if (!solid) { g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,0.6)'; g.stroke(); }
  const light = p && colorsOf(p).every(isLight);
  g.fillStyle = light ? '#1b1830' : '#ffffff'; g.font = `700 28px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(label, c.width / 2, c.height / 2 + 1);
  return c;
}

// ---------------- 立起來的玻璃介面 ----------------
const root = new THREE.Group();             // 跟著名片走
const stand = new THREE.Group();            // 從名片下緣立起來、稍微往後仰
stand.position.set(0, -CARD_ASPECT * 0.32, 0.02);
stand.rotation.x = 1.2;
root.add(stand);

// 名片上的投影光暈
const glow = (() => {
  const [c, g] = canvasFor(1, 1);
  const grd = g.createRadialGradient(c.width / 2, c.height / 2, 0, c.width / 2, c.height / 2, c.width / 2);
  grd.addColorStop(0, 'rgba(160,230,255,0.5)'); grd.addColorStop(1, 'rgba(160,230,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, c.width, c.height);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.5), new THREE.MeshBasicMaterial({ map: toTexture(c), transparent: true, depthWrite: false, opacity: 0 }));
  m.position.set(0, -CARD_ASPECT * 0.28, 0.003);
  m.renderOrder = 0;                                  // 光暈先畫：玻璃介紹蓋在它上面，按鈕那一排不會被照亮、透出名片
  root.add(m);
  return m;
})();

let items = [];         // 每一片：{ mesh, delay, x, y, z, ... }
let tappables = [];
let traits = [];
let shownAt = 0, hiding = null;

// 把一張畫好的畫布變成一片 3D 玻璃，放在 (x, y, z)；delay＝晚幾秒才立起來（一片接一片出現）
function addPiece(canvas, w, h, x, y, z, delay, order, sharp = false) {
  const mat = new THREE.MeshBasicMaterial({ map: toTexture(canvas, sharp), transparent: true, depthWrite: false, depthTest: false, opacity: 0, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.renderOrder = order;
  stand.add(mesh);
  const it = { mesh, delay, x, y, z, punch: -10 };
  items.push(it);
  return it;
}

// 拿掉目前所有的玻璃片，並釋放記憶體（dispose）
function clearPieces() {
  for (const it of items) {
    stand.remove(it.mesh); it.mesh.material.map.dispose(); it.mesh.material.dispose(); it.mesh.geometry.dispose();
    if (it.back) it.back.dispose();
    if (it.front && it.front !== it.mesh.material.map) it.front.dispose();
  }
  items = []; tappables = []; traits = [];
}

const photoCache = {};
function loadPhoto(src) {
  if (!src) return Promise.resolve(null);
  if (photoCache[src]) return photoCache[src];
  photoCache[src] = new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
  return photoCache[src];
}

// 組出第 index 位成員的整張介面：載入照片 → 畫每一片 → 一片片放好
async function build(index) {
  const p = TEAM[index];
  const photo = await loadPhoto(p.photo);
  clearPieces();
  const left = -PLATE_W / 2 + PAD;                                      // 內容的左邊界
  addPiece(drawBack(p), PLATE_W, PLATE_H, 0, PLATE_H / 2, 0, 0, 1);
  addPiece(drawAvatar(p, photo), 0.3, 0.3, left + 0.15, 1.17, 0.05, 0.10, 3, true);
  addPiece(drawName(p), 0.56, 0.3, left + 0.3 + 0.05 + 0.28, 1.17, 0.035, 0.16, 3);
  addPiece(drawIntro(p), INNER, 0.2, 0, 0.84, 0.03, 0.24, 2);
  addPiece(drawSkills(p), INNER, 0.15, 0, 0.635, 0.03, 0.30, 2);
  addPiece(drawSectionLabel('特質（點一下翻面）'), INNER, 0.06, 0, 0.505, 0.03, 0.34, 2);
  p.traits.slice(0, 3).forEach((t, i) => {
    const it = addPiece(drawTrait(p, t, false), 0.27, 0.2, left + 0.135 + i * (0.27 + 0.0) + i * ((INNER - 0.81) / 2), 0.36, 0.06, 0.38 + i * 0.06, 4);
    it.front = it.mesh.material.map; it.back = toTexture(drawTrait(p, t, true));
    it.flip = 0; it.flipTo = 0;
    it.onTap = () => { it.flipTo = it.flipTo ? 0 : 1; };
    tappables.push(it); traits.push(it);
  });
  const bw = 0.41, gap = INNER - bw * 2;
  const work = addPiece(drawButton('代表作', null, true, p), bw, 0.11, left + bw / 2, 0.13, 0.05, 0.58, 4);
  work.onTap = () => setTimeout(() => { location.href = p.work || WORK_LINK; }, 220);   // 每個人的代表作不一樣
  const chat = addPiece(drawContact(p), bw, 0.11, left + bw + gap + bw / 2, 0.13, 0.05, 0.64, 4);
  chat.onTap = () => {
    if (!p.contact) { toast('聯絡方式還沒填（在 team.js 的 contact 填上）'); return; }
    const done = () => toast('已複製：' + p.contact);
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(p.contact).then(done, () => toast('聯絡方式：' + p.contact));
    else toast('聯絡方式：' + p.contact);
  };
  tappables.push(work, chat);
  shownAt = now();
}

// 預覽模式：桌上那張名片換成這個人的背面
let previewCard = null;
const cardTextures = [];
function showPreviewCard(i) {
  if (!previewCard) return;
  if (!cardTextures[i]) { const t = new THREE.TextureLoader().load(`backs/back${i + 1}.jpg`); t.colorSpace = THREE.SRGBColorSpace; cardTextures[i] = t; }
  previewCard.material.map = cardTextures[i]; previewCard.material.needsUpdate = true;
}

// 切換成員：舊的淡出縮小 → 新的一片一片浮上來
function switchTo(index) {
  if (index === current && items.length) { shownAt = now(); return; }    // 同一位：重播出場
  current = index;
  setActiveChip(index);
  showPreviewCard(index);
  hiding = { start: now(), then: () => build(index) };
  history.replaceState(null, '', `?${PREVIEW ? 'preview&' : ''}p=${index + 1}`);
}

// 每一幀：每片玻璃依照自己的 delay 從平躺慢慢立起來、放大；要收起來時反過來
function update(t) {
  stand.position.z = 0.02 + Math.sin(t * 1.3) * 0.008;              // 輕輕浮著
  let hideK = 0;
  if (hiding) {
    hideK = clamp01((t - hiding.start) / 0.28);
    if (hideK >= 1) { const go = hiding.then; hiding = null; hideK = 0; go(); return; }
  }
  const out = easeIn(hideK);
  glow.material.opacity = 0.9 * easeOut(clamp01((t - shownAt) / 0.5)) * (1 - out);
  for (const it of items) {
    const k = clamp01((t - shownAt - it.delay) / 0.6);
    const e = easeOutBack(k);
    let s = (0.7 + 0.3 * e) * (1 - 0.15 * out);
    const ps = t - it.punch;                                          // 按下去：縮一下再彈回來
    if (ps < 0.3) s *= 1 - 0.08 * Math.sin(Math.PI * ps / 0.3);
    it.mesh.scale.setScalar(s);
    it.mesh.position.set(it.x, it.y - 0.08 * (1 - e), it.z * e);
    it.mesh.material.opacity = easeOut(k) * (1 - out);
    if (it.flipTo !== undefined) {                                    // 特質卡翻面：前半轉到側面、換內容、後半轉回正面
      it.flip += Math.sign(it.flipTo - it.flip) * Math.min(Math.abs(it.flipTo - it.flip), 1 / 60 / 0.5);
      const f = easeInOut(it.flip);
      const showBack = f >= 0.5;
      it.mesh.material.map = showBack ? it.back : it.front;
      it.mesh.rotation.y = showBack ? (f - 1) * Math.PI : f * Math.PI;
    }
  }
}

// ---------------- 點擊（射線打到哪一片） ----------------
const ray = new THREE.Raycaster();
// 點擊 3D 物件的方法：從鏡頭往手指的位置射一條「射線」（Raycaster），看它先打到哪一片
// 按下和放開距離很近才算點擊，避免轉動鏡頭時誤觸
function bindTap(renderer, camera) {
  let downAt = null;
  const el = renderer.domElement;
  addEventListener('pointerdown', e => { downAt = [e.clientX, e.clientY]; });
  addEventListener('pointerup', e => {
    if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 10) return;   // 拖曳不算點
    if (e.target.closest && e.target.closest('#bar, #start')) return;
    const r = el.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    const hit = ray.intersectObjects(tappables.map(i => i.mesh), false)[0];
    if (!hit) return;
    const it = tappables.find(i => i.mesh === hit.object);
    if (it && it.mesh.material.opacity > 0.5) { it.punch = now(); it.onTap(); }
  });
}

// ---------------- 上方的成員按鈕 ----------------
const bar = document.getElementById('bar');
function buildBar() {
  bar.innerHTML = '';
  TEAM.forEach((p, i) => {
    const chip = document.createElement('div'); chip.className = 'chip'; chip.dataset.index = i;
    const b = document.createElement('button'); b.className = 'member';
    b.setAttribute('aria-label', p.name);
    b.style.setProperty('--accent', p.accent);
    b.innerHTML = portraitSVG(colorsOf(p), stopsOf(p));                            // 先畫一個簡單的人像
    loadPhoto(p.photo).then(img => {                                 // 照片真的找得到，才換成照片
      if (!img) return;
      b.innerHTML = ''; b.classList.add('has-photo'); b.style.backgroundImage = `url(${p.photo})`;
      const zoom = Math.max(1, p.photoZoom || 1) * 100;               // 上方圓形按鈕也照同樣的放大和位置
      b.style.backgroundSize = img.height >= img.width ? `${zoom}% auto` : `auto ${zoom}%`;
      b.style.backgroundPosition = `${50 + 50 * (p.photoX || 0)}% ${50 + 50 * (p.photoY || 0)}%`;
    });
    b.onclick = () => { if (arMode && !locked) lockOn(i); else switchTo(i); };
    const l = document.createElement('label'); l.textContent = p.name;
    chip.append(b, l); bar.appendChild(chip);
  });
  bar.classList.remove('hidden');
  setActiveChip(current);
}
// 頭像預設圖：成員代表色的底＋白色的頭和肩膀（用程式畫，不用文字符號）
function portraitSVG(colors, stops) {
  const id = 'g' + colors.join('').replace(/#/g, '');
  const stopTags = colors.map((c, i) => `<stop offset="${stops[i]}" stop-color="${c}"/>`).join('');
  return `<svg viewBox="0 0 60 60" aria-hidden="true">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">${stopTags}</linearGradient></defs>
    <circle cx="30" cy="30" r="30" fill="url(#${id})"/>
    <circle cx="30" cy="24" r="10" fill="rgba(255,255,255,.92)"/>
    <path d="M12 54c2-11 9-16 18-16s16 5 18 16a30 30 0 0 1-36 0z" fill="rgba(255,255,255,.92)"/>
  </svg>`;
}
function setActiveChip(i) { bar.querySelectorAll('.chip').forEach(c => c.classList.toggle('active', Number(c.dataset.index) === i)); }

let toastTimer = null;
// 畫面下方跳出一小段提示文字（例如「已複製」），過一下自動消失
function toast(text) {
  const el = document.getElementById('toast');
  el.textContent = text; el.classList.remove('hidden');
  requestAnimationFrame(() => el.classList.add('show'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.classList.add('hidden'), 320); }, 2200);
}

// 開始畫面：看得出是誰的名片
document.getElementById('who').innerHTML = '把手機鏡頭對準名片背面（有照片的那一面），<br>掃到誰的名片，就會浮出誰的介紹。';
document.getElementById('btnPreview').href = `?preview&p=${current + 1}`;

// ---------------- 「回到正面」按鈕（像地圖的「回到目前位置」） ----------------
//   轉了視角、翻了特質卡、不知道怎麼回到一開始的樣子時，右下角會浮出這顆按鈕
//   按下去：鏡頭慢慢轉回正面、翻過的卡片翻回來、介紹重新一片一片浮上來
const HOME_TARGET = new THREE.Vector3(0, 0, 0.62);
const HOME_POS = new THREE.Vector3();                     // 一開始的鏡頭位置（越近介紹越大）
function fitHome() {                                      // 電腦螢幕：靠近一點讓名片大；手機直立：退後一點，名片左右不會被切掉
  const far = innerWidth / innerHeight >= 0.8 ? 1.1 : 1.32;
  HOME_POS.set(0, -1.76 * far, 0.61 * far).add(HOME_TARGET);
}
fitHome();
let previewCam = null, recenter = null;
const homeBtn = document.getElementById('home');

function drifted() {
  if (traits.some(t => t.flipTo)) return true;
  if (previewCam) {
    const { camera, controls } = previewCam;
    return camera.position.distanceTo(HOME_POS) > 0.25 || controls.target.distanceTo(HOME_TARGET) > 0.1;
  }
  return false;
}
function checkDrift() { homeBtn.classList.toggle('show', !recenter && !hiding && items.length > 0 && drifted()); }

function goHome() {
  traits.forEach(t => { t.flipTo = 0; });
  if (previewCam) recenter = { start: now(), pos: previewCam.camera.position.clone(), target: previewCam.controls.target.clone() };
  shownAt = now();                                                   // 介紹重新浮上來一次
}
function stepRecenter(t) {
  if (!recenter || !previewCam) return;
  const k = clamp01((t - recenter.start) / 0.7), e = easeInOut(k);
  previewCam.camera.position.lerpVectors(recenter.pos, HOME_POS, e);
  previewCam.controls.target.lerpVectors(recenter.target, HOME_TARGET, e);
  if (k >= 1) recenter = null;
}
homeBtn.onclick = goHome;

// ---------------- 3D 檢視器（預覽模式、掃到名片之後都用這個） ----------------
//   介紹固定在螢幕中間，不會跟著手晃：一隻手指拖曳＝旋轉，兩隻手指捏開＝放大
//   掃到名片時：從遠處慢慢飛近（有緩動），背後的相機畫面慢慢變暗
let viewer = null, viewerOn = false;
async function openViewer(overCamera) {
  if (!viewer) {
    const { OrbitControls } = await import('three/addons/controls/OrbitControls.js');
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: overCamera });
    renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    renderer.setSize(innerWidth, innerHeight);
    renderer.domElement.id = 'viewer';
    document.body.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    if (!overCamera) scene.background = new THREE.Color(0x0b0820);
    const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.01, 50);
    camera.up.set(0, 0, 1);
    camera.position.copy(HOME_POS);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(HOME_TARGET);
    controls.enableDamping = true;
    controls.enablePan = false;                     // 不能拖走，只能轉和放大縮小
    controls.minDistance = 1.2;                     // 放大最多到這麼近
    controls.maxDistance = 5.5;                     // 縮小最多到這麼遠
    controls.update();
    previewCam = { camera, controls };

    previewCard = new THREE.Mesh(new THREE.PlaneGeometry(1, CARD_ASPECT), new THREE.MeshBasicMaterial());
    scene.add(previewCard);                         // 桌上那張是這個人的名片背面
    if (!overCamera) {
      const table = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.MeshBasicMaterial({ color: 0x14102e }));
      table.position.z = -0.01; scene.add(table);
    }
    scene.add(root);

    addEventListener('resize', () => { fitHome(); renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
    bindTap(renderer, camera);
    renderer.setAnimationLoop(() => {
      if (!viewerOn) return;                        // 收起來時不畫，省電
      const t = now(); stepRecenter(t); controls.update(); update(t); checkDrift(); renderer.render(scene, camera);
    });
    viewer = { renderer, camera, controls };
  }
  viewerOn = true;
  showPreviewCard(current);
  build(current);
  // 從遠一點的地方飛近（用「回到正面」同一套緩動）
  viewer.controls.target.copy(HOME_TARGET);
  recenter = { start: now(), pos: HOME_POS.clone().multiplyScalar(1.9), target: HOME_TARGET.clone() };
  viewer.camera.position.copy(recenter.pos);
  requestAnimationFrame(() => viewer.renderer.domElement.classList.add('on'));
  document.getElementById('preview-tip').classList.remove('hidden');
}
function closeViewer() {
  if (!viewer) return;
  viewer.renderer.domElement.classList.remove('on');
  document.getElementById('preview-tip').classList.add('hidden');
  homeBtn.classList.remove('show');
  setTimeout(() => { if (!viewer.renderer.domElement.classList.contains('on')) viewerOn = false; }, 450);
}

// ---------------- 預覽模式（不用相機） ----------------
async function startPreview() {
  document.getElementById('start').classList.add('hidden');
  buildBar();
  await openViewer(false);
}

// ---------------- AR 模式（相機只用來「認人」） ----------------
//   掃到誰的名片背面 → 相機停在那一刻、畫面變暗 → 那個人的介紹出現在螢幕中間，可以轉、可以放大
//   按「再掃一張」→ 介紹淡出，回到相機繼續掃
let arMode = false, locked = false, mindarRef = null;
const dim = document.getElementById('dim');
const rescan = document.getElementById('rescan');
const scanEl = document.getElementById('scan');

// 相機認到第 i 位成員的名片：打開 3D 介面並長出那位成員的內容
function lockOn(i) {
  if (locked) return;
  locked = true;
  if (mindarRef) mindarRef.controller.stopProcessVideo();   // 停止辨識（相機畫面繼續），介紹就不會一直重來
  current = i; setActiveChip(i);
  history.replaceState(null, '', `?p=${i + 1}`);
  scanEl.classList.add('hidden');
  dim.classList.add('on');
  rescan.classList.add('show');
  openViewer(true);
}
function unlock() {
  locked = false;
  closeViewer();
  dim.classList.remove('on');
  rescan.classList.remove('show');
  scanEl.classList.remove('hidden');
  if (mindarRef) mindarRef.controller.processVideo(mindarRef.video);   // 重新開始辨識
}
rescan.onclick = unlock;

// 開得比較快：
//   1. 還在開始畫面時，就先在背景下載 AR 程式和辨識檔（按下去時大多已經載好了）
//   2. 按下「我有名片」的同時就先跟手機要相機權限（不用等程式載完才跳出詢問）
let arLoad = null;
function preloadAR() {
  if (!arLoad) {
    arLoad = import('../vendor/mindar/mindar-image-three.prod.js');
    fetch('backs/backs.mind').catch(() => {});               // 先放進瀏覽器的快取
  }
  return arLoad;
}
if (!PREVIEW) setTimeout(() => preloadAR().catch(() => { arLoad = null; }), 600);   // 畫面先出來，0.6 秒後開始在背景下載

async function startAR() {
  const btn = document.getElementById('btnCamera');
  const label = btn.querySelector('small') || btn;
  btn.disabled = true; label.textContent = '啟動相機中…';
  // 先要相機權限（和下載程式同時進行）；拿到之後先關掉，等一下 AR 自己再開，就不會再問一次
  const ask = navigator.mediaDevices && navigator.mediaDevices.getUserMedia
    ? navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(s => s.getTracks().forEach(t => t.stop())).catch(() => {})
    : Promise.resolve();
  try {
    const [{ MindARThree }] = await Promise.all([preloadAR(), ask]);
    const mindar = new MindARThree({
      container: document.getElementById('ar'),
      imageTargetSrc: 'backs/backs.mind',             // 四張名片背面的照片（第 1～4 個 = 1～4 號成員）
      uiLoading: 'no', uiScanning: 'no', uiError: 'no',
      warmupTolerance: 2,                             // 連續認到 2 次就算數（比較快對到）
    });
    TEAM.forEach((p, i) => { mindar.addAnchor(i).onTargetFound = () => lockOn(i); });
    await mindar.start();
    mindarRef = mindar; arMode = true;
    document.getElementById('start').classList.add('hidden');
    scanEl.classList.remove('hidden');
    buildBar();                                       // 掃不到時，也可以直接點上面的頭像看介紹
  } catch (e) {
    console.error(e);
    btn.disabled = false; label.textContent = '開啟相機，掃描名片'; arLoad = null;
    toast('相機打不開：請允許使用相機，並用 Safari（iPhone）或 Chrome（Android）開啟。');
  }
}

document.getElementById('btnCamera').onclick = startAR;
if (PREVIEW) startPreview();
