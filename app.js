// 實像媒體 AR 名片
//   手機掃名片正面 → 角色從名片上浮出來（全息投影）
//   上方一排圓形按鈕：START（重播出場）＋ 每個角色一顆，點了就切換
//   ?preview：不用相機，直接在畫面上看效果（電腦也能看）
// 【給初學者】這個檔案用 Three.js 做 3D：
//   scene（場景）＝放東西的空間；camera（鏡頭）＝從哪裡看；renderer（渲染器）＝把畫面畫到網頁上
//   Mesh（網格）＝「形狀 Geometry」＋「材質 Material」，例如一張平面貼上角色圖片
//   Group（群組）＝把很多東西綁在一起，移動群組就一起移動
//   import ... from 'three'：index.html 的 importmap 告訴瀏覽器 'three' 要去哪裡下載
import * as THREE from 'three';

// ---------------- 角色資料（換角色：改這裡、把圖放進 assets/） ----------------
// const＝宣告之後不能再指定成別的東西（但陣列裡面的內容還是可以改）；let 可以重新指定；舊寫法 var 兩個都行
const CHARACTERS = [
  { id: 'char1', name: '你', role: '實像媒體・新進編輯', text: '剛到實像媒體報到的新人。\n桌上那顆紅色按鈕，按下去就是流量。', image: 'assets/char1.png' },
  { id: 'char2', name: '李蔓緹', role: '實像媒體・主編', text: '你的上司。\n她只在乎一個數字：點閱。', image: 'assets/char2.png' },
  { id: 'char3', name: '老闆', role: '實像媒體・老闆', text: '他看的不是新聞，\n是報表上的數字。', image: 'assets/char3.png' },
];

const CARD_ASPECT = 591 / 1063;          // 名片（辨識圖）的高 ÷ 寬
const CHAR_HEIGHT = 1.0;                  // 角色高度（名片寬度＝1）
// 0x7fe9ff 是十六進位的顏色碼，跟 CSS 的 #7fe9ff 一樣（淡藍色）
const TINT = new THREE.Color(0x7fe9ff);   // 全息的顏色

// 讀網址後面的參數：例如 index.html?preview&c=2 → params.has('preview') 是 true、params.get('c') 是 '2'
const params = new URLSearchParams(location.search);
// location.search＝網址「?」後面那一段；URLSearchParams 幫我們把它拆開來讀
const PREVIEW = params.has('preview');

// ---------------- 緩動 ----------------
// 箭頭函式 t => ...：輸入 0～1 的進度 t，回傳加上緩動後的進度（剛開始快、最後慢慢停之類）
const easeOut = t => 1 - Math.pow(1 - t, 3);
const easeIn = t => t * t * t;
// 前半段（t < 0.5）慢慢加速、後半段慢慢減速：頭尾都溫和
const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
// 把數字卡在 0～1 之間：小於 0 變 0、大於 1 變 1
const clamp01 = t => Math.min(1, Math.max(0, t));

// ---------------- 小工具：貼圖 ----------------
// 在一張小畫布上畫「中間亮、外面透明」的圓形漸層，當成發光、粒子的貼圖
// 參數後面的 = '...' 是「預設值」：呼叫時沒給就用它
function radialTexture(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') {
  // HTML 對照：用程式做一個 <canvas width="128" height="128">，但不放進網頁，只拿來畫貼圖給 3D 場景用
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  // 放射狀漸層：從圓心 (64,64) 半徑 0，擴到半徑 64；addColorStop(0, 中心色)、(1, 外圈色)
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, inner); grd.addColorStop(1, outer);
  // 再下一行把畫好的 2D 畫布變成 3D 用的「貼圖」；colorSpace 設成 sRGB，顏色才會跟網頁上看到的一樣
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// 角色旁邊的資料卡（像全息面板）
// 把角色的名字、職稱、介紹文字畫在畫布上，變成角色旁邊那張資訊卡的貼圖
function infoTexture(ch) {
  const c = document.createElement('canvas'); c.width = 640; c.height = 400;
  const g = c.getContext('2d');
  const r = 28;
  // roundRect 畫一個圓角長方形（x, y, 寬, 高, 圓角半徑），下面 fill 填色、stroke 描邊
  g.beginPath(); g.roundRect(8, 8, 624, 384, r);
  g.fillStyle = 'rgba(12, 18, 48, 0.78)'; g.fill();
  g.lineWidth = 4; g.strokeStyle = 'rgba(127, 233, 255, 0.95)'; g.stroke();
  g.fillStyle = 'rgba(229, 40, 60, 1)'; g.fillRect(36, 44, 10, 64);
  g.fillStyle = '#ffffff'; g.font = '900 60px "Noto Sans TC", "PingFang TC", sans-serif'; g.textBaseline = 'top';
  g.fillText(ch.name, 64, 40);
  g.fillStyle = '#ffd24a'; g.font = '700 30px "Noto Sans TC", "PingFang TC", sans-serif';
  g.fillText(ch.role, 64, 118);
  g.fillStyle = 'rgba(127,233,255,0.5)'; g.fillRect(36, 172, 568, 3);
  g.fillStyle = '#e8f8ff'; g.font = '500 30px "Noto Sans TC", "PingFang TC", sans-serif';
  // canvas 不會自己換行：用 split('\n') 把介紹切成一行一行，每行往下 48 像素
  ch.text.split('\n').forEach((line, i) => g.fillText(line, 40, 196 + i * 48));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------------- 全息角色的材質 ----------------
// 全息投影材質（ShaderMaterial）：用 GPU 小程式（shader）畫出掃描線、閃爍、從下往上「長出來」的效果
// uniforms＝從 JavaScript 傳給 shader 的變數，例如 reveal（出現了多少，0～1）
function hologramMaterial(map) {
  return new THREE.ShaderMaterial({
    // transparent＝可以半透明；depthTest: false＝不管前面有沒有東西都畫；DoubleSide＝正反兩面都看得到
    transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide,   // 永遠畫在最上面，不會被名片擋住
    uniforms: {
      // 下面兩段：反引號 `...` 是「樣板字串」，可以跨很多行；裡面是 GLSL（顯示卡的程式語言），不是 JavaScript
      // vertexShader 決定每個頂點在畫面上的位置，fragmentShader 決定每個像素是什麼顏色
      map: { value: map }, time: { value: 0 }, reveal: { value: 0 }, opacity: { value: 1 },
      tint: { value: TINT }, texel: { value: new THREE.Vector2(1 / 512, 1 / 1400) }, glitch: { value: 0 },
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform sampler2D map; uniform float time, reveal, opacity, glitch; uniform vec3 tint; uniform vec2 texel;
      varying vec2 vUv;
      void main(){
        vec2 uv = vUv;
        uv.x += glitch * 0.012 * sin(uv.y * 80.0 + time * 40.0);              // 偶爾的訊號干擾
        vec4 t = texture2D(map, uv);
        float n = 0.0;                                                        // 外框光：周圍有沒有角色
        for (int i = 0; i < 8; i++) { float a = float(i) * 0.7854; n += texture2D(map, uv + vec2(cos(a), sin(a)) * texel * 7.0).a; }
        n /= 8.0;
        float rim = clamp(n - t.a, 0.0, 1.0);
        float below = 1.0 - smoothstep(reveal - 0.004, reveal + 0.004, uv.y);  // 由下往上出現
        float edge = (1.0 - smoothstep(0.0, 0.025, abs(uv.y - reveal))) * step(0.02, max(n, t.a)) * step(0.001, reveal) * step(reveal, 0.999);
        float scan = 0.88 + 0.12 * sin(uv.y * 700.0 - time * 6.0);              // 細掃描線
        float band = exp(-pow((fract(uv.y * 0.8 - time * 0.22) - 0.5) * 14.0, 2.0)); // 往上跑的亮帶
        vec3 col = mix(t.rgb, tint, 0.3) * scan + tint * band * 0.35;
        float a = t.a * 0.9;
        float glow = rim * 1.1;
        float outA = clamp(a + glow * 0.8, 0.0, 1.0) * below + edge;
        vec3 outC = (col * a + tint * (glow + edge * 2.0)) / max(a + glow + edge, 0.001);
        gl_FragColor = vec4(outC, outA * opacity);
        if (gl_FragColor.a < 0.01) discard;
      }`,
  });
}

// 光柱：底部亮、往上淡掉，有直條紋
// 光柱材質：越往上越透明的藍色光
function beamMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    // 上一行的 blending: AdditiveBlending＝顏色「加上去」，疊越多越亮，適合光、發光粒子
    uniforms: { time: { value: 0 }, strength: { value: 0 }, tint: { value: TINT } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform float time, strength; uniform vec3 tint; varying vec2 vUv;
      void main(){
        float fade = pow(1.0 - vUv.y, 2.2);
        float stripes = 0.6 + 0.4 * sin(vUv.x * 120.0 + time * 2.0);
        gl_FragColor = vec4(tint, fade * stripes * 0.32 * strength);
      }`,
  });
}

// ---------------- 建立全息投影（放在名片上） ----------------
// 組出整個全息投影：發光底座、兩個圓環、光柱、往上飄的粒子、掃描環、三個角色和資訊卡
function buildHologram() {
  // root 是整個全息投影的「最外層箱子」：AR 追蹤到名片時，只要移動 root，裡面所有東西就一起跟著動
  const root = new THREE.Group();                 // 名片座標：名片在 XY 平面，Z 是往名片外面
  // 再下一行的 TextureLoader 負責從網址下載圖片變成貼圖；下載需要時間，所以下面用「下載完再做」的回呼函式
  const pivot = new THREE.Group(); root.add(pivot); // 繞名片法線轉，讓角色一直面向鏡頭
  const loader = new THREE.TextureLoader();

  // 底座：發光的圓盤＋兩圈光環
  // Mesh＝形狀＋材質：這裡是「圓形（半徑 0.34、64 邊）」貼上「中間亮的藍色漸層」
  const glowTex = radialTexture('rgba(127,233,255,0.9)', 'rgba(127,233,255,0)');
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.34, 64),
    new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  // z 稍微抬高一點點（0.002），避免跟名片完全貼在同一個平面上閃爍（叫 z-fighting）
  disc.position.z = 0.002; root.add(disc);
  const ringMat = new THREE.MeshBasicMaterial({ color: TINT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const ring1 = new THREE.Mesh(new THREE.RingGeometry(0.27, 0.285, 96), ringMat); ring1.position.z = 0.004; root.add(ring1);
  // 第二圈只畫 1.6π（約 290 度），留一個缺口，轉起來才看得出在轉；.clone() 複製一份材質，兩圈的透明度才能分開調
  const ring2 = new THREE.Mesh(new THREE.RingGeometry(0.31, 0.318, 96, 1, 0, Math.PI * 1.6), ringMat.clone()); ring2.position.z = 0.004; root.add(ring2);

  // 光柱（沿著 Z 往上）
  // 圓柱（上半徑、下半徑、高度、邊數、段數、不要上下蓋子）：下面寬上面窄的光柱
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.29, CHAR_HEIGHT * 1.15, 64, 1, true), beamMaterial());
  // 圓柱預設是直立在 Y 軸上；轉 90 度（π/2）讓它沿著 Z 軸，也就是從名片往外長
  beam.rotation.x = Math.PI / 2; beam.position.z = CHAR_HEIGHT * 0.575; root.add(beam);

  // 往上飄的光點
  // Float32Array＝專門裝小數的陣列，顯示卡讀得快；每個光點要 x、y、z 三個數，所以長度是 N * 3
  const N = 90, pos = new Float32Array(N * 3), speed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    // 隨機一個角度 a 和距離 r，再用 cos/sin 換成 x、y：光點就會散在一個圓裡
    const a = Math.random() * Math.PI * 2, r = 0.05 + Math.random() * 0.24;
    pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = Math.sin(a) * r; pos[i * 3 + 2] = Math.random() * CHAR_HEIGHT * 1.2;
    speed[i] = 0.08 + Math.random() * 0.2;
  }
  // 把位置陣列交給形狀；BufferAttribute(pos, 3) 表示「每 3 個數字是一個點」
  const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pMat = new THREE.PointsMaterial({ map: radialTexture(), color: TINT, size: 0.025, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
  const points = new THREE.Points(pGeo, pMat); root.add(points);

  // 掃描環：角色出現時，一圈光從下往上掃
  const scanRing = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.235, 96),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, opacity: 0 }));
  root.add(scanRing);

  // 角色（每個角色一片，站在名片上：先轉 90° 讓角色的「上」＝名片外面）
  // 角色圖是直的（上下在 Y 軸），但名片平放時「往上」是 Z 軸，所以整組轉 90 度站起來
  const stand = new THREE.Group(); stand.rotation.x = Math.PI / 2; pivot.add(stand);   // 方向每一格由 orient() 決定
  // 每個角色做一組：一片角色圖（mesh）、它的材質（mat）、旁邊的資料卡（info），最後回傳這三個
  const chars = CHARACTERS.map(ch => {
    // 圖片下載完才知道真正的寬高，這時才把平面調成正確比例（圖片不變形）
    const tex = loader.load(ch.image, t => {
      t.colorSpace = THREE.SRGBColorSpace;
      const aspect = t.image.width / t.image.height;
      mesh.scale.set(CHAR_HEIGHT * aspect, CHAR_HEIGHT, 1);
      mat.uniforms.texel.value.set(1 / t.image.width, 1 / t.image.height);
    });
    const mat = hologramMaterial(tex);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    // 平面預設中心在原點；往上移 0.5，原點就變成腳底，放大縮小時腳都踩在名片上
    mesh.geometry.translate(0, 0.5, 0);          // 腳底在原點
    // 一開始先藏起來，選到這個角色時才出現
    mesh.visible = false;
    // renderOrder 越大越晚畫、蓋在越上面；資料卡是 11，所以會蓋在角色上
    mesh.renderOrder = 10;
    stand.add(mesh);
    // 資料卡：浮在角色右邊
    const info = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.25),
      new THREE.MeshBasicMaterial({ map: infoTexture(ch), transparent: true, depthWrite: false, depthTest: false, opacity: 0, side: THREE.DoubleSide }));
    info.renderOrder = 11;
    // 注意：這一行最後的 info.visible = false 是寫在註解裡的，不會執行；資料卡靠 opacity: 0 先藏起來
    info.position.set(0.36, 0.86, 0.04); info.rotation.y = -0.3;   // 靠近角色，手機直拿也看得到 info.visible = false;
    stand.add(info);
    return { mesh, mat, info };
  });

  // 回傳一個物件把所有零件交出去；{ root, pivot } 是 { root: root, pivot: pivot } 的簡寫，動畫程式之後就拿這些來動
  return { root, pivot, stand, disc, ring1, ring2, beam, points, pMat, speed, scanRing, chars };
}

// ---------------- 窗戶傳送門：名片變成一扇窗，裡面是凹進去的深夜編輯部 ----------------
//   做法：名片後面放一個凹進去的盒子（背景牆＋四面牆），三個角色排在不同深度（近的晃得多、遠的晃得少＝有深度）
//   名片框框外面放一圈「看不見、但會擋東西」的牆，所以只能從框框裡看到盒子裡面
//   紅色按鈕故意凸出名片一點，像要跳出來
const PORTAL_DEPTH = 0.42;
// 窗戶傳送門的原理：
//   occluder（遮擋板）只寫深度、不畫顏色 → 窗戶外面的盒子被「隱形的牆」擋住，看起來就像名片上挖了一個洞
//   洞裡面是一個往內凹的盒子（BackSide＝只畫盒子內側），放背景圖、人物和紅色按鈕
function buildPortal() {
  const group = new THREE.Group();
  const loader = new THREE.TextureLoader();
  const W = 0.94, H = CARD_ASPECT * 0.9;                          // 窗戶大小（比名片小一圈）

  // 看不見的遮罩：一大片中間挖一個窗戶的牆（只寫深度，不畫顏色）
  const outer = new THREE.Shape();
  outer.moveTo(-4, -4); outer.lineTo(4, -4); outer.lineTo(4, 4); outer.lineTo(-4, 4); outer.lineTo(-4, -4);
  const hole = new THREE.Path();
  hole.moveTo(-W / 2, -H / 2); hole.lineTo(W / 2, -H / 2); hole.lineTo(W / 2, H / 2); hole.lineTo(-W / 2, H / 2); hole.lineTo(-W / 2, -H / 2);
  outer.holes.push(hole);
  const occluderMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true });
  const occluder = new THREE.Mesh(new THREE.ShapeGeometry(outer), occluderMat);
  occluder.renderOrder = -1; group.add(occluder);

  // 盒子裡面（只看得到內側）：四面牆由深到淺的顏色，越裡面越暗
  const inside = new THREE.Group(); group.add(inside);
  const wallMat = c => new THREE.MeshBasicMaterial({ color: c, side: THREE.BackSide });
  const box = new THREE.Mesh(new THREE.BoxGeometry(W, H, PORTAL_DEPTH),
    [wallMat(0x1a1440), wallMat(0x1a1440), wallMat(0x231a52), wallMat(0x120e2e), wallMat(0x000000), wallMat(0x0b0820)]);
  box.position.z = -PORTAL_DEPTH / 2; inside.add(box);
  // 背景牆：深夜編輯部（保持比例填滿）
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.999, H * 0.999), new THREE.MeshBasicMaterial({ color: 0x8a86b8 }));
  back.position.z = -PORTAL_DEPTH + 0.002; inside.add(back);
  loader.load('site/img/office.jpg', t => {
    t.colorSpace = THREE.SRGBColorSpace;
    const ta = t.image.width / t.image.height, wa = W / H;
    if (ta > wa) { t.repeat.set(wa / ta, 1); t.offset.set((1 - wa / ta) / 2, 0); } else { t.repeat.set(1, ta / wa); t.offset.set(0, (1 - ta / wa) / 2); }
    back.material.map = t; back.material.needsUpdate = true;
  });

  // 三個角色站在不同深度（遠的比較大，透視之後看起來差不多）
  const layout = [
    { img: 'assets/char3.png', x: 0.28, z: -0.3, h: 0.5 },
    { img: 'assets/char2.png', x: -0.27, z: -0.2, h: 0.44 },
    { img: 'assets/char1.png', x: 0.02, z: -0.1, h: 0.4 },
  ];
  const people = layout.map(l => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.05, depthWrite: true }));
    m.geometry.translate(0, 0.5, 0);
    loader.load(l.img, t => { t.colorSpace = THREE.SRGBColorSpace; m.material.map = t; m.material.needsUpdate = true; m.scale.set(l.h * t.image.width / t.image.height, l.h, 1); });
    m.scale.set(l.h * 0.4, l.h, 1);
    m.userData = l;
    inside.add(m);
    return m;
  });

  // 凸出來的紅色按鈕（在名片前面）
  const button = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.05, depthTest: false }));
  button.renderOrder = 20;
  loader.load('site/img/red_button.png', t => { t.colorSpace = THREE.SRGBColorSpace; button.material.map = t; button.material.needsUpdate = true; const s = 0.2; button.scale.set(s * t.image.width / t.image.height, s, 1); });
  group.add(button);

  // 窗框：一圈細細的金色邊（從角落慢慢畫出來）
  const frameMat = new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0, depthTest: false });
  const t2 = 0.012, frame = new THREE.Group();
  [[0, H / 2, W + t2, t2], [0, -H / 2, W + t2, t2], [W / 2, 0, t2, H], [-W / 2, 0, t2, H]].forEach(([x, y, w, h]) => {
    const bar = new THREE.Mesh(new THREE.PlaneGeometry(w, h), frameMat); bar.position.set(x, y, 0.003); bar.renderOrder = 19; frame.add(bar);
  });
  group.add(frame);

  group.visible = false;
  return { group, inside, people, button, frameMat, occluder, W, H };
}

// ---------------- 動畫狀態：出場、切換 ----------------
const holo = buildHologram();
const portal = buildPortal();
holo.root.add(portal.group);
// 【狀態】下面這些 let 變數記錄「現在在做什麼」，每一幀的 update() 依照它們決定畫面
let mode = 'holo';             // 'holo'＝全息投影的角色；'portal'＝窗戶傳送門
let portalLevel = 0, portalTarget = 0;
let current = Math.min(CHARACTERS.length - 1, Math.max(0, (parseInt(params.get('c'), 10) || 1) - 1));   // 網址 ?c=2 直接打開第 2 個角色（角色 QR Code 用）
let phase = 'idle';            // idle → intro（底座、光柱、角色出現）→ shown；切換：out → in
let phaseStart = 0;
let next = 0;
let baseLevel = 0;             // 底座／光柱的亮度 0~1
let glitchUntil = 0;

function now() { return performance.now() / 1000; }
// 重播出場：從 intro 階段開始（底座亮起 → 光柱 → 角色掃描出現）
function playIntro(index = current) {
  if (mode === 'portal') { openPortal(); return; }
  next = index; current = index; phase = 'intro'; phaseStart = now(); showOnly(current); setActiveChip(current);
}
function openPortal() {
  mode = 'portal'; portalTarget = 1; portalLevel = Math.min(portalLevel, 0.02); setActiveChip('portal');
  if (window.__setCardVisible) window.__setCardVisible(false);
  const v = portalView(); flyTo(v.pos, v.target);          // 鏡頭慢慢轉到正對窗戶的視角
}
function closePortal() {
  portalTarget = 0;
  if (window.__setCardVisible) window.__setCardVisible(true);
}
// 換角色：先讓目前的角色淡出（out），做完再讓新角色出現（in）
function switchTo(index) {
  if (mode === 'portal') { closePortal(); mode = 'holo'; current = index; phase = 'intro'; phaseStart = now(); next = index; showOnly(index); setActiveChip(index); return; }
  if (phase === 'idle') { playIntro(index); return; }
  if (index === current && phase === 'shown') { phase = 'in'; phaseStart = now(); return; }   // 同一個：重新投影一次
  next = index; phase = 'out'; phaseStart = now(); setActiveChip(index);
}
// ---------------- 「回到正面」按鈕（像地圖的「回到目前位置」） ----------------
//   轉了視角或打開了窗戶之後，右下角浮出這顆按鈕；按下去：鏡頭慢慢轉回正面、窗戶關上、角色重新投影
// HTML 對照：抓到 index.html 裡 id="home" 的按鈕，跟 CSS 的 #home 指到同一個
const homeBtn = document.getElementById('home');
let previewCam = null, recenter = null, homePos = null, homeTarget = null;
// 鏡頭被手指轉離原本的角度太多 → 顯示「回到正面」按鈕
function drifted() {
  if (mode === 'portal') return true;
  if (previewCam) return previewCam.camera.position.distanceTo(homePos) > 0.25 || previewCam.controls.target.distanceTo(homeTarget) > 0.1;
  return false;
}
function checkDrift() { if (homeBtn) homeBtn.classList.toggle('show', !recenter && drifted()); }
function goHome() {
  switchTo(current);                                                   // 窗戶開著就關上；角色重新投影一次
  flyTo(homePos, homeTarget);
}
function stepRecenter(t) {
  if (!recenter || !previewCam) return;
  const k = clamp01((t - recenter.start) / 0.7), e = easeInOut(k);
  previewCam.camera.position.lerpVectors(recenter.pos, recenter.toPos || homePos, e);
  previewCam.controls.target.lerpVectors(recenter.target, recenter.toTarget || homeTarget, e);
  if (k >= 1) recenter = null;
}
if (homeBtn) homeBtn.onclick = goHome;

function showOnly(i) { holo.chars.forEach((c, k) => { c.mesh.visible = k === i; c.info.visible = k === i; }); }

function updatePortal(t, dt) {
  // 打開／關上：盒子從很深的地方推上來、窗框亮起來（有緩動）
  portalLevel += (portalTarget - portalLevel) * Math.min(1, dt * 3.2);
  if (portalTarget === 0 && portalLevel < 0.01) { portal.group.visible = false; return; }
  portal.group.visible = true;
  const k = easeInOut(clamp01(portalLevel));
  portal.inside.position.z = -0.6 * (1 - k);
  portal.frameMat.opacity = k;
  portal.people.forEach((p, i) => {
    const l = p.userData;
    const rise = easeOut(clamp01((portalLevel - 0.25 - i * 0.12) / 0.5));
    p.position.set(l.x, -portal.H / 2 - 0.02 + 0.03 * (1 - rise) * -1, l.z);
    p.position.y = -portal.H / 2 - 0.35 * (1 - rise) + 0.006 * Math.sin(t * 1.3 + i);
  });
  const pop = easeOut(clamp01((portalLevel - 0.6) / 0.4));
  portal.button.position.set(portal.W / 2 - 0.08, -portal.H / 2 + 0.05, 0.02 + 0.06 * pop + 0.008 * Math.sin(t * 2.2));
  portal.button.material.opacity = pop;
  portal.button.material.transparent = true;
}

// 每一幀更新全息投影：依照 phase 算出角色出現的程度、底座亮度、粒子位置、掃描環等等
function update(t, dt, cameraInCard, cameraUpInCard) {
  updatePortal(t, dt);
  if (mode === 'portal') {
    // 窗戶模式：全息投影全部收起來
    baseLevel += (0 - baseLevel) * Math.min(1, dt * 6);
    holo.chars.forEach(c => { c.mesh.visible = false; c.info.visible = false; });
    holo.disc.material.opacity = 0; holo.ring1.material.opacity = 0; holo.ring2.material.opacity = 0;
    holo.beam.material.uniforms.strength.value = 0; holo.pMat.opacity = 0; holo.scanRing.material.opacity = 0;
    return;
  }
  const c = holo.chars[current];
  const p = t - phaseStart;
  let reveal = c.mat.uniforms.reveal.value;

  if (phase === 'intro') {
    baseLevel = easeOut(clamp01(p / 0.5));                 // 0~0.5 秒：底座和光柱亮起來
    reveal = easeOut(clamp01((p - 0.35) / 1.1));          // 0.35~1.45 秒：角色由下往上出現
    if (p > 1.5) phase = 'shown';
  } else if (phase === 'out') {
    reveal = 1 - easeIn(clamp01(p / 0.4));                // 往下收掉
    if (p > 0.42) { current = next; showOnly(current); phase = 'in'; phaseStart = t; glitchUntil = t + 0.25; }
  } else if (phase === 'in') {
    reveal = easeOut(clamp01(p / 0.9));
    if (p > 0.95) phase = 'shown';
  } else if (phase === 'shown') {
    reveal = 1;
    if (Math.random() < dt * 0.15) glitchUntil = t + 0.12;   // 偶爾閃一下訊號
  }

  const cc = holo.chars[current];
  cc.mat.uniforms.reveal.value = reveal;
  cc.mat.uniforms.time.value = t;
  cc.mat.uniforms.glitch.value = t < glitchUntil ? 1 : 0;
  cc.mat.uniforms.opacity.value = 0.92 + 0.08 * Math.sin(t * 9.0) * Math.sin(t * 3.3);
  cc.info.material.opacity = easeOut(clamp01((reveal - 0.7) / 0.3)) * 0.95;
  cc.info.position.z = 0.02 + 0.015 * Math.sin(t * 1.6);

  // 角色輕輕上下浮動
  holo.pivot.position.z = 0.015 + 0.012 * Math.sin(t * 1.4);

  // 底座、光環、光柱、光點
  const bl = baseLevel;
  holo.disc.material.opacity = 0.55 * bl;
  holo.disc.scale.setScalar(0.4 + 0.6 * bl);
  holo.ring1.material.opacity = 0.9 * bl; holo.ring1.rotation.z = t * 0.6; holo.ring1.scale.setScalar(0.5 + 0.5 * bl);
  holo.ring2.material.opacity = 0.7 * bl; holo.ring2.rotation.z = -t * 0.9; holo.ring2.scale.setScalar(0.5 + 0.5 * bl);
  holo.beam.material.uniforms.strength.value = bl; holo.beam.material.uniforms.time.value = t;
  holo.pMat.opacity = 0.9 * bl;
  const arr = holo.points.geometry.attributes.position.array;
  for (let i = 0; i < holo.speed.length; i++) {
    arr[i * 3 + 2] += holo.speed[i] * dt;
    if (arr[i * 3 + 2] > CHAR_HEIGHT * 1.2) arr[i * 3 + 2] = 0;
  }
  holo.points.geometry.attributes.position.needsUpdate = true;

  // 掃描環跟著出現的位置往上跑
  const scanning = reveal > 0.01 && reveal < 0.99;
  holo.scanRing.position.z = reveal * CHAR_HEIGHT + holo.pivot.position.z;
  holo.scanRing.material.opacity = scanning ? 0.9 : 0;

  if (cameraInCard && cameraUpInCard) orient(cameraInCard, cameraUpInCard, dt);
}

// 角色永遠「面向鏡頭」、而且在手機畫面上是正的：
//   斜斜地看（名片平放在桌上）→ 角色站在名片上
//   從正上方看（名片在螢幕上、或正對著拍）→ 角色轉成面向你、照手機畫面的上方站正
//   中間的角度平順過渡，不會出現「只看到側面、人不見了」
const _d = new THREE.Vector3(), _up = new THREE.Vector3(), _right = new THREE.Vector3();
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _center = new THREE.Vector3(0, 0, CHAR_HEIGHT * 0.45);
// 讓角色一直轉向鏡頭（像紙片人永遠面對你），從正上方看時改成照畫面的上方站好
function orient(cameraInCard, cameraUpInCard, dt) {
  _d.copy(cameraInCard).sub(_center).normalize();                         // 從角色看向鏡頭的方向
  const top = THREE.MathUtils.smoothstep(Math.abs(_d.z), 0.45, 0.9);       // 越接近正上方看，越照「畫面的上方」站
  _up.set(0, 0, 1).multiplyScalar(1 - top).addScaledVector(cameraUpInCard, top).normalize();
  _right.crossVectors(_up, _d);
  if (_right.lengthSq() < 1e-6) return;
  _right.normalize();
  _up.crossVectors(_d, _right).normalize();
  _m.makeBasis(_right, _up, _d);                                           // 圖片的正面朝向鏡頭
  _q.setFromRotationMatrix(_m);
  holo.stand.quaternion.slerp(_q, Math.min(1, dt * 6));                    // 慢慢轉過去（緩動），不會一下子跳
  // 從正上方看時：角色往下移、置中在名片上（不會超出畫面碰到按鈕），也稍微縮小一點
  topAmount += (top - topAmount) * Math.min(1, dt * 6);
  const standUp = new THREE.Vector3(0, 1, 0).applyQuaternion(holo.stand.quaternion);
  holo.stand.position.copy(standUp).multiplyScalar(-CHAR_HEIGHT * 0.5 * topAmount).addScaledVector(_d, 0.3 * topAmount);   // 也往鏡頭方向浮起來一點
  holo.stand.scale.setScalar(1 - 0.18 * topAmount);
}
let topAmount = 0;

// 鏡頭在名片座標裡的位置、和「手機畫面的上方」在名片座標裡的方向
// 算出鏡頭在「名片座標」裡的位置和上方方向（worldToLocal＝世界座標換成名片自己的座標）
function cameraInfo(camera) {
  const pos = camera.getWorldPosition(new THREE.Vector3());
  const upWorld = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.getWorldQuaternion(new THREE.Quaternion()));
  const local = holo.root.worldToLocal(pos.clone());
  const upLocal = holo.root.worldToLocal(pos.clone().add(upWorld)).sub(local).normalize();
  return [local, upLocal];
}

// ---------------- 上方的按鈕 ----------------
const bar = document.getElementById('bar');
// 畫面上方那排圓形按鈕：START、每個角色一顆、窗戶一顆
function buildBar() {
  const start = document.createElement('div'); start.className = 'chip';
  // HTML 對照：innerHTML ＝ 直接把一段 HTML 字串塞進這個元素裡面（只用在自己寫的固定字串，不要塞使用者輸入的文字）
  start.innerHTML = '<button aria-label="重新播放">START</button><label>重新投影</label>';
  start.querySelector('button').onclick = () => { if (arMode && !locked) lockOn(); else goHome(); };
  bar.appendChild(start);
  CHARACTERS.forEach((ch, i) => {
    const chip = document.createElement('div'); chip.className = 'chip'; chip.dataset.index = i;
    const b = document.createElement('button');
    b.setAttribute('aria-label', ch.name);
    // CSS 對照：等於寫 style="background-image: url(…); background-size: 300% auto"，把立繪放大到只露出頭像
    b.style.backgroundImage = `url(${ch.image})`;
    b.style.backgroundSize = '300% auto';          // 放大，只看到頭
    b.style.backgroundPosition = '50% 2%';
    b.onclick = () => { if (arMode && !locked) { current = i; setActiveChip(i); lockOn(); } else switchTo(i); };
    // HTML 對照：做一個 <label>角色名字</label>；textContent 只放純文字，比 innerHTML 安全
    const l = document.createElement('label'); l.textContent = ch.name;
    chip.append(b, l); bar.appendChild(chip);
  });
  // 第四顆：窗戶傳送門
  const pc = document.createElement('div'); pc.className = 'chip portal-chip'; pc.dataset.index = 'portal';
  const pb = document.createElement('button'); pb.setAttribute('aria-label', '窗戶');
  pb.style.backgroundImage = 'url(site/img/office.jpg)'; pb.style.backgroundSize = 'cover'; pb.style.backgroundPosition = '50% 50%';
  pb.onclick = () => { if (arMode && !locked) { mode = 'portal'; openPortal(); lockOn(); } else openPortal(); };
  const pl = document.createElement('label'); pl.textContent = '窗戶';
  pc.append(pb, pl); bar.appendChild(pc);
  // 提示：圓形頭像可以點（點過一次之後提示就淡掉，頭像也不再輕輕放大縮小）
  const hint = document.createElement('p'); hint.className = 'bar-hint';
  hint.innerHTML = '<span>點上面的頭像，換一個角色看</span>';
  bar.appendChild(hint);
  bar.querySelectorAll('.chip button').forEach(btn => btn.addEventListener('click', () => bar.classList.add('tried')));
  // CSS 對照：拿掉 class="hidden"，CSS 裡 .hidden 的隱藏樣式就失效，角色列就出現了
  bar.classList.remove('hidden');
}
function setActiveChip(i) {
  bar.querySelectorAll('.chip').forEach(c => c.classList.toggle('active', String(c.dataset.index) === String(i)));
}

// ---------------- 3D 檢視器（預覽模式、掃到名片之後都用這個） ----------------
//   角色固定在螢幕上，不用一直對著名片：一隻手指拖曳＝轉視角，兩隻手指捏開＝放大
//   掃到名片時：相機畫面變暗，角色從遠處慢慢飛近（有緩動）
let viewer = null, viewerOn = false, overCam = false;
function fitHome() {                                     // 手機直拿：退後一點，名片左右不會被切掉
  const far = innerWidth / innerHeight >= 0.8 ? 1 : 1.3;
  homePos = new THREE.Vector3(0.2 * far, -2.25 * far, 1.45 * far);
  homeTarget = new THREE.Vector3(0, 0, 0.45);
}
// 打開窗戶時的視角：正對著窗戶，整扇窗剛好塞滿畫面（上面留位置給圓形按鈕）
function portalView() {
  const tan = Math.tan(THREE.MathUtils.degToRad(25)), aspect = innerWidth / innerHeight;
  const d = Math.max(0.4 / tan, 0.58 / (tan * aspect));
  return { pos: new THREE.Vector3(0, -0.12 * d, d), target: new THREE.Vector3(0, 0.02, -0.12) };
}
function flyTo(pos, target) {
  if (!previewCam) return;
  recenter = { start: now(), pos: previewCam.camera.position.clone(), target: previewCam.controls.target.clone(), toPos: pos.clone(), toTarget: target.clone() };
}

// 3D 檢視器：建立 renderer、scene、camera，加上 OrbitControls（用手指轉動、縮放鏡頭）
// await import(...)＝需要時才下載那個程式（動態載入），讓一開始的網頁比較快打開
async function openViewer(overCamera) {
  overCam = overCamera;
  if (!viewer) {
    const { OrbitControls } = await import('three/addons/controls/OrbitControls.js');
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    renderer.setSize(innerWidth, innerHeight);
    renderer.domElement.id = 'viewer';
    document.body.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    fitHome();
    const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.01, 50);
    camera.up.set(0, 0, 1);
    camera.position.copy(homePos);
    if (params.has('top')) camera.position.set(0.05, -0.05, 2.6);       // 測試：從正上方看
    if (params.has('front')) camera.position.set(0.35, -0.9, 1.7);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(homeTarget); controls.enableDamping = true;
    controls.enablePan = false; controls.minDistance = 0.55; controls.maxDistance = 5;
    controls.update();
    previewCam = { camera, controls };

    // 桌面上的名片（掃到名片之後也用這張，角色就站在上面）
    const cardTex = new THREE.TextureLoader().load('assets/desk_art.jpg'); cardTex.colorSpace = THREE.SRGBColorSpace;
    const card = new THREE.Mesh(new THREE.PlaneGeometry(1, CARD_ASPECT), new THREE.MeshBasicMaterial({ map: cardTex }));
    scene.add(card);
    // 窗戶模式下名片換成「中間挖洞」的版本
    const cs = new THREE.Shape();
    cs.moveTo(-0.5, -CARD_ASPECT / 2); cs.lineTo(0.5, -CARD_ASPECT / 2); cs.lineTo(0.5, CARD_ASPECT / 2); cs.lineTo(-0.5, CARD_ASPECT / 2); cs.lineTo(-0.5, -CARD_ASPECT / 2);
    const ch = new THREE.Path(), W = portal.W, H = portal.H;
    ch.moveTo(-W / 2, -H / 2); ch.lineTo(W / 2, -H / 2); ch.lineTo(W / 2, H / 2); ch.lineTo(-W / 2, H / 2); ch.lineTo(-W / 2, -H / 2);
    cs.holes.push(ch);
    const cardFrame = new THREE.Mesh(new THREE.ShapeGeometry(cs), new THREE.MeshBasicMaterial({ color: 0xece6d6 }));
    cardFrame.position.z = 0.0005; cardFrame.visible = false;
    scene.add(cardFrame);
    const table = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.MeshBasicMaterial({ color: 0x14102e }));
    table.position.z = -0.01; scene.add(table);
    window.__setCardVisible = v => { card.visible = v; cardFrame.visible = !v; table.visible = v && !overCam; };   // 桌面會擋住凹進去的盒子
    scene.add(holo.root);

    addEventListener('resize', () => { fitHome(); renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
    let last = now();
    renderer.setAnimationLoop(() => {
      const t = now(), dt = Math.min(0.05, t - last); last = t;
      if (!viewerOn) return;                              // 收起來時不畫，省電
      stepRecenter(t);
      controls.update();
      const [camLocal, camUp] = cameraInfo(camera);
      update(t, dt, camLocal, camUp);
      checkDrift();
      renderer.render(scene, camera);
    });
    viewer = { renderer, camera, controls, scene, table };
  }
  viewerOn = true;
  if (window.__setCardVisible) window.__setCardVisible(mode !== 'portal');
  viewer.scene.background = overCamera ? null : new THREE.Color(0x0b0820);   // 掃到名片時：背後是變暗的相機畫面
  viewer.table.visible = !overCamera && mode !== 'portal';
  // 從遠一點的地方飛近
  const v = mode === 'portal' ? portalView() : { pos: homePos, target: homeTarget };
  viewer.controls.target.copy(v.target);
  viewer.camera.position.copy(v.pos).sub(v.target).multiplyScalar(1.9).add(v.target);
  flyTo(v.pos, v.target);
  // CSS 對照：等下一幀再加 .on，CSS 的 transition 才會從「沒有 on」慢慢變到「有 on」（同一幀加上去會直接跳到結果）
  requestAnimationFrame(() => viewer.renderer.domElement.classList.add('on'));
  document.getElementById('preview-tip').classList.remove('hidden');
}
function closeViewer() {
  if (!viewer) return;
  viewer.renderer.domElement.classList.remove('on');
  document.getElementById('preview-tip').classList.add('hidden');
  if (homeBtn) homeBtn.classList.remove('show');
  setTimeout(() => { if (!viewer.renderer.domElement.classList.contains('on')) viewerOn = false; }, 450);
}

// ---------------- 預覽模式（不用相機） ----------------
async function startPreview() {
  document.getElementById('start').classList.add('hidden');
  buildBar();
  await openViewer(false);
  if (params.has('portal')) openPortal(); else playIntro(current);
}

// ---------------- AR 模式（相機只用來「認名片」） ----------------
//   掃到名片 → 停止辨識、相機畫面變暗 → 角色出現在螢幕中間，可以直接滑動轉視角，不用一直對著名片
//   按「再掃一次」→ 角色淡出，回到相機繼續掃
let arMode = false, locked = false, mindarRef = null;
const dim = document.getElementById('dim');
const rescan = document.getElementById('rescan');
const scanEl = document.getElementById('scan');

// 相機認到名片了：把相機畫面調暗、打開 3D 檢視器、播出場動畫
function lockOn() {
  if (locked) return;
  locked = true;
  if (mindarRef) mindarRef.controller.stopProcessVideo();   // 停止辨識（相機畫面繼續）
  scanEl.classList.add('hidden');
  dim.classList.add('on');
  rescan.classList.add('show');
  openViewer(true).then(() => { if (mode !== 'portal') playIntro(current); });
}
function unlock() {
  locked = false;
  closeViewer();
  dim.classList.remove('on');
  rescan.classList.remove('show');
  scanEl.classList.remove('hidden');
  phase = 'idle'; baseLevel = 0;
  if (mindarRef) mindarRef.controller.processVideo(mindarRef.video);   // 重新開始辨識
}
if (rescan) rescan.onclick = unlock;

// 開得比較快：
//   1. 還在開始畫面時，就先在背景下載 AR 程式和辨識檔（按下去時大多已經載好了）
//   2. 按下「我有名片」的同時就先跟手機要相機權限（不用等程式載完才跳出詢問）
let arLoad = null;
// 預先下載 MindAR（認圖片的 AR 程式庫），使用者按按鈕時就比較快
function preloadAR() {
  if (!arLoad) {
    arLoad = import('./vendor/mindar/mindar-image-three.prod.js');
    fetch('./assets/card.mind?v=2').catch(() => {});               // 先放進瀏覽器的快取
  }
  return arLoad;
}
if (!PREVIEW) setTimeout(() => preloadAR().catch(() => { arLoad = null; }), 600);   // 畫面先出來，0.6 秒後開始在背景下載

// 按下「開啟相機」：要相機權限 → 載入 MindAR → 開始認名片；任何一步失敗就跳出提醒
// try { ... } catch (e) { ... }：try 裡出錯時不會整個壞掉，而是跳到 catch 處理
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
      imageTargetSrc: './assets/card.mind?v=2',          // 兩張辨識圖：0＝名片正面、1＝主視覺海報（比例跟名片幾乎一樣，角色放法共用）
      uiLoading: 'no', uiScanning: 'no', uiError: 'no',
      warmupTolerance: 2,                             // 連續認到 2 次就算數（比較快對到）
    });
    mindar.addAnchor(0).onTargetFound = () => lockOn();
    mindar.addAnchor(1).onTargetFound = () => lockOn();
    await mindar.start();
    mindarRef = mindar; arMode = true;
    document.getElementById('start').classList.add('hidden');
    scanEl.classList.remove('hidden');
    buildBar();                                       // 掃不到時，也可以直接點上面的按鈕看角色
    setActiveChip(current);
    const { renderer, scene, camera } = mindar;
    renderer.setAnimationLoop(() => renderer.render(scene, camera));   // 只畫相機畫面
  } catch (e) {
    console.error(e);
    btn.disabled = false; label.textContent = '開啟相機，掃描名片'; arLoad = null;
    alert('相機打不開：請確認已允許使用相機，並用 Safari（iPhone）或 Chrome（Android）開啟。');
  }
}

document.getElementById('btnCamera').onclick = startAR;
if (PREVIEW) startPreview();
