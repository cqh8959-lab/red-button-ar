// 問卷與評論區的設定：跑完 forms/create-forms.gs 之後，把「執行紀錄」裡印出來的那一段整個貼過來蓋掉就好。
// 留空白的，網站上會顯示「準備中」。
window.RB_FORMS = {
  pre: 'https://docs.google.com/forms/d/e/1FAIpQLSfDLDjIyQptIJCkMvG-e_WaKvAgogAe1OwdaOVzLFvX3jUgxA/viewform',   // 玩前問卷（網址）
  post: 'https://docs.google.com/forms/d/e/1FAIpQLSfVje7_9SY-I_NIwIieIGcl5TaqVseVCKS57sp6pooiSGBTxg/viewform',  // 玩後問卷（網址）
  // 評論區：網站上自己的留言框，送出後存進 Google 試算表（玩家不會離開網站）
  feedbackPost: '',                                            // 以 /formResponse 結尾的網址
  feedbackEntries: { name: '', role: '', score: '', text: '' } // 四個 entry.數字
};
