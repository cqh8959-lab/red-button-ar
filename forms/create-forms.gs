/**
 * 《主編的紅色按鈕》一鍵建立三份 Google 表單
 *   1. 玩前問卷   2. 玩後問卷   3. 改進建議（網站上的評論區）
 * 三份的回覆都會存進同一個 Google 試算表（每份一個分頁）。
 *
 * 用法（只要做一次）：
 *   1. 到 script.google.com →「新專案」
 *   2. 把這整個檔案的內容貼上去（蓋掉原本的 function myFunction）
 *   3. 上面選 createAllForms → 按「執行」→ 第一次會要你授權，按「允許」
 *   4. 跑完後按「執行紀錄」，把印出來的那一段整個複製，貼到網站的 site/forms.js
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

  var fb = createFeedbackForm_();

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

  Logger.log('把下面這一段整個複製，貼到網站的 site/forms.js（蓋掉原本的內容）：\n\n' + formsJs_(links[0][1], links[1][1], fb));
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

// ---------------- 評論區（網站上的留言框會直接送到這份表單） ----------------
//   四題：稱呼、身分、分數、建議。稱呼和建議都有「不能有不雅字眼」的檢查（網站送出前也會先檢查一次）
var BAD_PATTERN = '[\\s\\S]*(?i)(幹你|幹妳|幹您|幹他|幹她|幹林|幹拎|幹恁|靠北|靠杯|靠腰|靠夭|靠么|他媽的|你媽的|妳媽的|你娘|恁娘|恁祖媽|林北|林祖媽|操你|操妳|肏|屌|雞掰|機掰|雞巴|三小|殺小|王八|婊子|賤人|畜生|去死|北七|白癡|白痴|智障|腦殘|草泥馬|fuck|shit|bitch|asshole|cunt)[\\s\\S]*';

function createFeedbackForm_() {
  var fb = newForm_('主編的紅色按鈕｜給我們的建議',
    '玩過遊戲或看過網站之後，有任何想改進的地方，都歡迎留下來。匿名也可以。請友善留言。');
  var clean = FormApp.createTextValidation().requireTextDoesNotMatchPattern(BAD_PATTERN).setHelpText('請換個說法，不要用不雅的字眼。').build();
  var cleanLong = FormApp.createParagraphTextValidation().requireTextDoesNotMatchPattern(BAD_PATTERN).setHelpText('請換個說法，不要用不雅的字眼。').build();
  fb.addTextItem().setTitle('怎麼稱呼你（可不填）').setValidation(clean).setRequired(false);
  fb.addMultipleChoiceItem().setTitle('你是').setChoiceValues(['玩家', '老師', '評審', '同學', '其他']).setRequired(true);
  fb.addScaleItem().setTitle('整體來說，你給這款遊戲幾分？').setBounds(1, 5).setLabels('很不喜歡', '很喜歡').setRequired(true);
  fb.addParagraphTextItem().setTitle('哪裡可以改得更好？').setValidation(cleanLong).setRequired(true);
  return fb;
}

// 網站要用的設定：表單的送出網址＋四題各自的 entry 編號（用「預先填入」的網址算出來）
function formsJs_(preUrl, postUrl, fb) {
  var items = fb.getItems();
  var r = fb.createResponse()
    .withItemResponse(items[0].asTextItem().createResponse('x'))
    .withItemResponse(items[1].asMultipleChoiceItem().createResponse('玩家'))
    .withItemResponse(items[2].asScaleItem().createResponse(5))
    .withItemResponse(items[3].asParagraphTextItem().createResponse('x'));
  var ids = (r.toPrefilledUrl().match(/entry\.\d+/g) || []);
  var post = fb.getPublishedUrl().replace(/\/viewform.*$/, '/formResponse');
  return "window.RB_FORMS = {\n" +
    "  pre: '" + preUrl + "',\n" +
    "  post: '" + postUrl + "',\n" +
    "  feedbackPost: '" + post + "',\n" +
    "  feedbackEntries: { name: '" + (ids[0] || '') + "', role: '" + (ids[1] || '') + "', score: '" + (ids[2] || '') + "', text: '" + (ids[3] || '') + "' }\n" +
    "};";
}

// 只想重做評論表單（問卷已經做好了）：選這個執行，再把印出來的 feedbackPost、feedbackEntries 兩行換掉就好
function createFeedbackOnly() {
  var fb = createFeedbackForm_();
  Logger.log(formsJs_('（問卷網址照舊）', '（問卷網址照舊）', fb));
  Logger.log('回覆在這份表單的「回覆」分頁，也可以按「連結到試算表」：' + fb.getEditUrl());
}
