/* LiaoChenStore · 前端
   沒有框架、沒有建置步驟：把整個資料夾丟上 GitHub Pages 就能跑。 */
(function () {
  'use strict';

  var S = window.STORE || {};
  var BLOCKS = Array.isArray(S.apps) && S.apps.length
    ? [{ title: '', kind: 'apps', apps: S.apps.slice(), text: '' }]
    : [];
  var CAT = '全部';
  var KEY = '';

  /* ─────────────────────────────────────────────
     把「名稱：…」那種文字格式解析成 App 清單
     欄位：名稱 / 最新版本 / 更新日期 / 說明 / ICON連結 / 下載連結（分類 optional）
     區塊之間用一行「-」分隔
     ───────────────────────────────────────────── */
  function normDate(v) {
    var t = String(v || '').trim();
    var m = t.match(/(\d{4})[\/\-.年](\d{1,2})[\/\-.月](\d{1,2})/);
    if (m) {
      var mm = ('0' + m[2]).slice(-2), dd = ('0' + m[3]).slice(-2);
      return m[1] + '-' + mm + '-' + dd;
    }
    return t;
  }

  function parseFeed(text) {
    var out = [], cur = null;
    String(text || '').replace(/\r/g, '').split('\n').forEach(function (line) {
      var t = line.trim();
      if (!t) return;

      // 分隔線
      if (/^[-－—=_]{1,6}$/.test(t)) { if (cur && cur.name) out.push(cur); cur = null; return; }

      var m = t.match(/^([^：:]{1,14})[：:]\s*(.*)$/);
      if (!m) {
        if (cur && cur.desc) cur.desc += ' ' + t;   // 說明換行的續行
        return;
      }
      var k = m[1].trim(), v = m[2].trim();

      if (/^(名稱|名称|name)$/i.test(k)) {
        if (cur && cur.name) out.push(cur);
        cur = { name: v };
        return;
      }
      if (!cur) cur = {};

      if (/^(最新版本|版本|version)$/i.test(k)) cur.version = v.replace(/^v/i, '');
      else if (/^(更新日期|日期|updated?)$/i.test(k)) cur.updated = normDate(v);
      else if (/^(說明|说明|描述|desc|介绍|介紹)$/i.test(k)) cur.desc = v;
      else if (/^(icon|ICON|圖示|图示|圖標|图标)/.test(k) || /icon/i.test(k)) cur.icon = v;
      else if (/^(分類|分类|tag)$/i.test(k)) cur.tag = v;
      else if (/^(下載連結|下载链接|下載|下载|連結|链接|網址|网址|url|download)$/i.test(k)) cur.url = v;
    });
    if (cur && cur.name) out.push(cur);
    return out.filter(function (a) { return a && a.name; });
  }

  /* 一行是不是「區塊標題」： 【公告】 / [公告] / # 公告 / == 公告 == */
  function headingOf(line) {
    var t = line.trim();
    var m;
    if ((m = t.match(/^【(.{1,24})】$/))) return m[1].trim();
    if ((m = t.match(/^\[(.{1,24})\]$/))) return m[1].trim();
    if ((m = t.match(/^#{1,4}\s*(.{1,24})$/))) return m[1].trim();
    if ((m = t.match(/^={2,}\s*(.{1,24}?)\s*={2,}$/))) return m[1].trim();
    return '';
  }

  /* 只有「名稱：」「說明：」這種空欄位、沒有半點內容 → 當成還沒填 */
  function isEmptyTemplate(t) {
    var lines = String(t || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
    if (!lines.length) return true;
    return lines.every(function (x) { return /^[^：:]{1,14}[：:]\s*$/.test(x); });
  }

  /* 把整份文件切成區塊；每個區塊自己判斷是「App 清單」還是「純文字」 */
  function parseDoc(text) {
    var raw = String(text || '').replace(/\r/g, '');
    var blocks = [], cur = { title: '', lines: [] };
    raw.split('\n').forEach(function (line) {
      var h = headingOf(line);
      if (h) {
        if (cur.lines.join('').trim() || cur.title) blocks.push(cur);
        cur = { title: h, lines: [] };
        return;
      }
      cur.lines.push(line);
    });
    if (cur.lines.join('').trim() || cur.title) blocks.push(cur);

    var out = [];
    blocks.forEach(function (b) {
      var body = b.lines.join('\n');
      var apps = parseFeed(body);
      if (apps.length) {
        out.push({ title: b.title, kind: 'apps', apps: apps, text: '' });
      } else {
        var t = body.replace(/^\s*[-－—=_]{1,6}\s*$/gm, '').trim();
        if (!isEmptyTemplate(t)) out.push({ title: b.title, kind: 'text', apps: [], text: t });
        else if (b.title) out.push({ title: b.title, kind: 'text', apps: [], text: '' });
      }
    });
    if (!out.length) {
      var a = parseFeed(raw);
      if (a.length) out.push({ title: '', kind: 'apps', apps: a, text: '' });
    }
    return out;
  }

  /* 全部 App（搜尋、分類、數量都靠這個） */
  function allApps() {
    var out = [];
    BLOCKS.forEach(function (b) { if (b.kind === 'apps') out = out.concat(b.apps || []); });
    return out;
  }

  /* 把 feed 抓回來的東西轉成區塊 */
  function toBlocks(raw) {
    if (typeof raw === 'string') {
      var t = raw.trim();
      if (t.charAt(0) === '{' || t.charAt(0) === '[') {
        try {
          var j = JSON.parse(t);
          var r = toBlocks(j);
          if (r && r.length) return r;
        } catch (e) {}
      }
      return parseDoc(t);
    }
    if (Array.isArray(raw)) return [{ title: '', kind: 'apps', apps: raw, text: '' }];
    if (raw && Array.isArray(raw.blocks)) {
      return raw.blocks.map(function (b) {
        if (Array.isArray(b.apps) && b.apps.length) {
          return { title: b.title || '', kind: 'apps', apps: b.apps, text: '' };
        }
        return { title: b.title || '', kind: 'text', apps: [], text: String(b.text || '') };
      });
    }
    if (raw && Array.isArray(raw.apps)) return [{ title: '', kind: 'apps', apps: raw.apps, text: '' }];
    if (raw && typeof raw.text === 'string') return parseDoc(raw.text);
    return [];
  }

  /* Google Drive 的分享連結（…/file/d/ID/view）要換成能直接下載的直連，
     不然按「下載 APK」只會開 Drive 的預覽頁。 */
  function driveId(u) {
    var s = String(u || '');
    var m = s.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?[^#]*id=)([A-Za-z0-9_\-]{20,})/);
    if (m) return m[1];
    m = s.match(/[?&]id=([A-Za-z0-9_\-]{20,})/);
    return m ? m[1] : '';
  }
  function directLink(u) {
    var s = String(u || '').trim();
    var id = driveId(s);
    if (!id) return s;
    if (/\.(png|jpe?g|webp|gif|svg)(\?|$)/i.test(s)) return s;
    return 'https://drive.google.com/uc?export=download&id=' + id;
  }
  function iconLink(u) {
    var s = String(u || '').trim();
    var id = driveId(s);
    if (!id) return s;
    return 'https://drive.google.com/thumbnail?id=' + id + '&sz=w512';
  }

  /* 文件裡貼的是 Drive 分享連結也沒關係，這裡統一轉成能用的網址 */
  function normalize(blocks) {
    (blocks || []).forEach(function (b) {
      (b.apps || []).forEach(function (a) {
        if (a.url) a.url = directLink(a.url);
        if (a.icon) a.icon = iconLink(a.icon);
      });
    });
    return blocks;
  }

  /* 讀資料：直接讀 Google Doc，這是唯一來源。
     Doc 的匯出網址有開 CORS，瀏覽器可以直連，不需要任何中轉。
     連不上時才退回站上的 apps.json（上次同步的內容），至少不會開天窗。 */
  function loadApps(cb) {
    function fallback() {
      fetch('apps.json', { cache: 'no-store' })
        .then(function (r) { if (!r.ok) throw new Error('no json'); return r.json(); })
        .then(function (j) {
          var b = normalize(toBlocks(j));
          if (b.length) BLOCKS = b;
          cb(false);
        })
        .catch(function () { cb(false); });
    }

    var docId = String(S.docId || '').trim();
    if (!docId) return fallback();

    var url = 'https://docs.google.com/document/d/' + docId +
      '/export?format=txt&_=' + Date.now();

    var ctl = null, timer = null;
    try { ctl = new AbortController(); } catch (e) {}
    if (ctl) timer = setTimeout(function () { try { ctl.abort(); } catch (e) {} }, 9000);

    fetch(url, { cache: 'no-store', signal: ctl ? ctl.signal : undefined })
      .then(function (r) { if (!r.ok) throw new Error('doc ' + r.status); return r.text(); })
      .then(function (txt) {
        if (timer) clearTimeout(timer);
        var b = normalize(parseDoc(txt));
        if (b && b.length) { BLOCKS = b; cb(true); }
        else fallback();
      })
      .catch(function () {
        if (timer) clearTimeout(timer);
        fallback();
      });
  }

  var $ = function (id) { return document.getElementById(id); };
  var blocksEl = $('blocks'), catsEl = $('cats'), emptyEl = $('empty'), qEl = $('q');

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function toast(m) {
    var t = $('toast');
    if (!t) return;
    t.textContent = m;
    t.classList.add('on');
    clearTimeout(t._h);
    t._h = setTimeout(function () { t.classList.remove('on'); }, 1800);
  }

  /* 分類列：全部 + 資料裡出現過的 tag */
  function renderCats() {
    var tags = [];
    allApps().forEach(function (a) {
      if (a.tag && tags.indexOf(a.tag) < 0) tags.push(a.tag);
    });
    var all = ['全部'].concat(tags);
    catsEl.innerHTML = all.map(function (c) {
      return '<button class="cat' + (c === CAT ? ' on' : '') + '" data-c="' + esc(c) + '">' + esc(c) + '</button>';
    }).join('');
  }

  /* 卡片 */
  function card(a) {
    var icon = a.icon
      ? '<div class="icon"><img src="' + esc(a.icon) + '" alt="" loading="lazy" onerror="this.remove()"></div>'
      : '<div class="icon">' + esc((a.name || '?').trim().charAt(0)) + '</div>';

    var meta = [];
    if (a.version) meta.push('v' + esc(a.version));
    if (a.size) meta.push(esc(a.size));
    if (a.updated) meta.push(esc(a.updated));

    var tag = a.tag
      ? '<span class="tag' + (a.isNew ? ' new' : '') + '">' + esc(a.isNew ? '新上架' : a.tag) + '</span>'
      : '';

    var dl = a.url
      ? '<a class="dl" href="' + esc(a.url) + '" download rel="noopener">' +
        '<svg viewBox="0 0 24 24"><path d="M12 4v11"></path><path d="M7 12l5 5 5-5"></path><path d="M5 20h14"></path></svg>下載 APK</a>'
      : '<button class="dl" data-nolink="1">還沒放檔案</button>';

    var copy = a.url
      ? '<button class="ghost" data-copy="' + esc(location.origin + location.pathname.replace(/[^/]*$/, '') + a.url) + '">複製連結</button>'
      : '';

    return '<article class="app">' + icon +
      '<div class="body">' +
        '<div class="title"><b>' + esc(a.name || '未命名') + '</b>' + tag + '</div>' +
        '<div class="meta">' + meta.join('<span class="sep"></span>') + '</div>' +
        (a.desc ? '<p class="desc">' + esc(a.desc) + '</p>' : '') +
        '<div class="acts">' + dl + copy + '</div>' +
      '</div></article>';
  }

  function matchFilter(a) {
    var k = KEY.trim().toLowerCase();
    if (CAT !== '全部' && a.tag !== CAT) return false;
    if (!k) return true;
    return ((a.name || '') + ' ' + (a.desc || '') + ' ' + (a.tag || '')).toLowerCase().indexOf(k) >= 0;
  }

  function sectionHead(t) {
    return t ? '<h2 class="bh">' + esc(t) + '</h2>' : '';
  }

  /* 純文字區塊：保留原本換行，空行分段，單獨一行的「-」畫成一條細線 */
  function paragraph(t) {
    return String(t || '')
      .split(/\n/)
      .map(function (line) {
        var x = line.trim();
        if (!x) return '<span class="gap"></span>';
        if (/^[-－—=_]{1,6}$/.test(x)) return '<span class="hr"></span>';
        return '<p>' + esc(x) + '</p>';
      })
      .join('');
  }

  function render() {
    var filtering = (CAT !== '全部') || !!KEY.trim();
    var html = '', shown = 0, texts = 0;

    BLOCKS.forEach(function (b) {
      if (b.kind === 'apps') {
        var rows = (b.apps || []).filter(matchFilter);
        if (!rows.length) return;
        shown += rows.length;
        html += sectionHead(b.title) +
          '<section class="list">' + rows.map(card).join('') + '</section>';
      } else {
        if (filtering) return;              // 搜尋中就別讓說明擋路
        if (!b.text && !b.title) return;
        texts++;
        html += sectionHead(b.title) + '<div class="textblock">' + paragraph(b.text) + '</div>';
      }
    });

    blocksEl.innerHTML = html;
    emptyEl.hidden = !(shown === 0 && texts === 0);
    $('stCount').textContent = allApps().length;

    // 最新上架：取日期最大那一筆
    var newest = null;
    allApps().forEach(function (a) {
      if (!a.updated) return;
      if (!newest || a.updated > newest) newest = a.updated;
    });
    $('stSize').textContent = newest ? newest : '-';
  }

  /* 分類點擊 */
  catsEl.addEventListener('click', function (e) {
    var b = e.target.closest('.cat');
    if (!b) return;
    CAT = b.getAttribute('data-c');
    Array.prototype.forEach.call(catsEl.children, function (x) {
      x.classList.toggle('on', x === b);
    });
    render();
  });

  /* 搜尋（打字即時篩選） */
  qEl.addEventListener('input', function () {
    KEY = qEl.value || '';
    render();
  });

  /* 卡片上的按鈕 */
  blocksEl.addEventListener('click', function (e) {
    var copy = e.target.closest('[data-copy]');
    if (copy) {
      var u = copy.getAttribute('data-copy');
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u);
        else {
          var t = document.createElement('textarea');
          t.value = u; t.style.position = 'fixed'; t.style.opacity = '0';
          document.body.appendChild(t); t.select(); document.execCommand('copy');
          document.body.removeChild(t);
        }
        toast('連結已複製');
      } catch (err) { toast('複製失敗，長按按鈕複製'); }
      return;
    }
    var nolink = e.target.closest('[data-nolink]');
    if (nolink) toast('這個 App 還沒上傳檔案');
  });

  /* 聯絡區 */
  function renderContact() {
    var box = $('contact');
    var links = [];
    if (S.ig) links.push('<a class="ghost" href="' + esc(S.ig) + '" target="_blank" rel="noopener">IG 私訊</a>');
    if (S.line) links.push('<button class="ghost" data-line="' + esc(S.line) + '">LINE：' + esc(S.line) + '</button>');
    if (!links.length) { box.hidden = true; return; }
    box.hidden = false;
    box.innerHTML = '<div class="ct"><b>要什麼 App、哪裡有問題</b><span>' + esc(S.note || '直接找我') + '</span></div>' +
      '<div class="links">' + links.join('') + '</div>';

    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-line]');
      if (!b) return;
      var id = b.getAttribute('data-line');
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(id);
        else {
          var t = document.createElement('textarea');
          t.value = id; t.style.position = 'fixed'; t.style.opacity = '0';
          document.body.appendChild(t); t.select(); document.execCommand('copy');
          document.body.removeChild(t);
        }
        toast('LINE ID 已複製');
      } catch (err) { toast('LINE：' + id); }
    });
  }

  /* 回到頂部 */
  function bindTop() {
    var b = $('totop');
    window.addEventListener('scroll', function () {
      b.classList.toggle('on', window.scrollY > 520);
    }, { passive: true });
    b.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  }

  /* ══════════ 取得最新資料 ══════════
     按一下會做兩件事：
       1. 立刻從 Google 文件重讀一次，這一頁馬上換成最新內容
       2. 如果設過權杖，順便叫 GitHub 把 workflow 跑一次（產生站上的 apps.json）
     權杖只存在這台裝置的瀏覽器裡，不會寫進程式、也不會傳給別人。 */
  function inferRepo() {
    if (S.repo) return String(S.repo).trim();
    var host = location.hostname || '';
    if (!/\.github\.io$/i.test(host)) return '';
    var owner = host.split('.')[0];
    var seg = (location.pathname || '').split('/').filter(Boolean)[0] || '';
    return seg ? owner + '/' + seg : '';
  }

  function ghToken() {
    var t = '';
    try { t = localStorage.getItem('lc_gh_token') || ''; } catch (e) {}
    return t || String(S.token || '');
  }

  function openGhPanel(msg) {
    var p = $('ghPanel');
    if (!p) return;
    p.hidden = false;
    var m = $('ghMsg');
    if (m) m.textContent = msg || '';
    var t = $('ghToken');
    if (t) { try { t.value = ghToken(); } catch (e) {} }
  }

  window.ghClose = function () {
    var p = $('ghPanel');
    if (p) p.hidden = true;
    try { localStorage.setItem('lc_gh_skip', '1'); } catch (e) {}
  };

  function dispatchWorkflow(token, cb) {
    var repo = inferRepo();
    if (!repo) return cb('找不到儲存庫（在 apps.js 補上 repo: "帳號/專案"）');

    function fire(branch) {
      fetch('https://api.github.com/repos/' + repo + '/actions/workflows/' +
            encodeURIComponent(S.workflow || 'sync-apps.yml') + '/dispatches', {
        method: 'POST',
        headers: {
          'Accept': 'application/vnd.github+json',
          'Authorization': 'Bearer ' + token,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ ref: branch })
      }).then(function (r) {
        if (r.status === 204) return cb(null);
        return r.text().then(function (t) {
          var msg = '';
          try { msg = (JSON.parse(t) || {}).message || ''; } catch (e) {}
          cb(msg || ('HTTP ' + r.status));
        });
      }).catch(function (e) { cb('連不上 GitHub（' + e.message + '）'); });
    }

    if (S.branch) return fire(S.branch);
    // 沒指定分支就問 GitHub 這個儲存庫的預設分支，免得 main / master 猜錯
    fetch('https://api.github.com/repos/' + repo, { headers: { 'Accept': 'application/vnd.github+json' } })
      .then(function (r) { return r.json(); })
      .then(function (j) { fire((j && j.default_branch) || 'main'); })
      .catch(function () { fire('main'); });
  }

  window.ghSave = function () {
    var el = $('ghToken');
    var v = el ? String(el.value || '').trim() : '';
    var m = $('ghMsg');
    if (!v) { if (m) m.textContent = '還沒貼上權杖。'; return; }
    try { localStorage.setItem('lc_gh_token', v); } catch (e) {}
    if (m) m.textContent = '正在請 GitHub 執行…';
    dispatchWorkflow(v, function (err) {
      if (err) { if (m) m.textContent = '沒成功：' + err; return; }
      if (m) m.textContent = '已送出。GitHub 大約一分鐘跑完，之後再按一次「取得最新資料」就會看到。';
      toast('已請 GitHub 同步');
    });
  };

  window.getLatest = function () {
    var btn = $('refreshBtn');
    if (btn) btn.classList.add('busy');
    var old = BLOCKS;
    loadApps(function (fromDoc) {
      if (!fromDoc) BLOCKS = old;        // 沒抓到就維持畫面上原本的，別被舊快取蓋掉
      renderCats();
      render();
      if (btn) btn.classList.remove('busy');
      toast(fromDoc ? '內容已更新' : '這次沒連上 Google 文件，先留著原本的內容');
      var tk = ghToken();
      if (tk) {
        dispatchWorkflow(tk, function (err) {
          if (err) toast('內容已更新；GitHub 同步沒成功：' + err);
          else toast('內容已更新，也請 GitHub 同步了一次');
        });
      } else {
        var skip = false;
        try { skip = localStorage.getItem('lc_gh_skip') === '1'; } catch (e) {}
        if (!skip) openGhPanel('');
      }
    });
  };

  $('yr').textContent = new Date().getFullYear();
  bindTop();
  renderContact();

  // 先把頁面骨架畫出來（清單可能還在路上），抓不到就顯示本機清單
  renderCats();
  render();

  loadApps(function () {
    CAT = '全部';
    renderCats();
    render();
  });
})();
