# LiaoChenStore

一個純靜態的 App 下載頁：把 APK 丟進來、改一行清單，推到 GitHub 就能用。
不用資料庫、不用後端、不用 build，手機電腦都能開。

---

## 一、五分鐘放上 GitHub

1. 到 GitHub 右上角 **＋ → New repository**
   - Repository name 打 `LiaoChenStore`（或任何名字）
   - 選 **Public**（Private 的 Pages 要付費）
   - 按 **Create repository**

2. 把這個資料夾裡的所有檔案上傳上去（網頁版最簡單）
   - 進入剛建立的 repo → **Add file → Upload files**
   - 把 `index.html`、`apps.js`、`assets/`、`apps/` 一起拖進去
   - 按 **Commit changes**

3. 開啟 Pages
   - repo → **Settings → Pages**
   - **Source** 選 `Deploy from a branch`
   - **Branch** 選 `main`、資料夾選 `/ (root)` → **Save**
   - 等 1～2 分鐘，網址會長這樣：
     `https://你的帳號.github.io/LiaoChenStore/`

4. 之後每次改東西，重新上傳覆蓋、等一分鐘，網站就更新了。

> 用 git 的人：
> ```bash
> git clone https://github.com/你的帳號/LiaoChenStore.git
> cd LiaoChenStore
> git add .
> git commit -m "上架新 App"
> git push
> ```

---

## 一之二、內容從哪裡來（現在只有一個來源：Google 文件）

網站**每次打開都直接讀你的 Google 文件**，不再等 GitHub Action。

- 文件：`https://docs.google.com/document/d/1gUR1n45CmJPpKFQ-JMTVguRpO4uDgrFsNLNvooD6agA/`
- 你改完文件 → 網站重新整理（或按右上角〔取得最新資料〕）就會看到
- 文件要開「知道連結的任何人可檢視」，不然網站讀不到
- 下載連結貼 Google Drive 的分享網址沒關係，網站會自動換成能直接下載的直連
- ICON 貼 Drive 連結也一樣會自動轉

### 〔取得最新資料〕按鈕

按一下會：

1. 立刻從 Google 文件重讀一次（這一頁馬上更新）
2. 如果設定過 GitHub 權杖，順便叫 GitHub 把 `sync-apps.yml` 跑一次，重新產生 `apps.json`

**第一次按**會跳出說明，貼一次權杖就好（存在你自己的瀏覽器，不會寫進這個 repo）：

- GitHub → Settings → Developer settings → Personal access tokens → **Fine-grained tokens**
- Repository access：只選這個 repo
- Permissions → **Actions: Read and write**（其他都不用給）
- 產生後貼進網站的輸入框

> 為什麼要權杖：GitHub 不允許匿名觸發 workflow。公開網頁裡放權杖等於送人，所以做成「你自己貼一次、只存在你裝置」。

> 不想設權杖也完全沒關係：按鈕照樣會把本頁內容更新到最新，只是不會叫 GitHub 跑那支 workflow。

### 上傳時注意

`.github/workflows/sync-apps.yml` 是隱藏資料夾，用網頁拖曳上傳常常會漏掉。要讓 GitHub 定時同步，記得把 `.github` 一起傳上去（用 git push 不會漏）。

---

## 二、上架一個新 App

### 方法 A：檔案直接放進 repo（適合 25MB 以內）

1. 把 APK 放進 `apps/` 資料夾，例如 `apps/mytool.apk`
2. 打開 `apps.js`，在 `apps: [ ... ]` 裡面複製一組、改內容：

```js
{
  id: 'mytool',
  name: '我的工具',
  icon: '',
  version: '1.0.0',
  size: '12.4 MB',
  updated: '2026-12-10',
  tag: '工具',
  desc: '一句話說明它做什麼。',
  url: 'apps/mytool.apk'
}
```

3. 上傳 → 完成。

### 方法 B：大檔案放 GitHub Releases（適合 100MB 以上的 APK）

1. repo → 右邊 **Releases → Create a new release**
2. Tag 打 `v1.0.0`，把 APK 拖進 Attachments，發布
3. 在 release 裡對檔案按右鍵 → **Copy link address**，貼到 `url`：

```js
url: 'https://github.com/你的帳號/LiaoChenStore/releases/download/v1.0.0/mytool.apk'
```

> GitHub 限制：單檔超過 100MB 不能直接放 repo，要用 Releases（單檔上限 2GB）。

---

## 二之二、改 Google Doc，網站自己更新（已內建）

網站預設會讀你的這份文件：

```
https://docs.google.com/document/d/1gUR1n45CmJPpKFQ-JMTVguRpO4uDgrFsNLNvooD6agA
```

**你要做的只有三件：**

1. 文件的共用設定改成「知道連結的任何人 → 檢視者」（現在已經是了）
2. 照下面的格式填內容
3. 把網站推上 GitHub

之後你在 Doc 改了什麼，**最多 10 分鐘**網站就自己更新（GitHub Actions 每 10 分鐘抓一次）。
想立刻更新：repo → **Actions → 同步 Google Doc 的 App 清單 → Run workflow**。

> 換一份文件的話：改 `tools/gen_apps.py` 最上面的 `DOC_ID`，或改 `apps.js` 裡的 `docId`。

### 文件格式（照這個填，`-` 一行分隔每個 App）

```
名稱：看片俠
最新版本：1.0.11
更新日期：2026-12-08
說明：把片源集中在一起搜，找到直接在 App 裡播。
ICON連結：
下載連結：apps/kanpianxia.apk
-
名稱：第二個 App
最新版本：1.0.0
更新日期：2026-12-10
說明：一句話說明。
ICON連結：https://..../icon.png
下載連結：https://github.com/.../app.apk
```

・`ICON連結` 留空就用名稱第一個字當圖示
・`下載連結` 可以寫 `apps/xxx.apk`（檔案放在 repo 裡），也可以貼完整的 GitHub Releases 網址
・日期 `2026/12/8`、`2026-12-08`、`2026年12月8日` 三種寫法都認
・標題（名稱）留空的那一段會被跳過，不會變成空白卡片

> 還沒填內容時，網站會顯示 `apps.js` 裡的本機清單（現在是看片俠），不會開天窗。

### 為什麼不讓網頁直接抓 Doc

Google 的文件匯出網址沒有開放跨域（CORS），瀏覽器直接抓一定失敗。
所以有兩條路：**GitHub Actions 定時抓**（已內建，不用管）或 **Apps Script 即時查**（下面）。

### 想要即時更新：Apps Script（可選）

1. 開 https://script.google.com → 新增專案
2. 貼上 `tools/apps-script.gs.txt` 的內容（裡面已填好你的 DOC_ID）
3. 部署 → 新增部署作業 → 類型「網頁應用程式」
   執行身分：**我**　存取權：**任何人**
4. 複製 `/exec` 結尾的網址，貼到 `apps.js` 的 `feed: ''` 裡面

填了 `feed` 之後會優先讀它，不用等 Action。

### 文件裡多一個標題，網站就多一個區塊

標題寫成下面任一種都可以（前後空行不影響）：

```
【公告】          [公告]          # 公告          == 公告 ==
```

規則很簡單：

* **標題底下有「名稱：」那組資料** → 會變成一排 App 卡片
* **標題底下一段文字** → 會變成一個文字卡（保留換行，單獨一行的 `-` 畫成細線）
* **標題底下只有空的「名稱：」欄位** → 當作還沒填，不顯示

所以你要加「公告」「關於」「贊助」「常見問題」什麼的，直接在文件加一個標題就好，網站會自己長出來，不用改程式。

例子：

```
【App 下載】
名稱：看片俠
最新版本：1.0.11
...
-
名稱：記帳小幫手
...

【公告】
這週末伺服器維護，下載可能慢一點。

【關於】
這是我自己做的一些小工具，覺得好用就分享給朋友。
```

搜尋的時候文字區塊會自動讓開，只顯示符合的 App；清掉關鍵字就又回來。


---

## 三、畫面上的欄位怎麼改

打開 `apps.js`，最上面那一段：

```js
title: 'LiaoChenStore',   // 網站名字（在左上角）
line:  '',                // 填了會出現「LINE：xxx」按鈕，點一下複製
ig:    '',                // 填了會出現「IG 私訊」按鈕（貼完整網址）
note:  '有問題、想許願功能，直接私訊我。'
```

每個 App 的欄位：

| 欄位 | 說明 |
|---|---|
| `name` | App 名稱 |
| `icon` | 圖示網址，留空就用名稱第一個字 |
| `version` | 版本號，例如 `1.0.11` |
| `size` | 檔案大小，照實際寫 |
| `updated` | 上架日期 `YYYY-MM-DD` |
| `tag` | 分類，會自動出現在上面的分類列 |
| `desc` | 一句話說明 |
| `url` | 下載位置（相對路徑或完整網址） |
| `isNew` | 寫 `true` 會標上「新上架」 |

---

## 四、想自己主機托管

純靜態，把整個資料夾丟到任何地方都能跑（Nginx、Cloudflare Pages、Vercel、Netlify 都行）。
`index.html` 直接雙擊也能開，但下載 APK 建議用 http 開，`file://` 有些瀏覽器會擋。

---

## 檔案結構

```
LiaoChenStore/
├─ index.html          頁面本體
├─ apps.js             ← 要改的就是這個（App 清單、聯絡方式）
├─ assets/
│  ├─ style.css        樣式
│  └─ app.js           前端邏輯（篩選、搜尋、複製連結）
└─ apps/
   └─ kanpianxia.apk   放 APK 的地方
```
