// 媒體識讀小測驗：8 個情境，選你最直覺的做法；選完告訴你「這樣做的話」會怎樣（不說對錯）；答完看你的處事風格像哪個角色
(function () {
  // 網頁上沒有測驗區（例如別的頁面）就什麼都不做，避免找不到元素而出錯
  // HTML 對照：抓到 <div id="quizBox">；之後題目、選項都用程式「長」在這個 div 裡面
  var box = document.getElementById('quizBox');
  if (!box) return;
  // 每題：q 情境、o 三種做法、a 最謹慎的做法（只拿來決定結果角色，畫面上不說對錯）
  //   e：選了某個做法之後，告訴你「這樣做的話」可能會造成什麼、或忽略了什麼（每個選項一句）
  var Q = [
    { q: '你滑到一則標題：「震驚！女星深夜崩潰，畫面曝光」。你第一件事會做什麼？',
      o: ['馬上分享給朋友', '點進去看內文，找找是誰說的、有沒有證據', '看看留言多不多'], a: 1,
      e: ['聳動的標題常常會誇大。還沒看內容就分享，你可能幫一則不實的消息傳得更遠。',
          '先看消息從哪裡來、有沒有證據，再對照標題和內文說的是不是一樣，比較不會被標題牽著走。',
          '留言多只代表很多人在吵，不代表是真的；跟著留言的情緒走，很容易忽略事情本身。'] },
    { q: '一張照片裡，女星正在哭。你覺得這張照片最可能少了什麼？',
      o: ['照片外面的前因後果', '解析度', '濾鏡'], a: 0,
      e: ['照片可以被裁切，只留下最有戲劇性的一瞬間。想想框外發生了什麼，才看得到全貌。',
          '只注意畫質，容易忽略這張照片是不是被裁過、拍下的前後又發生了什麼。',
          '濾鏡改的是顏色；真正會改變意思的，往往是被裁掉的前因後果。'] },
    { q: '網路上有一段 10 秒的錄音，聽起來她說了很過分的話。你會？',
      o: ['相信，因為是她親口說的', '先找完整的版本，聽前後文', '看按讚數決定要不要相信'], a: 1,
      e: ['親口說的也可能被剪過。只聽片段就相信，可能把一句話的意思完全弄反。',
          '聽完前後文，才知道她真正想說什麼；剪掉半句話，意思可能完全相反。',
          '讚數代表多少人有反應，不代表內容完整；被剪過的片段，常常反而最多人按讚。'] },
    { q: '一則消息被轉發了好幾萬次，你會怎麼想？',
      o: ['這麼多人轉，一定是真的', '不一定，轉發多不代表有人查證過', '只要是大媒體發的就是真的'], a: 1,
      e: ['轉發數只代表很多人看到。把熱門當成真的，錯誤的消息也會一路被轉下去。',
          '越熱門的消息越值得多查一下——傳得快，往往是因為情緒強，不是因為查證過。',
          '大媒體也會出錯、也會搶快。只看是誰發的，就會跳過查證這一步。'] },
    { q: '你懷疑一張新聞照片是舊照片拿來新用。你會怎麼確認？',
      o: ['用「以圖搜圖」找它最早出現的時間和地方', '看照片好不好看', '問身邊的朋友'], a: 0,
      e: ['以圖搜圖能找到照片最早的出處；很多假消息，都是舊照片配上新的說法。',
          '好看的照片不代表是新的、是真的；舊照片配上新說法，是很常見的假消息手法。',
          '朋友看到的可能也是同一個來源。大家互相確認，不一定比較接近真相。'] },
    { q: '一篇文章裡滿是「慘遭」「失控」「惡劣」這種字。你會怎麼看？',
      o: ['事情一定很嚴重', '作者想讓我有情緒，要分清楚哪些是事實、哪些是評論', '沒什麼特別的'], a: 1,
      e: ['情緒字會讓人還沒看清楚就先生氣或害怕。被字眼帶著走，容易把評論當成事實。',
          '把形容詞拿掉，看看剩下的事實是什麼，比較不會被作者的情緒推著走。',
          '這些字不是隨便用的，它們會悄悄影響你的感受。注意到它們，才不會不知不覺被帶走。'] },
    { q: '想知道一則消息是不是真的，你通常會？',
      o: ['只看自己常看的那一家', '看社群上最熱門的說法', '比對不同的媒體，也查查事實查核網站'], a: 2,
      e: ['只看同一家，就只看得到同一種角度；它漏掉的，你也會一起漏掉。',
          '最熱門的說法，常常是最能引起情緒的說法，不一定是最接近事實的那一個。',
          '多看幾個來源、看看不同立場怎麼說，再加上事實查核，比較不容易被單一說法帶著走。'] },
    { q: '留言區有一大堆人在罵她。你會？',
      o: ['跟著罵，大家都這樣說', '先想想：我知道的是不是全部？', '截圖分享，讓更多人知道'], a: 1,
      e: ['螢幕的另一邊是一個真實的人。在不知道全部之前跟著罵，你也成了那波浪的一部分。',
          '先停一下，想想自己知道的是不是全部——這一停，可能就少了一則傷人的留言。',
          '分享出去會讓更多人加入罵聲；如果事情不是你以為的那樣，傷害已經收不回來。'] },
  ];
  // 選了幾次「最謹慎的做法」→ 你的處事風格最像哪一個角色（Q 版）
  // min＝至少選幾次「最謹慎的做法」才算這一型；從上往下找，第一個符合的就是結果
  var TYPES = [
    { min: 7, name: '宋羽晴', img: 'img/chibi_song.png', advice: '你看得見螢幕另一邊的人。在知道全部之前，你不會急著下結論。' },
    { min: 5, name: '劉煦睿', img: 'img/chibi_player.png', advice: '你一直在找真相，只是偶爾還是會被流量推著走。分享之前，再多查一步就好。' },
    { min: 3, name: '李蔓緹', img: 'img/chibi_editor.png', advice: '標題夠狠、數字夠高，你就會停下來看。試試看：先找完整的版本，再決定要不要相信。' },
    { min: 0, name: '沈崇德', img: 'img/chibi_boss.png', advice: '你只看數字，不看人。但螢幕的另一邊，是一個真實的人。再玩一次，換個角度看看。' },
  ];
  var LETTERS = ['A', 'B', 'C'];
  // i＝現在第幾題（從 0 開始）、score＝選了幾次最謹慎的做法、answered＝這題答過了沒（避免連點）
  var i = 0, score = 0, answered = false;
  var card = document.getElementById('qCard'), text = document.getElementById('qText'), opts = document.getElementById('qOptions');
  var explain = document.getElementById('qExplain'), next = document.getElementById('qNext'), bar = document.getElementById('qBar');
  var idx = document.getElementById('qIndex'), result = document.getElementById('qResult');

  // 把第 i 題畫到畫面上：題號、進度條、題目、三個選項按鈕
  function render() {
    // Q[i]＝清單裡的第 i 題（從 0 開始數，所以畫面上顯示 i + 1）
    var item = Q[i];
    answered = false;
    // HTML 對照：把標籤中間的文字換掉；用 + 把文字和數字接起來
    idx.textContent = '第 ' + (i + 1) + ' 題 / ' + Q.length;
    // 進度條寬度＝做完幾題 ÷ 總題數；直接改 style.width，CSS 裡的 transition 會讓它慢慢變長
    // CSS 對照：等於寫 style="width: 37.5%"（行內樣式）；進度條的長度就是這樣用 JS 改的
    bar.style.width = (i / Q.length * 100) + '%';
    text.textContent = item.q;
    // 先清空上一題的選項按鈕
    opts.innerHTML = '';
    // forEach 對清單裡每一個東西做一次：o＝選項文字、k＝第幾個（0、1、2）
    item.o.forEach(function (o, k) {
      // HTML 對照：createElement 用程式做出一個 <button></button>；要 appendChild 放進網頁才看得到
      var b = document.createElement('button');
      b.className = 'opt';
      b.innerHTML = '<span class="letter">' + LETTERS[k] + '</span><span></span>';
      // 用 textContent 放字（不是 innerHTML），字裡就算有 < > 也只會當成文字，比較安全
      b.lastChild.textContent = o;
      // 這裡的 function 會「記住」這一圈的 k 和 b（叫做閉包），所以按哪一顆就傳哪一顆進去
      // HTML 對照：跟 <button onclick="…"> 是同一件事，只是寫在 JS 檔裡
      b.addEventListener('click', function () { choose(k, b); });
      opts.appendChild(b);
    });
    explain.classList.remove('show');
    explain.innerHTML = '';
    next.classList.remove('show');
  }
  // 選了第 k 個選項：鎖住全部選項、標出最謹慎的做法、顯示「這樣做的話」的說明
  function choose(k, btn) {
    // 已經選過就不理會，避免連點兩次算兩次分數
    if (answered) return;
    answered = true;
    // === 是「完全相等」：選的是不是最謹慎的那一個
    var item = Q[i], right = k === item.a;
    if (right) score++;
    // disabled＝按鈕不能再按；最謹慎的那顆加上 right（CSS 會把它標出來）
    // HTML／CSS 對照：b.disabled = true ＝ 加上 <button disabled>，CSS 的 :disabled 樣式就會出現；.right 是答對的綠色樣式
    opts.querySelectorAll('.opt').forEach(function (b, n) { b.disabled = true; if (n === item.a) b.classList.add('right'); });
    if (!right) btn.classList.add('wrong');
    explain.innerHTML = '<b>這樣做的話：</b>';                 // 不說對錯，只說這個做法會帶來什麼
    // createTextNode 建立一段純文字，跟 textContent 一樣安全
    explain.appendChild(document.createTextNode(item.e[k]));
    explain.classList.add('show');
    // 條件 ? A : B＝條件成立用 A，不成立用 B（還沒到最後一題顯示「下一題」）
    next.textContent = i < Q.length - 1 ? '下一題' : '看結果';
    next.classList.add('show');
    bar.style.width = ((i + 1) / Q.length * 100) + '%';
  }
  // 「下一題」：最後一題就看結果；不然卡片先淡出（swap），0.3 秒後換題再淡入
  next.addEventListener('click', function () {
    if (i >= Q.length - 1) { finish(); return; }
    card.classList.add('swap');
    setTimeout(function () { i++; render(); card.classList.remove('swap'); }, 300);
  });
  // 算出結果角色，顯示 Q 版圖、建議和 MBTI 猜測
  function finish() {
    card.style.display = 'none';
    // filter 留下所有「分數夠」的類型，[0] 拿第一個；TYPES 從分數高的排到低，所以拿到的就是最符合的那一型
    var type = TYPES.filter(function (t) { return score >= t.min; })[0];
    document.getElementById('qType').textContent = '你是「' + type.name + '」';
    var chibi = document.getElementById('qChibi');
    chibi.src = type.img; chibi.alt = type.name + '（Q 版）';
    // 拿掉再加回 pop，中間讀一次 offsetWidth 讓瀏覽器重算，彈出來的動畫才會每次都重播
    chibi.classList.remove('pop'); void chibi.offsetWidth; chibi.classList.add('pop');
    document.getElementById('qAdvice').textContent = type.advice;
    // CHARS 寫在檔案下面，但因為 finish() 是測驗做完才執行，那時 CHARS 早就準備好了
    var c = CHARS[type.name];
    // .join('、') 把標籤清單用「、」接成一句話
    document.getElementById('qMbti').textContent = 'MBTI 猜測：' + c.mbti + '（' + c.mbtiName + '）・' + c.tags.join('、');
    myType = type.name;
    if (wide()) markWho(type.name);                       // 電腦版：結果留在右邊，只把你的角色框起來；想看介紹再點
    else showWho(type.name);                              // 手機版：上面的角色介紹也打開你的結果
    result.classList.add('show');
    idx.textContent = '完成';
  }
  // 「再測一次」：分數歸零、回到第一題
  document.getElementById('qRetry').addEventListener('click', function () {
    i = 0; score = 0; myType = null; closeWho(); markWho(null); result.classList.remove('show'); card.style.display = ''; render();
  });
  render();

  // ---------- 角色介紹：點上面的角色，下面展開他的介紹 ----------
  //   MBTI 是照角色個性做的好玩猜測，讓大家比較有「喔～我是這樣的人」的感覺
  var CHARS = {
    '宋羽晴': { role: '被新聞追著跑的女演員', mbti: 'INFJ', mbtiName: '提倡者', tags: ['同理心強', '先聽完再說', '在意真實'],
      desc: '你看得見螢幕另一邊的人，知道一句話可能跟著一個人很多年。你相信每件事都有前因後果，不喜歡被貼標籤，也不會隨便替別人貼標籤。',
      when: '先想「當事人會怎麼想？」，等雙方的說法都出來再下結論。',
      tip: '你的溫柔很珍貴。也記得保護自己，不用回應每一則惡意留言。' },
    '劉煦睿': { role: '實像媒體的新進編輯（你）', mbti: 'INFP', mbtiName: '調停者', tags: ['好奇心重', '會反省自己', '容易被氣氛帶著走'],
      desc: '你心裡有一把尺，也真的想把事情做對；但當大家都在轉、主管在催，你也會猶豫、會動搖。你是最有機會改變結局的人。',
      when: '會想查證，但看到大家都在轉的時候，手指也會想按下分享。',
      tip: '分享前多做一步：找到原始出處，或看看查核網站怎麼說。' },
    '李蔓緹': { role: '實像媒體的主編', mbti: 'ENTJ', mbtiName: '指揮官', tags: ['效率至上', '目標導向', '抓得住眼球'],
      desc: '你反應快、有魄力，知道什麼東西會紅。你習慣用結果說話，但有時候會為了「快」和「夠狠」，忘了停下來確認。',
      when: '先被聳動的標題吸住，想第一個知道、第一個說。',
      tip: '最快的不一定是對的。先找完整的版本，再決定要不要相信。' },
    '沈崇德': { role: '實像媒體的老闆', mbti: 'ESTJ', mbtiName: '總經理', tags: ['看數字', '重結果', '講求績效'],
      desc: '你務實、會管理，能把一群人帶到目標。只是報表上的數字太好看，讓你很少去想：這些點閱是用什麼換來的。',
      when: '先看它有多紅、多少人在討論，熱度高就覺得應該是真的。',
      tip: '熱度不等於真相。數字背後，是一個真實的人。' }
  };
  // myType＝測驗結果是哪個角色；whoOpen＝現在打開的是哪個角色的介紹（null＝沒打開）
  var myType = null, whoOpen = null;
  var detail = document.getElementById('whoDetail'), whoCard = document.getElementById('whoCard');
  // CSS 對照：querySelector 用的就是 CSS 選擇器，'.quiz-stack' 找 class 是 quiz-stack 的第一個元素
  var stack = document.querySelector('.quiz-stack');
  // 螢幕寬度至少 900 像素就當作電腦版（跟 site.css 裡 @media (min-width: 900px) 一樣）
  // CSS 對照：等於問「現在 @media (min-width: 900px) 成立嗎？」，回答 true 或 false
  function wide() { return window.matchMedia('(min-width: 900px)').matches; }
  // 在上排角色按鈕裡，把 name 這個角色框起來（其他的取消）
  function markWho(name) {
    document.querySelectorAll('.who-btn').forEach(function (b) {
      var on = b.dataset.who === name;
      b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }
  // 電腦版：右欄同一個位置，題目 ↔ 角色介紹互相淡入淡出（stack 加上 who-on）
  function syncStack() { if (stack) stack.classList.toggle('who-on', !!whoOpen); }
  // 把角色資料（CHARS 裡的）填進介紹卡片的每個欄位
  function fill(name) {
    var c = CHARS[name];
    document.getElementById('whoName').textContent = name;
    document.getElementById('whoRole').textContent = c.role;
    document.getElementById('whoMbti').textContent = c.mbti;
    document.getElementById('whoMbtiName').textContent = c.mbtiName;
    document.getElementById('whoTags').innerHTML = c.tags.map(function (t) { return '<li>' + t + '</li>'; }).join('');
    document.getElementById('whoDesc').textContent = c.desc;
    document.getElementById('whoWhen').textContent = c.when;
    document.getElementById('whoTip').textContent = c.tip;
    document.getElementById('whoMine').style.display = name === myType ? '' : 'none';
  }
  // 打開某個角色的介紹；同一個再點一次就收起來；換角色時先淡出再淡入
  function showWho(name) {
    document.querySelectorAll('.who-btn').forEach(function (b) {
      var on = b.dataset.who === name;
      b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    if (whoOpen === name) { detail.classList.remove('open'); whoOpen = null; syncStack(); return; }   // 再點一次同一個：收起來
    if (!whoOpen) { fill(name); detail.classList.add('open'); }
    else {                                                   // 換角色：先淡出 → 換內容 → 淡入
      whoCard.classList.add('swap');
      setTimeout(function () { fill(name); whoCard.classList.remove('swap'); }, 220);
    }
    whoOpen = name;
    syncStack();
  }
  // 收起角色介紹
  function closeWho() {
    if (!whoOpen) return;
    detail.classList.remove('open'); whoOpen = null; syncStack();
    markWho(myType);                                       // 測完的話，你的角色繼續框著
  }
  document.getElementById('whoBack').addEventListener('click', closeWho);
  // 結果裡的「看完整的角色介紹」：電腦版直接在右欄換成角色介紹，不用捲畫面
  document.getElementById('qSee').addEventListener('click', function (e) {
    if (!wide() || !myType) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (whoOpen !== myType) showWho(myType);
  });
  document.querySelectorAll('.who-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      if (whoOpen === b.dataset.who) { closeWho(); return; }
      showWho(b.dataset.who);
    });
  });
})();
