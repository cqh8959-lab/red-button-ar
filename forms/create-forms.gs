/**
 * 《主編的紅色按鈕》一鍵建立三份 Google 表單
 *   1. 玩前問卷   2. 玩後問卷   3. 改進建議（網站上的評論區）
 * 三份的回覆都會存進同一個 Google 試算表（每份一個分頁）。
 *
 * 用法（只要做一次）：
 *   1. 到 script.google.com →「新專案」
 *   2. 把這整個檔案的內容貼上去（蓋掉原本的 function myFunction）
 *   3. 上面選 createAllForms → 按「執行」→ 第一次會要你授權，按「允許」
 *   4. 跑完後按「執行紀錄」，會看到三個網址，複製到網站的 site/forms.js
 */

var SCALE_HELP = '1＝非常不同意、2＝不同意、3＝普通、4＝同意、5＝非常同意';

var A_ITEMS = [
  'A1. 看到一則新聞，我會想「它沒有說出來的是什麼」。',
  'A2. 一張照片被裁切過，意思可能跟原本完全不一樣。',
  'A3. 有錄音或影片當證據的新聞，就一定是真的。',
  'A4. 點閱數很高的新聞，通常比較可信。',
  'A5. 分享新聞之前，我會先看完整內容或查證。',
  'A6. 標題下得越聳動，越可能扭曲事實。',
  'A7. 我轉傳的內容，可能會傷害到新聞裡的當事人。',
  'A8. 媒體為了流量，有時會犧牲真相。'
];

var S1 = ['S1. 你在社群上看到一段 5 秒的短片，標題寫「女星當眾對粉絲大吼」。你最可能怎麼做？',
  ['直接分享給朋友', '留言表達不滿', '先找完整影片或其他報導再說', '滑過去，不理它']];
var S2 = ['S2. 如果你是新聞編輯，手上有一則「一定會爆」但還沒查證完的新聞，你會怎麼做？',
  ['馬上發，搶第一', '標題加個問號再發', '查證完再發', '不發']];

var B_ITEMS = [
  'B1. 我知道每一關要做什麼。',
  'B2. 看到「真相對照」時，我對自己剛剛的選擇感到不安。',
  'B3. 我感覺得到點閱越高，宋羽晴受到的傷害越大。',
  'B4. 遊戲讓我想到現實中看過的類似新聞。',
  'B5. 我會推薦朋友玩這款遊戲。'
];

var INTRO = '這份問卷是畢業製作《主編的紅色按鈕》的研究用問卷，匿名填寫，只用在畢業製作，可以隨時不填。' +
  '未滿 18 歲的玩家，請先問過老師或家長。';
var CODE_HELP = '手機號碼的最後 4 碼＋生日的日期（例如 5678＋14 → 567814）。只有你自己知道，玩前、玩後請填一樣的。';

function createAllForms() {
  var sheet = SpreadsheetApp.create('主編的紅色按鈕｜問卷與意見回覆');

  var pre = newForm_('主編的紅色按鈕｜玩前問卷', INTRO + '\n請在「還沒玩遊戲之前」填寫，約 3 分鐘。');
  pre.addSectionHeaderItem().setTitle('第一部分：配對碼與基本資料');
  addCode_(pre, '你的配對碼');
  pre.addMultipleChoiceItem().setTitle('你的年齡').setChoiceValues(['18 歲以下', '18～22 歲', '23～30 歲', '31 歲以上']).setRequired(true);
  pre.addMultipleChoiceItem().setTitle('你平常一天滑社群媒體多久').setChoiceValues(['不到 1 小時', '1～3 小時', '3～5 小時', '5 小時以上']).setRequired(true);
  pre.addCheckboxItem().setTitle('你最常從哪裡看到新聞（可複選）').setChoiceValues(['社群媒體貼文', '新聞網站或 App', '電視', '親友轉傳', '幾乎不看新聞']).setRequired(true);
  addAttitude_(pre);

  var post = newForm_('主編的紅色按鈕｜玩後問卷', INTRO + '\n請在「玩完遊戲之後」馬上填寫，約 5 分鐘。');
  post.addSectionHeaderItem().setTitle('第一部分：配對碼');
  addCode_(post, '你的配對碼（跟玩前填的一樣）');
  addAttitude_(post);
  post.addPageBreakItem().setTitle('第四部分：遊戲體驗');
  B_ITEMS.forEach(function (t) { addScale_(post, t); });
  post.addMultipleChoiceItem().setTitle('B6. 你覺得遊戲大概玩多久？').setChoiceValues(['不到 20 分鐘', '20～40 分鐘', '40～60 分鐘', '超過 60 分鐘']).setRequired(true);
  post.addParagraphTextItem().setTitle('C1. 遊戲裡哪一個畫面讓你印象最深？為什麼？').setRequired(false);
  post.addParagraphTextItem().setTitle('C2. 玩完之後，下次在網路上看到聳動的新聞，你會想先做什麼？').setRequired(false);

  var fb = newForm_('主編的紅色按鈕｜給我們的建議',
    '玩過遊戲或看過網站之後，有任何想改進的地方，都歡迎留下來。匿名也可以。');
  fb.addTextItem().setTitle('怎麼稱呼你（可不填）').setRequired(false);
  fb.addMultipleChoiceItem().setTitle('你是').setChoiceValues(['玩家', '老師', '評審', '同學', '其他']).setRequired(true);
  fb.addCheckboxItem().setTitle('想給建議的部分（可複選）')
    .setChoiceValues(['第一關', '第二關', '第三關', '結局與決策回顧', '畫面與美術', '操作與說明', '網站', '其他']).setRequired(true);
  fb.addScaleItem().setTitle('整體來說，你給這款遊戲幾分？').setBounds(1, 5).setLabels('很不喜歡', '很喜歡').setRequired(true);
  fb.addParagraphTextItem().setTitle('哪裡可以改得更好？').setHelpText('越具體越好，例如「第二關選縮圖的時候，不知道要按哪裡」。').setRequired(true);
  fb.addParagraphTextItem().setTitle('你最喜歡的地方').setRequired(false);

  [pre, post, fb].forEach(function (f) { f.setDestination(FormApp.DestinationType.SPREADSHEET, sheet.getId()); });

  var links = [
    ['玩前問卷', pre.getPublishedUrl()],
    ['玩後問卷', post.getPublishedUrl()],
    ['改進建議', fb.getPublishedUrl()],
    ['回覆試算表', sheet.getUrl()]
  ];
  var tab = sheet.insertSheet('表單網址', 0);
  tab.getRange(1, 1, links.length, 2).setValues(links);
  tab.autoResizeColumns(1, 2);

  Logger.log('把下面三個網址複製到網站的 site/forms.js：');
  Logger.log('pre:      ' + links[0][1]);
  Logger.log('post:     ' + links[1][1]);
  Logger.log('feedback: ' + links[2][1]);
  Logger.log('回覆都在這個試算表：' + links[3][1]);
}

function newForm_(title, description) {
  var f = FormApp.create(title);
  f.setDescription(description);
  f.setCollectEmail(false);
  f.setLimitOneResponsePerUser(false);   // 不用登入 Google 也能填
  f.setShowLinkToRespondAgain(false);
  f.setConfirmationMessage('謝謝你！你的回覆已經送出。');
  return f;
}

function addCode_(form, title) {
  var rule = FormApp.createTextValidation().requireTextMatchesPattern('^[0-9]{5,6}$')
    .setHelpText('請填 5～6 個數字').build();
  form.addTextItem().setTitle(title).setHelpText(CODE_HELP).setValidation(rule).setRequired(true);
}

function addScale_(form, title) {
  form.addScaleItem().setTitle(title).setBounds(1, 5).setLabels('非常不同意', '非常同意').setRequired(true);
}

// 玩前、玩後一字不改的部分：量表 A1～A8、情境題 S1～S2
function addAttitude_(form) {
  form.addPageBreakItem().setTitle('第二部分：看新聞的想法').setHelpText('每題選 1～5：' + SCALE_HELP);
  A_ITEMS.forEach(function (t) { addScale_(form, t); });
  form.addPageBreakItem().setTitle('第三部分：情境題').setHelpText('選一個你最可能的做法，沒有標準答案。');
  form.addMultipleChoiceItem().setTitle(S1[0]).setChoiceValues(S1[1]).setRequired(true);
  form.addMultipleChoiceItem().setTitle(S2[0]).setChoiceValues(S2[1]).setRequired(true);
}
