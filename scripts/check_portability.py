#!/usr/bin/env python3
"""Verify a ZIP extraction into a path containing spaces and Cyrillic."""
import json
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from playwright.sync_api import sync_playwright
from capture_source import browser_executable

ROOT = Path(__file__).resolve().parents[1]


def main():
    archive = ROOT / ".clone-work/offline-package.zip"
    destination = ROOT / ".clone-work/Проверка переноса с пробелами"
    with ZipFile(archive, "w", ZIP_DEFLATED) as z:
        for path in (ROOT / "offline").rglob("*"):
            if path.is_file():
                z.write(path, path.relative_to(ROOT / "offline"))
    destination.mkdir(parents=True, exist_ok=True)
    with ZipFile(archive) as z:
        z.extractall(destination)
    report = {"platform": "Linux; Windows filename/path checks are static only", "extraction_path_contains_spaces_and_cyrillic": True, "pages": []}
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=browser_executable(), headless=True, args=["--no-sandbox"])
        context = browser.new_context(offline=True)
        for name in ["index.html", "media/satellite-industry-outlook/kak-vybrat-provaydera-sputnikovogo-interneta-dlya-biznesa/index.html", "catalog.html"]:
            page = context.new_page()
            failed = []
            page.on("requestfailed", lambda request: failed.append(request.url) if request.url.startswith("file:") else None)
            page.goto((destination / name).as_uri(), wait_until="load")
            page.wait_for_timeout(500)
            row = {"page": name, "title": page.title(), "missing_local_requests": failed, "broken_images": page.evaluate("() => [...document.images].filter(e => !e.complete || !e.naturalWidth).length")}
            report["pages"].append(row)
            assert not failed and row["broken_images"] == 0, row
            page.close()
        browser.close()
    (ROOT / "verification/portability.json").write_text(json.dumps(report, ensure_ascii=False, indent=2))
    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
