#!/usr/bin/env python3
"""Build the explicitly selected pages; never recursively crawl navigation."""
import concurrent.futures
import hashlib
import html
import json
import mimetypes
import os
import re
import time
from collections import defaultdict
from datetime import datetime
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit, urlunsplit
from zoneinfo import ZoneInfo

import requests
import tinycss2
from bs4 import BeautifulSoup, Comment

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "offline"
CACHE = ROOT / ".clone-work/downloads"
ORIGIN = "https://altegrosky.ru"
UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Safari/537.36"
BLOCKED = re.compile(r"metrika|mc\.yandex|calltracking|callscoring|call-tracking|sales-ninja|clickfraud|webhooks\.i-media|googletagmanager|google-analytics|recaptcha|smartcaptcha|smartCaptcha|jivosite|top\.mail\.ru", re.I)
MAP_HOST = re.compile(r"(^|\.)(googleapis\.com|gstatic\.com|google\.com|googleusercontent\.com)$")
EXTENSION = re.compile(r"\.(?:css|js|png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|eot|otf|pdf|zip|7z|docx?|xlsx?|mp4|webm)$", re.I)
ATTACHMENT = re.compile(r"\.(?:pdf|zip|7z|docx?|xlsx?)$", re.I)
URL_IN_CODE = re.compile(r'''(?P<q>["'])(?P<u>(?:https?://|//|/)(?:[^"'<>\s\\]|\\/)+)(?P=q)''')
CONFIG = json.loads((ROOT / "config/pages.json").read_text())
PAGES = {ORIGIN + x["path"]: x["file"] for x in CONFIG}


def canonical(url, base=ORIGIN + "/"):
    value = html.unescape(url).strip().replace("\\/", "/")
    if not value or value.startswith(("#", "data:", "blob:", "javascript:", "mailto:", "tel:")):
        return None
    u = urlsplit(urljoin(base, value))
    if u.scheme not in {"http", "https"}:
        return None
    return urlunsplit((u.scheme, u.netloc.lower(), unquote(u.path), u.query, ""))


def relative(target, source):
    return os.path.relpath(target, Path(source).parent).replace(os.sep, "/")


def fetch(url):
    key = hashlib.sha256(url.encode()).hexdigest()
    datafile, metafile = CACHE / key, CACHE / (key + ".json")
    if datafile.exists() and metafile.exists():
        return datafile.read_bytes(), json.loads(metafile.read_text())
    error = None
    for attempt in range(3):
        try:
            r = requests.get(url, headers={"User-Agent": UA}, timeout=(10, 35))
            r.raise_for_status()
            if len(r.content) > 95 * 1024 * 1024:
                raise ValueError("Resource exceeds the per-file GitHub size budget")
            metadata = {"url": url, "final_url": r.url, "status": r.status_code, "content_type": r.headers.get("Content-Type", ""), "bytes": len(r.content), "sha256": hashlib.sha256(r.content).hexdigest()}
            datafile.write_bytes(r.content)
            metafile.write_text(json.dumps(metadata, ensure_ascii=False))
            return r.content, metadata
        except Exception as exc:
            error = exc
            if attempt < 2:
                time.sleep(0.4 * (attempt + 1))
    raise RuntimeError(f"{url}: {error}")


class Assets:
    def __init__(self):
        self.pending = set()
        self.data = {}
        self.failed = {}
        self.paths = {}

    def add(self, raw, base):
        url = canonical(raw, base)
        if not url or BLOCKED.search(url) or (urlsplit(url).hostname or "") in {"maps.googleapis.com", "maps.gstatic.com"}:
            return None
        if url not in self.data and url not in self.failed:
            self.pending.add(url)
        return url

    def scan_css(self, css, base):
        def walk(tokens):
            is_import = False
            for token in tokens:
                if token.type == "at-keyword" and token.value.lower() == "import":
                    is_import = True
                elif token.type == "url":
                    self.add(token.value, base)
                    is_import = False
                elif token.type == "string" and is_import:
                    self.add(token.value, base)
                    is_import = False
                elif token.type == "function":
                    if token.lower_name == "url":
                        for item in token.arguments:
                            if item.type == "string":
                                self.add(item.value, base)
                    else:
                        walk(token.arguments)
                elif hasattr(token, "content"):
                    walk(token.content)
        walk(tinycss2.parse_component_value_list(css))

    def scan_code(self, code, base):
        for m in URL_IN_CODE.finditer(code.replace("\\/", "/")):
            url = m.group("u")
            if EXTENSION.search(urlsplit(url).path) and "*" not in url:
                self.add(url, base)

    def drain(self):
        while self.pending:
            batch = sorted(self.pending)
            self.pending.clear()
            with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
                futures = {pool.submit(fetch, url): url for url in batch}
                for future in concurrent.futures.as_completed(futures):
                    url = futures[future]
                    try:
                        body, meta = future.result()
                        self.data[url] = (body, meta)
                        ext = Path(urlsplit(url).path).suffix.lower()
                        if body.startswith(b"wOF2"):
                            ext = ".woff2"
                        elif body.startswith(b"wOFF"):
                            ext = ".woff"
                        elif body.startswith(b"\x00\x01\x00\x00"):
                            ext = ".ttf"
                        elif not ext or len(ext) > 8:
                            ext = mimetypes.guess_extension(meta["content_type"].split(";")[0]) or ".bin"
                        self.paths[url] = "assets/" + hashlib.sha256(url.encode()).hexdigest()[:20] + ext
                        if ext == ".css":
                            self.scan_css(body.decode("utf-8-sig", "replace"), url)
                        elif ext == ".js":
                            self.scan_code(body.decode("utf-8-sig", "replace"), url)
                    except Exception as exc:
                        self.failed[url] = str(exc)
            print(f"ASSETS saved={len(self.data)} pending={len(self.pending)} failed={len(self.failed)}", flush=True)

    def rewrite(self, raw, base, current):
        if not raw or raw.startswith(("data:", "#", "mailto:", "tel:", "javascript:")):
            return raw
        url = canonical(raw, base)
        fragment = urlsplit(html.unescape(raw)).fragment
        suffix = "#" + fragment if fragment else ""
        if url in self.paths:
            return relative(self.paths[url], current) + suffix
        return urljoin(base, raw)

    def css(self, css, base, current):
        # A token parser preserves SVG data URLs and quoted parentheses.
        def replace_url(raw):
            if raw.startswith(("data:", "#")):
                return raw
            url = canonical(raw, base)
            # The live stylesheets contain a few unavailable legacy resources.
            if url in self.failed:
                return "data:,"
            return self.rewrite(raw, base, current)

        def walk(tokens):
            is_import = False
            for token in tokens:
                if token.type == "at-keyword" and token.value.lower() == "import":
                    is_import = True
                elif token.type == "url":
                    token.value = replace_url(token.value)
                    token.representation = "url(" + json.dumps(token.value) + ")"
                    is_import = False
                elif token.type == "string" and is_import:
                    token.value = replace_url(token.value)
                    token.representation = json.dumps(token.value)
                    is_import = False
                elif token.type == "function":
                    if token.lower_name == "url":
                        for item in token.arguments:
                            if item.type == "string":
                                item.value = replace_url(item.value)
                                item.representation = json.dumps(item.value)
                    else:
                        walk(token.arguments)
                elif hasattr(token, "content"):
                    walk(token.content)
        tokens = tinycss2.parse_component_value_list(css)
        walk(tokens)
        return tinycss2.serialize(tokens)


def srcset_urls(value):
    if value.strip().startswith("data:"):
        return []
    return [part.strip().split()[0] for part in value.split(",") if part.strip()]


def patch_scripts(code, url):
    if "/build/main.js" in url:
        code = re.sub(r'script\.src=(__webpack_require__\.p\+[^;]+);', lambda m: 'script.src=window.offlineAsset(new URL(' + m.group(1) + ',"https://altegrosky.ru/").href);', code)
    if "/scripts.js" in url:
        # Remove the standalone call-tracking initializer, retaining UI code.
        code = re.sub(r"\(function\(\)\s*\{\s*var ct_d\s*=.*?ct_l\(ct_d\[0\]\);\s*\}\)\(\);", "/* Offline: call tracking removed. */", code, flags=re.S)
        # Its JSON response has been rendered into the mobile menu at build time.
        start = code.find("\t\t$.ajax({", code.find("if ($(window).width() < 960)"))
        end = code.find("\n\t\t$('body').on('click', '.mobile-menu .lvl1", start)
        if start >= 0 and end >= 0:
            code = code[:start] + "/* Offline: mobile menu is already in HTML. */\n" + code[end:]
        # Native submenu handlers must not expand an ancestor after a leaf click.
        code = code.replace("'.mobile-menu .lvl1 > li > a'", "'.mobile-menu .lvl1 a'")
    return code


def populate_mobile_menu(soup, menu):
    container = soup.select_one(".mobile-menu")
    if not container:
        return
    for key, items in menu.items():
        a = container.find("a", href="/" + key + "/")
        if not a:
            continue
        parent = a.parent
        parent.parent["class"] = list(set(parent.parent.get("class", []) + ["lvl1"]))
        ul = soup.new_tag("ul", attrs={"class": "lvl2"})
        for item in items:
            li = soup.new_tag("li")
            child = soup.new_tag("a", href=item["URL"])
            child.string = item["NAME"]
            li.append(child)
            if item.get("CHILD"):
                ul3 = soup.new_tag("ul", attrs={"class": "lvl3"})
                for sub in item["CHILD"]:
                    li3 = soup.new_tag("li")
                    a3 = soup.new_tag("a", href=sub["URL"])
                    a3.string = sub["NAME"]
                    li3.append(a3)
                    ul3.append(li3)
                li.append(ul3)
            ul.append(li)
        parent.append(ul)


def prepare_soup(raw, item, assets, menu):
    base = ORIGIN + item["path"]
    soup = BeautifulSoup(raw, "html.parser")
    # Commented-out legacy markup is neither a page resource nor visible content.
    for comment in soup.find_all(string=lambda value: isinstance(value, Comment)):
        comment.extract()
    for tag in soup.find_all("base"):
        tag.decompose()
    for tag in soup.find_all("meta"):
        if str(tag.get("name", "")).lower() in {"robots", "googlebot", "yandex"} or str(tag.get("http-equiv", "")).lower() in {"refresh", "content-security-policy"}:
            tag.decompose()
    soup.head.append(soup.new_tag("meta", attrs={"content": "noindex, nofollow", "name": "robots"}))
    for tag in soup.select('link[rel="preconnect"],link[rel="dns-prefetch"],link[rel="prefetch"],link[rel="canonical"]'):
        tag.decompose()
    for tag in soup.find_all("script"):
        src = tag.get("src", "")
        code = tag.string or ""
        if BLOCKED.search(src) or (not src and BLOCKED.search(code)) or "ag_src=" in code:
            tag.decompose()
    for tag in soup.select("noscript"):
        if BLOCKED.search(str(tag)):
            tag.decompose()
    for tag in soup.find_all(["img", "iframe"]):
        if BLOCKED.search(tag.get("src", "")):
            tag.decompose()
        elif tag.name == "img":
            tag["loading"] = "eager"
    for tag in soup.select('.g-recaptcha,.smart-captcha'):
        tag.decompose()
    for tag in soup.select('input[name="sessid"],input[name="bxajaxid"],input[type="password"]'):
        tag["value"] = ""
    for tag in soup.select('input[data-ag-src]'):
        tag.decompose()
    populate_mobile_menu(soup, menu)
    for tag in soup.find_all(True):
        for attr in ["src", "poster", "data-src", "data-lazy-src", "data-original", "data-lazy"]:
            value = tag.get(attr)
            if isinstance(value, str) and tag.name != "iframe":
                assets.add(value, base)
        for attr in ["srcset", "data-srcset", "data-lazy-srcset", "data-bgset"]:
            if isinstance(tag.get(attr), str):
                for u in srcset_urls(tag[attr]):
                    assets.add(u, base)
        if tag.name == "link" and tag.get("href") and set(tag.get("rel", [])) & {"stylesheet", "icon", "preload", "apple-touch-icon"}:
            assets.add(tag["href"], base)
        if tag.name == "a" and ATTACHMENT.search(urlsplit(tag.get("href", "")).path):
            assets.add(tag["href"], base)
        if tag.get("style"):
            assets.scan_css(tag["style"], base)
        for attr in ["onclick", "data-settings", "data-options"]:
            if isinstance(tag.get(attr), str):
                assets.scan_code(tag[attr], base)
    for tag in soup.find_all("style"):
        assets.scan_css(tag.get_text(), base)
    for tag in soup.find_all("script"):
        if not tag.get("src") and tag.get("type") != "application/ld+json":
            assets.scan_code(tag.string or "", base)
    return soup


def write_page(soup, item, assets):
    base, current = ORIGIN + item["path"], item["file"]
    inline_files = set()
    for tag in soup.find_all(True):
        for attr in ["src", "href", "poster", "data-src", "data-lazy-src", "data-original", "data-lazy", "xlink:href"]:
            raw = tag.get(attr)
            if not isinstance(raw, str) or not raw or raw.startswith(("#", "data:", "tel:", "mailto:", "javascript:")):
                continue
            url = canonical(raw, base)
            fragment = "#" + urlsplit(raw).fragment if urlsplit(raw).fragment else ""
            if tag.name == "a" and attr == "href":
                tag["data-source-route"] = raw
            if tag.name == "a" and url in PAGES:
                tag[attr] = relative(PAGES[url], current) + fragment
            else:
                tag[attr] = assets.rewrite(raw, base, current)
        for attr in ["srcset", "data-srcset", "data-lazy-srcset", "data-bgset"]:
            raw = tag.get(attr)
            if isinstance(raw, str) and not raw.strip().startswith("data:"):
                parts = []
                for part in raw.split(","):
                    tokens = part.strip().split()
                    if tokens:
                        tokens[0] = assets.rewrite(tokens[0], base, current)
                        parts.append(" ".join(tokens))
                tag[attr] = ", ".join(parts)
        if tag.get("style"):
            tag["style"] = assets.css(tag["style"], base, current)
        for attr in ["onclick", "data-settings", "data-options"]:
            if isinstance(tag.get(attr), str):
                tag[attr] = URL_IN_CODE.sub(lambda m: m.group("q") + assets.rewrite(m.group("u"), base, current) + m.group("q"), tag[attr])
    for tag in soup.find_all("style"):
        tag.string = assets.css(tag.get_text(), base, current)
    for tag in soup.find_all("script"):
        if not tag.get("src") and tag.get("type") != "application/ld+json":
            code = tag.string or ""
            code = code.replace('.header-menu a[href=', '.header-menu a[data-source-route=')
            code = re.sub(r'document\.querySelector\(([^;]*?)\)\.parentElement\.classList\.add\("active"\);', r'var activeMenu = document.querySelector(\1); if (activeMenu) activeMenu.parentElement.classList.add("active");', code)
            tag.string = URL_IN_CODE.sub(lambda m: m.group("q") + assets.rewrite(m.group("u"), base, current) + m.group("q"), code)
    # Store executable inline programs separately. This also keeps source strings
    # that contain example HTML out of the static HTML resource scanner.
    for number, tag in enumerate(soup.find_all("script")):
        if not tag.get("src") and tag.get("type", "") in {"", "text/javascript", "application/javascript"}:
            code = tag.string or ""
            if not code.strip():
                tag.decompose()
                continue
            name = "assets/inline-" + Path(current).stem + "-" + str(number) + ".js"
            inline_files.add(name)
            (OUT / name).write_text(code, encoding="utf-8")
            tag.clear()
            tag["src"] = relative(name, current)
    for form in soup.find_all("form"):
        form["data-original-action"] = urljoin(base, form.get("action", ""))
        form["action"] = "#"
        notice = soup.new_tag("p", attrs={"class": "offline-form-notice", "role": "note"})
        notice.string = "Автономная копия: данные из этой формы не отправляются."
        form.append(notice)
    # Keep map providers as the only connected render-time exception.
    csp = "default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' https://maps.googleapis.com https://*.googleapis.com https://maps.gstatic.com https://*.gstatic.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://*.gstatic.com; img-src 'self' data: blob: https://maps.googleapis.com https://*.googleapis.com https://*.gstatic.com https://*.google.com https://*.googleusercontent.com; font-src 'self' data: https://fonts.gstatic.com; connect-src 'self' https://maps.googleapis.com https://*.googleapis.com https://*.gstatic.com https://*.google.com; frame-src https://www.google.com https://maps.google.com; object-src 'none'; form-action 'none'; base-uri 'self'"
    policy = soup.new_tag("meta", attrs={"http-equiv": "Content-Security-Policy", "content": csp})
    soup.head.insert(0, policy)
    bootstrap = soup.new_tag("script", src=relative("offline-bootstrap.js", current))
    soup.head.insert(1, bootstrap)
    soup.head.append(soup.new_tag("link", rel="stylesheet", href=relative("offline-runtime.css", current)))
    soup.body.append(soup.new_tag("script", src=relative("offline-runtime.js", current)))
    soup.body["data-source-url"] = base
    target = OUT / current
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(str(soup), encoding="utf-8")
    return inline_files


def write_catalog(inventory):
    groups = defaultdict(list)
    for item in inventory:
        groups[item["group"]].append(item)
    sections = []
    for group, items in groups.items():
        rows = "".join(f'<tr><td><a href="{html.escape(x["file"])}">{html.escape(x["title"])}</a></td><td>{html.escape(x["purpose"])}</td><td><a href="{html.escape(x["url"])}">Оригинал</a></td></tr>' for x in items)
        sections.append(f"<h2>{html.escape(group)}</h2><table><thead><tr><th>Страница</th><th>Зачем сохранена</th><th>Источник</th></tr></thead><tbody>{rows}</tbody></table>")
    doc = '<!doctype html><html lang="ru"><head><meta charset="utf-8"/><meta content="noindex, nofollow" name="robots"/><meta name="viewport" content="width=device-width, initial-scale=1"/><title>AltegroSky — каталог исходных страниц</title><style>body{font:16px/1.6 system-ui,sans-serif;max-width:1180px;margin:40px auto;padding:0 20px;color:#163047}a{color:#07558d}table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:14px;border:1px solid #d6dfe7;vertical-align:top}h2{margin-top:42px}@media(max-width:600px){table{font-size:13px}th,td{padding:7px}}</style></head><body><h1>Исходные страницы для «Экспертной среды»</h1><p>Автономная подборка текущего сайта. Содержимое исходных страниц сохранено для разработки новой концепции.</p><p><a href="index.html">Открыть исходную главную страницу</a></p>' + "".join(sections) + '</body></html>'
    (OUT / "catalog.html").write_text(doc, encoding="utf-8")


def main():
    CACHE.mkdir(parents=True, exist_ok=True)
    (OUT / "assets").mkdir(parents=True, exist_ok=True)
    assets = Assets()
    try:
        menu = requests.get(ORIGIN + "/ajax/mobile/menu.php", headers={"User-Agent": UA, "X-Requested-With": "XMLHttpRequest", "Referer": ORIGIN + "/"}, timeout=30).json()
    except Exception:
        menu = {}
    soups = []
    inventory = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:
        results = list(pool.map(lambda item: fetch(ORIGIN + item["path"]), CONFIG))
    for item, (body, meta) in zip(CONFIG, results):
        soup = prepare_soup(body.decode("utf-8-sig", "replace"), item, assets, menu)
        soups.append((item, soup))
        inventory.append({**item, "url": ORIGIN + item["path"], "title": soup.title.get_text(strip=True) if soup.title else item["path"], "status": meta["status"], "source_sha256": meta["sha256"], "source_bytes": meta["bytes"]})
        print("PAGE", item["path"], flush=True)
    browser_assets = ROOT / ".clone-work/browser-resources.json"
    if browser_assets.exists():
        for url in json.loads(browser_assets.read_text()):
            assets.add(url, ORIGIN)
    # This marker is constructed dynamically by the source's map integration.
    assets.add("/images/map-icon.png", ORIGIN)
    assets.drain()
    for url, (body, meta) in assets.data.items():
        name = assets.paths[url]
        if name.endswith(".css"):
            css = re.sub(r"/\*.*?\*/", "", body.decode("utf-8-sig", "replace"), flags=re.S)
            body = assets.css(css, url, name).encode()
        elif name.endswith(".js"):
            code = patch_scripts(body.decode("utf-8-sig", "replace"), url)
            # Runtime image URLs are resolved against the page via this one map.
            code = URL_IN_CODE.sub(lambda m: m.group("q") + "__OFFLINE_ASSET__" + m.group("u") + m.group("q") if canonical(m.group("u"), url) in assets.paths else m.group(0), code)
            code = re.sub(r'''(["'])__OFFLINE_ASSET__(.*?)(\1)''', lambda m: "window.offlineAsset(" + json.dumps(canonical(m.group(2), url)) + ")", code)
            body = code.encode()
        (OUT / name).write_bytes(body)
    inline_files = set()
    for item, soup in soups:
        inline_files.update(write_page(soup, item, assets))
    keep = set(assets.paths.values()) | inline_files
    for file in (OUT / "assets").iterdir():
        if file.is_file() and (re.match(r"^[a-f0-9]{20}\.", file.name) or file.name.startswith("inline-")) and "assets/" + file.name not in keep:
            file.unlink()
    for name in ["offline-bootstrap.js", "offline-runtime.js", "offline-runtime.css"]:
        (OUT / name).write_bytes((ROOT / "scripts/runtime" / name).read_bytes())
    mapping = {url: path for url, path in sorted(assets.paths.items())}
    bootstrap = OUT / "offline-bootstrap.js"
    bootstrap.write_text(bootstrap.read_text().replace("/* ASSET_MAP */{}", json.dumps(mapping, ensure_ascii=False)), encoding="utf-8")
    (OUT / "manifest.json").write_text(json.dumps({"captured_at": datetime.now(ZoneInfo("Europe/Moscow")).isoformat(), "source": ORIGIN, "robots": "noindex, nofollow", "pages": inventory, "assets": [{"url": url, "file": assets.paths[url], **meta} for url, (_, meta) in sorted(assets.data.items())], "unavailable_source_resources": assets.failed}, ensure_ascii=False, indent=2))
    write_catalog(inventory)
    print(f"BUILT {len(inventory)} pages, {len(assets.data)} assets, {len(assets.failed)} unavailable source resources", flush=True)


if __name__ == "__main__":
    main()
