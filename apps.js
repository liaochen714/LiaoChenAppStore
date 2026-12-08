/* 商店資料
 *
 * ── 兩種用法，挑一種就好 ──
 *
 * 【A】想改內容不用碰程式（推薦）
 *   把 Google Doc 的公開連結貼到下面的 feed，或整段文字貼到 rawText。
 *   格式：
 *     名稱：看片俠
 *     最新版本：1.0.11
 *     更新日期：2026-12-08
 *     說明：把片源集中在一起搜，找到直接在 App 裡播。
 *     ICON連結：
 *     下載連結：apps/kanpianxia.apk
 *     -
 *     名稱：第二個 App
 *     ...
 *
 * 【B】直接把清單寫在下面的 apps 陣列（最快，改完存檔就好）
 *
 * 抓不到 feed 時會自動退回 apps 陣列，網站不會開天窗。
 */

window.STORE = {
  title: 'LiaoChenStore',

  /* 你的 Google Doc（網站會用 GitHub Action 定時同步它，見 README） */
  docId: '1gUR1n45CmJPpKFQ-JMTVguRpO4uDgrFsNLNvooD6agA',

  /* 有部署 Apps Script 才需要填（填了就優先讀它，比 Action 即時） */
  feed: '',

  /* 或者把「名稱：…」那整段文字直接貼在這兩個引號之間 */
  rawText: '',

  /* 聯絡方式（留空就不顯示對應按鈕） */
  line: '',
  ig: '',
  note: '有問題、想許願功能，直接私訊我。',

  /* 本機清單 */
  apps: [
    {
      id: 'kanpianxia',
      name: '看片俠',
      icon: 'assets/icon-512.png',
      version: '1.0.11',
      size: '3.0 MB',
      updated: '2026-12-08',
      tag: '影音',
      desc: '把片源集中在一起搜，找到直接在 App 裡播，不會跳去別人的網站。支援下載、倍速、收藏。',
      url: 'apps/kanpianxia.apk'
    }
  ]
};
