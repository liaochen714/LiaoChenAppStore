#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
把 Google Doc 的 App 清單轉成 apps.json。

給 GitHub Actions 用：每 10 分鐘抓一次文件，有變動就更新 apps.json，
網站讀同一個 repo 裡的 apps.json（同源，不會有跨域問題）。

也可以在電腦上手動跑：
    python3 tools/gen_apps.py            # 讀環境變數或下面的 DOC_ID
    python3 tools/gen_apps.py 輸出檔路徑
"""

import json
import os
import re
import sys
import urllib.request

DOC_ID = os.environ.get("DOC_ID", "1gUR1n45CmJPpKFQ-JMTVguRpO4uDgrFsNLNvooD6agA")
OUT = sys.argv[1] if len(sys.argv) > 1 else "apps.json"

KEYS = {
    "name": ("名稱", "名称", "name"),
    "version": ("最新版本", "版本", "version"),
    "updated": ("更新日期", "日期", "updated"),
    "desc": ("說明", "说明", "描述", "desc"),
    "icon": ("ICON連結", "ICON链接", "ICON", "圖示", "图示", "icon"),
    "url": ("下載連結", "下载链接", "下載", "下载", "連結", "链接", "url"),
    "tag": ("分類", "分类", "tag"),
}


def fetch(url: str) -> str:
    req = urllib.request.Request(url, headers={
        "User-Agent": "Mozilla/5.0 (compatible; LiaoChenStore/1.0)"
    })
    with urllib.request.urlopen(req, timeout=30) as r:
        raw = r.read()
    for enc in ("utf-8-sig", "utf-8", "big5"):
        try:
            return raw.decode(enc)
        except UnicodeDecodeError:
            continue
    return raw.decode("utf-8", "replace")


def norm_date(v: str) -> str:
    m = re.search(r"(\d{4})[/\-.年](\d{1,2})[/\-.月](\d{1,2})", v or "")
    if m:
        return "%s-%02d-%02d" % (m.group(1), int(m.group(2)), int(m.group(3)))
    return (v or "").strip()


def field_of(key: str):
    k = (key or "").strip()
    for name, aliases in KEYS.items():
        for a in aliases:
            if k == a or k.upper() == a.upper():
                return name
    return None


def parse(text: str):
    out, cur = [], None
    for line in (text or "").replace("\r", "").split("\n"):
        t = line.strip()
        if not t:
            continue
        if re.fullmatch(r"[-－—=_]{1,6}", t):
            if cur and cur.get("name"):
                out.append(cur)
            cur = None
            continue
        m = re.match(r"^([^：:]{1,14})[：:]\s*(.*)$", t)
        if not m:
            if cur and cur.get("desc"):
                cur["desc"] += " " + t
            continue
        k, v = m.group(1).strip(), m.group(2).strip()
        f = field_of(k)
        if f is None:
            continue
        if f == "name":
            if cur and cur.get("name"):
                out.append(cur)
            cur = {"name": v}
            continue
        if cur is None:
            cur = {}
        if not v:
            continue
        if f == "version":
            cur["version"] = v.lstrip("vV")
        elif f == "updated":
            cur["updated"] = norm_date(v)
        else:
            cur[f] = v
    if cur and cur.get("name"):
        out.append(cur)

    clean = []
    for a in out:
        if not a.get("name"):
            continue
        a.setdefault("url", "")
        a.setdefault("desc", "")
        clean.append(a)
    return clean


# ── 區塊：文件裡出現「【公告】」「# 關於」這種標題就自動長一個區塊 ──

HEAD_RE = [
    re.compile(r"^【(.{1,24})】$"),
    re.compile(r"^\[(.{1,24})\]$"),
    re.compile(r"^#{1,4}\s*(.{1,24})$"),
    re.compile(r"^={2,}\s*(.{1,24}?)\s*={2,}$"),
]


def heading_of(line: str) -> str:
    t = (line or "").strip()
    for r in HEAD_RE:
        m = r.match(t)
        if m:
            return m.group(1).strip()
    return ""


def is_empty_template(t: str) -> bool:
    lines = [x.strip() for x in (t or "").split("\n") if x.strip()]
    if not lines:
        return True
    return all(re.match(r"^[^：:]{1,14}[：:]\s*$", x) for x in lines)


def parse_blocks(text: str):
    """回傳 [{title, kind:'apps'|'text', apps:[...]|text:'...'}]"""
    blocks, cur = [], {"title": "", "lines": []}
    for line in (text or "").replace("\r", "").split("\n"):
        h = heading_of(line)
        if h:
            if "".join(cur["lines"]).strip() or cur["title"]:
                blocks.append(cur)
            cur = {"title": h, "lines": []}
            continue
        cur["lines"].append(line)
    if "".join(cur["lines"]).strip() or cur["title"]:
        blocks.append(cur)

    out = []
    for b in blocks:
        body = "\n".join(b["lines"])
        apps = parse(body)
        if apps:
            out.append({"title": b["title"], "kind": "apps", "apps": apps})
        else:
            t = re.sub(r"^\s*[-－—=_]{1,6}\s*$", "", body, flags=re.M).strip()
            if not is_empty_template(t):
                out.append({"title": b["title"], "kind": "text", "text": t})
            elif b["title"]:
                out.append({"title": b["title"], "kind": "text", "text": ""})
    if not out:
        apps = parse(text)
        if apps:
            out.append({"title": "", "kind": "apps", "apps": apps})
    return out


def main():
    url = "https://docs.google.com/document/d/%s/export?format=txt" % DOC_ID
    try:
        text = fetch(url)
    except Exception as e:
        print("抓文件失敗：%s" % e, file=sys.stderr)
        print("保留原本的 apps.json（不覆蓋）")
        return 0

    blocks = parse_blocks(text)
    if not blocks:
        print("文件裡沒有可用的內容（或還沒填），保留原本的 apps.json")
        return 0

    data = {"synced": True, "blocks": blocks}
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

    n_apps = sum(len(b.get("apps", [])) for b in blocks)
    print("寫出 %s：%d 個區塊、%d 個 App" % (OUT, len(blocks), n_apps))
    for b in blocks:
        if b["kind"] == "apps":
            print(" · [%s] App x%d" % (b["title"] or "未命名", len(b["apps"])))
            for a in b["apps"]:
                print("     - %s v%s" % (a.get("name"), a.get("version", "-")))
        else:
            print(" · [%s] 文字 %d 字" % (b["title"] or "未命名", len(b["text"])))
    return 0


if __name__ == "__main__":
    sys.exit(main())
