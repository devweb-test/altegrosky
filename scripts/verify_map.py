#!/usr/bin/env python3
"""Check the retained connected map, its offline fallback and reconnection."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright
from capture_source import browser_executable

ROOT = Path(__file__).resolve().parents[1]


def state(page):
    return page.evaluate("""()=>{
      let map=document.querySelector('[data-map-container]');
      let fallback=document.querySelector('.offline-map-fallback');
      return {ready:map.getAttribute('data-offline-map-ready')==='true',mapHeight:map.getBoundingClientRect().height,mapWidth:map.getBoundingClientRect().width,fallbackVisible:!fallback.hidden,fallbackHeight:fallback.getBoundingClientRect().height,controls:map.querySelectorAll('button').length,providerError:!!map.querySelector('.gm-err-container,.gm-err-message')};
    }""")


def wait_for_map(page):
    # Poll through the debugging protocol; do not require CSP unsafe-eval.
    for _ in range(36):
        if page.evaluate("() => document.querySelector('[data-offline-map-ready=true]') !== null"):
            return
        page.wait_for_timeout(500)


def main():
    report = {}
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=browser_executable(), headless=True, args=["--no-sandbox"])
        context = browser.new_context(viewport={"width": 1440, "height": 1000})
        page = context.new_page()
        page.goto((ROOT / "offline/contacts/index.html").as_uri(), wait_until="domcontentloaded", timeout=45000)
        page.locator('[data-map-container]').scroll_into_view_if_needed()
        wait_for_map(page)
        for _ in range(20):
            if page.locator('[data-map-container] button').count():
                break
            page.wait_for_timeout(500)
        report["online_desktop"] = state(page)
        # Exercise a native zoom control when the provider exposes it.
        zoom = page.locator('[data-map-container] button[title*="Zoom in"], [data-map-container] button[aria-label*="Zoom in"], [data-map-container] button[title*="Увеличить"], [data-map-container] button[aria-label*="Увеличить"]')
        visible_zoom = zoom.filter(visible=True)
        if visible_zoom.count():
            visible_zoom.first.click(timeout=5000)
            report["zoom_control_clicked"] = True
        else:
            report["zoom_control_clicked"] = False
            report["zoom_control_note"] = "The provider did not expose a visible zoom button in this state."
        context.set_offline(True)
        page.reload(wait_until="domcontentloaded")
        page.wait_for_timeout(1200)
        report["offline_desktop"] = state(page)
        page.set_viewport_size({"width": 390, "height": 844})
        page.wait_for_timeout(100)
        report["offline_mobile"] = state(page)
        context.set_offline(False)
        page.evaluate("window.dispatchEvent(new Event('online'))")
        wait_for_map(page)
        report["reconnected_mobile"] = state(page)
        browser.close()
    (ROOT / "verification/hybrid-map.json").write_text(json.dumps(report, ensure_ascii=False, indent=2))
    print(json.dumps(report, ensure_ascii=False, indent=2))
    for key in ["offline_desktop", "offline_mobile"]:
        row = report[key]
        assert row["fallbackVisible"] and row["mapHeight"] == row["fallbackHeight"] == 550, row


if __name__ == "__main__":
    main()
