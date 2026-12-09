#!/usr/bin/env python3
"""Exercise the delivered file:// package with HTTP(S) blocked."""
import json
import re
from pathlib import Path
from playwright.sync_api import sync_playwright
from capture_source import browser_executable

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "offline"


def settle(page):
    page.wait_for_timeout(450)
    page.evaluate("async()=>{await document.fonts.ready;for(let y=0;y<document.body.scrollHeight;y+=850){scrollTo(0,y);await new Promise(r=>setTimeout(r,30));}scrollTo(0,0);if(window.jQuery)jQuery('.slick-initialized').each(function(){try{jQuery(this).slick('slickPause');jQuery(this).slick('slickGoTo',0,true)}catch{}})}")
    page.wait_for_timeout(250)


def inspect(page):
    return page.evaluate("""() => ({
      height:document.documentElement.scrollHeight,
      width:document.documentElement.scrollWidth,
      robots:[...document.querySelectorAll('meta[name=robots]')].map(e=>e.content),
      h1:[...document.querySelectorAll('h1')].map(e=>e.innerText),
      font:getComputedStyle(document.body).fontFamily,
      brokenImages:[...document.images].filter(e=>!e.complete||e.naturalWidth===0).map(e=>({src:e.getAttribute('src'),alt:e.alt,visible:!!(e.getBoundingClientRect().width&&e.getBoundingClientRect().height)})),
      fonts:[...document.fonts].map(f=>({family:f.family,weight:f.weight,status:f.status})),
      map:[...document.querySelectorAll('[data-map-container]')].map(e=>({width:e.clientWidth,height:e.clientHeight})),
      forms:document.forms.length
    })""")


def main():
    config = json.loads((ROOT / "config/pages.json").read_text())
    source = json.loads((ROOT / "verification/source/browser.json").read_text())
    sources = {x["path"]: x for x in source["pages"]}
    images = ROOT / "verification/offline"
    images.mkdir(parents=True, exist_ok=True)
    report = {"mode": "file://; all HTTP(S) requests aborted", "pages": [], "interactions": {}}
    representatives = {"index.html", "pages/industry-outlook.html", "pages/article-provider.html", "pages/faq.html", "pages/contacts.html"}
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=browser_executable(), headless=True, args=["--no-sandbox"])
        report["browser"] = browser.version
        context = browser.new_context(viewport={"width": 1440, "height": 1000}, device_scale_factor=1, offline=True)
        context.route(re.compile(r"^https?://"), lambda route: route.abort())
        for item in config + [{"path": "catalog", "file": "catalog.html"}]:
            page = context.new_page()
            missing = []
            errors = []
            remote = set()
            page.on("requestfailed", lambda request: missing.append({"url": request.url, "failure": request.failure}) if request.url.startswith("file:") else remote.add(request.url))
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.goto((OUT / item["file"]).as_uri(), wait_until="load", timeout=30000)
            settle(page)
            page.add_style_tag(content=".bottom__cookie-block,.over__iformation-block,#cookie-consent{display:none!important}")
            row = {"path": item["path"], "file": item["file"], "desktop": inspect(page), "missing_local_requests": missing, "page_errors": errors, "blocked_remote_requests": sorted(remote)}
            original = sources.get(item["path"], {})
            if "desktop" in original:
                row["desktop"]["source_height"] = original["desktop"]["height"]
                row["desktop"]["height_delta"] = row["desktop"]["height"] - original["desktop"]["height"]
                row["desktop"]["h1_matches_source"] = row["desktop"]["h1"] == original["desktop"]["h1"]
            if item["file"] in representatives:
                slug = Path(item["file"]).stem
                page.screenshot(path=str(images / (slug + "-1440.png")), full_page=True, animations="disabled")
                if item["file"] == "pages/faq.html":
                    q = page.locator('.faq-list__question').first
                    q.click()
                    page.wait_for_timeout(1100)
                    report["interactions"]["faq"] = q.evaluate("q=>({expanded:q.getAttribute('aria-expanded'),active:q.classList.contains('active'),answerHeight:q.nextElementSibling.getBoundingClientRect().height,answerOpacity:getComputedStyle(q.nextElementSibling).opacity})")
                    q.click()
                if item["file"] == "index.html":
                    report["interactions"]["sliders"] = page.evaluate("()=>[...document.querySelectorAll('.swiper-container')].map(e=>({slides:e.querySelectorAll('.swiper-slide').length,initialized:!!e.swiper}))")
                    slider = page.locator('.swiper-container').first
                    if slider.count():
                        report["interactions"]["slider_next"] = slider.evaluate("e=>{let s=e.swiper;let before=s.activeIndex;s.slideNext();return {before,after:s.activeIndex,changed:before!==s.activeIndex}}")
                if item["file"] == "pages/contacts.html":
                    page.wait_for_timeout(1000)
                    report["interactions"]["offline_map"] = page.evaluate("()=>[...document.querySelectorAll('.offline-map-wrapper')].map(w=>({mapHeight:w.querySelector('[data-map-container]').getBoundingClientRect().height,fallbackHeight:w.querySelector('.offline-map-fallback').getBoundingClientRect().height,visible:!w.querySelector('.offline-map-fallback').hidden}))")
                page.set_viewport_size({"width": 390, "height": 844})
                page.reload(wait_until="load")
                settle(page)
                page.add_style_tag(content=".bottom__cookie-block,.over__iformation-block,#cookie-consent{display:none!important}")
                row["mobile"] = inspect(page)
                if "mobile" in original:
                    row["mobile"]["source_height"] = original["mobile"]["height"]
                    row["mobile"]["height_delta"] = row["mobile"]["height"] - original["mobile"]["height"]
                page.screenshot(path=str(images / (slug + "-390.png")), full_page=True, animations="disabled")
                if item["file"] == "index.html":
                    page.locator('[data-mobile-menu-opener]').first.click()
                    report["interactions"]["mobile_menu"] = page.locator('[data-mobile-menu]').evaluate("e=>({open:e.classList.contains('open'),submenus:e.querySelectorAll('.lvl2').length,localLinks:e.querySelectorAll('a[href$=\".html\"]').length})")
            report["pages"].append(row)
            print(f"LOCAL {item['file']}: missing={len(missing)} errors={len(errors)} broken={len(row['desktop']['brokenImages'])}", flush=True)
            page.close()
        # Programmatic submit is also blocked; no real form data is entered.
        form_page = context.new_page()
        form_page.goto((OUT / "pages/request-proposal.html").as_uri())
        report["interactions"]["forms"] = form_page.evaluate("()=>{let f=document.forms[0];f.submit();return {action:f.getAttribute('action'),notice:f.querySelector('.offline-form-notice')?.textContent}}")
        browser.close()
    (ROOT / "verification/offline-browser.json").write_text(json.dumps(report, ensure_ascii=False, indent=2))
    failures = [r["file"] for r in report["pages"] if r["missing_local_requests"] or r["page_errors"] or r["desktop"]["robots"] != ["noindex, nofollow"] or any(i["visible"] for i in r["desktop"]["brokenImages"])]
    print("BROWSER FAILURES", failures, flush=True)
    if failures:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
