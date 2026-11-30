// 團隊成員資料：AR 名片（team/）和宣傳網站的「製作團隊」都讀這一個檔案，改這裡兩邊一起變
// ---------------- 成員資料（改這裡就好） ----------------
//   photo：頭像照片的檔名。照片直接上傳到 team 資料夾，檔名照這裡取（member1.jpg～member4.jpg）
//          還沒上傳也沒關係：找不到照片就自動顯示頭像框
//   colors：名片的漸層顏色，從左上到右下（用 # 開頭的六碼色碼，例如 '#e5283c'）。兩個或三個以上都可以
//   stops：（可以不寫）每個顏色在漸層的哪裡，0 = 左上、1 = 右下。例如 [0, 0.75, 1]＝第二個顏色在 75% 的地方；不寫就平均分配
//   photoZoom：照片放大幾倍（1 = 剛好填滿圓形，1.5 = 放大一點五倍，臉會比較大）。不寫 = 1
//   photoX／photoY：照片往哪邊移，-1 ～ 1（photoX 負數往左、正數往右；photoY 負數往上、正數往下）。不寫 = 置中
//   work：這個人的「代表作」網址（作品集、itch.io、網站…）。留空 = 打開遊戲的宣傳網站
//   contact：聯絡方式（例如信箱），直接用文字顯示在右下角；點一下會複製。留空 = 顯示「之後填上」
window.TEAM = [
  {
    name: '成員一', role: '遊戲企劃・程式', accent: '#e5283c', colors: ['#e5283c', '#7b2ff7'], photo: 'member1.jpg', contact: '',
    work: '',
    intro: '這裡放一句自我介紹，大約二十個字左右就好。',
    skills: ['技能一', '技能二', '技能三', '技能四'],
    traits: [
      { word: '特質一', example: '一句小例子，說明這個特質。' },
      { word: '特質二', example: '一句小例子，說明這個特質。' },
      { word: '特質三', example: '一句小例子，說明這個特質。' },
    ],
  },
  {
    name: '劉怡萱', role: '介面設計/互動製作', accent: '#ffb020', colors: ['#65B9ED', '#65B9ED', '#B08ACF', '#E47EBB', '#E47EBB'], stops: [0, 0.25, 0.5, 0.75, 1], photo: 'member2.jpeg', contact: 'mm20090106@gmail.com',
    work: '',
    intro: '將創意轉化為具有互動性與議題性的作品。',
    skills: ['UI/UX', '視覺整合', '流程規劃', '數位實作'],
    traits: [
      { word: '邏輯思考', example: '善於分析問題讓設計更具合理性。' },
      { word: '注重細節', example: '重視每個細節追求更完善的設計。' },
      { word: '主動探索', example: '勇於嘗試新技術探索設計可能性。' },
    ],
  },
  {
    name: '趙暐文', role: '遊戲機制・UI／程式開發', accent: '#3fc7e8', colors: ['#3fc7e8', '#5b5bf0'], photo: 'member3.jpeg', photoZoom: 1.2, photoX: 0, photoY: -0.4, contact: 'nhao19953@gmail.com',
    work: '',
    intro: '用視覺與程式寫故事，打造有溫度的互動體驗。',
    skills: ['UI/UX', '互動介面', 'AI協作', 'Unity原型'],
    traits: [
      { word: '跨域整合', example: '串聯視覺美感與互動程式邏輯。' },
      { word: '細節控', example: '反覆打磨介面動線與操作回饋。' },
      { word: '問題拆解', example: '善用工具除錯，把想法落地實作。' },
    ],
  },
  {
    name: '成員四', role: '音效・介面設計', accent: '#9b7bff', colors: ['#9b7bff', '#ff6fb1'], photo: 'member4.jpg', contact: '',
    work: '',
    intro: '這裡放一句自我介紹，大約二十個字左右就好。',
    skills: ['技能一', '技能二', '技能三'],
    traits: [
      { word: '特質一', example: '一句小例子，說明這個特質。' },
      { word: '特質二', example: '一句小例子，說明這個特質。' },
      { word: '特質三', example: '一句小例子，說明這個特質。' },
    ],
  },
];
