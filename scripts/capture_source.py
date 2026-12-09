#!/usr/bin/env python3
"""Capture source references and resource URLs without submitting any forms."""
import json
import os
import re
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BLOCKED = re.compile(r"metrika|mc\.yandex|calltracking|callscoring|call-tracking|sales-ninja|clickfraud|webhooks\.i-media|googletagmanager|google-analytics|recaptcha|smartcaptcha", re.I)


def browser_executable():
    configured = os.environ.get("CLONE_CHROMIUM")
    if configured:
        return configured
    found = sorted((Path.home() / ".cache/ms-playwright").glob("chromium-*/chrome-linux64/chrome"))
    return str(found[-1]) if found else None


def main():
    config = json.loads((ROOT / "config/pages.json").read_text())
    output = ROOT / "verification/source"
    output.mkdir(parents=True, exist_ok=True)
    resources = set()
    report = []
    representatives = {"index.html", "pages/industry-outlook.html", "pages/article-provider.html", "pages/faq.html", "pages/contacts.html"}
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=browser_executable(), headless=True, args=["--no-sandbox"])
        context = browser.new_context(viewport={"width": 1440, "height": 1000}, device_scale_factor=1)
        context.route("**/*", lambda route: route.abort() if BLOCKED.search(route.request.url) else route.continue_())
        for item in config:
            page = context.new_page()
            page.on("response", lambda response: resources.add(response.url) if response.request.resource_type in {"stylesheet", "script", "image", "font", "media"} and not BLOCKED.search(response.url) else None)
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            url = "https://altegrosky.ru" + item["path"]
            try:
                response = page.goto(url, wait_until="domcontentloaded", timeout=45000)
                page.wait_for_timeout(650)
                page.evaluate("async () => { await document.fonts.ready; for(let y=0;y<document.body.scrollHeight;y+=850){window.scrollTo(0,y);await new Promise(r=>setTimeout(r,50));}window.scrollTo(0,0);}")
                # Normalize the same transient notices and slider state in both copies.
                page.add_style_tag(content=".bottom__cookie-block,.over__iformation-block,#cookie-consent{display:none!important}")
                page.evaluate("() => {if(window.jQuery)jQuery('.slick-initialized').each(function(){try{jQuery(this).slick('slickPause');jQuery(this).slick('slickGoTo',0,true)}catch{}})}")
                measurements = page.evaluate("() => ({height:document.documentElement.scrollHeight,width:document.documentElement.scrollWidth,h1:[...document.querySelectorAll('h1')].map(e=>e.innerText),font: getComputedStyle(document.body).fontFamily,map:[...document.querySelectorAll('[data-map-container]')].map(e=>({width:e.clientWidth,height:e.clientHeight,rendered:!!e.querySelector('.gm-style')}))})")
                row = {"path": item["path"], "file": item["file"], "status": response.status, "title": page.title(), "desktop": measurements, "page_errors": errors}
                if item["file"] in representatives:
                    slug = Path(item["file"]).stem
                    page.screenshot(path=str(output / (slug + "-1440.png")), full_page=True, animations="disabled")
                    mobile = context.new_page()
                    mobile.set_viewport_size({"width": 390, "height": 844})
                    mobile.goto(url, wait_until="domcontentloaded", timeout=45000)
                    mobile.wait_for_timeout(900)
                    mobile.add_style_tag(content=".bottom__cookie-block,.over__iformation-block,#cookie-consent{display:none!important}")
                    mobile.evaluate("async()=>{await document.fonts.ready;for(let y=0;y<document.body.scrollHeight;y+=800){scrollTo(0,y);await new Promise(r=>setTimeout(r,40));}scrollTo(0,0);if(window.jQuery)jQuery('.slick-initialized').each(function(){try{jQuery(this).slick('slickPause');jQuery(this).slick('slickGoTo',0,true)}catch{}})}")
                    row["mobile"] = mobile.evaluate("() => ({height:document.documentElement.scrollHeight,width:document.documentElement.scrollWidth,h1:[...document.querySelectorAll('h1')].map(e=>e.innerText),map:[...document.querySelectorAll('[data-map-container]')].map(e=>({width:e.clientWidth,height:e.clientHeight}))})")
                    mobile.screenshot(path=str(output / (slug + "-390.png")), full_page=True, animations="disabled")
                    mobile.close()
                report.append(row)
                print(f"SOURCE {response.status} {item['path']}", flush=True)
            except Exception as error:
                report.append({"path": item["path"], "error": str(error)})
                print(f"SOURCE ERROR {item['path']}: {error}", flush=True)
            page.close()
        browser.close()
        (output / "browser.json").write_text(json.dumps({"browser": "Chromium", "viewports": [1440, 390], "pages": report}, ensure_ascii=False, indent=2))
        cache = ROOT / ".clone-work"
        cache.mkdir(exist_ok=True)
        (cache / "browser-resources.json").write_text(json.dumps(sorted(resources), ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
