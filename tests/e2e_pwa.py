import asyncio, subprocess, sys, pathlib
from playwright.async_api import async_playwright

ROOT=pathlib.Path(__file__).resolve().parents[1]

async def main():
    proc=subprocess.Popen([sys.executable,str(ROOT/"server/serve.py"),"--port","8090","--root","app","--host","127.0.0.1"],cwd=ROOT)
    try:
        async with async_playwright() as p:
            browser=await p.chromium.launch(executable_path=r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",headless=True)
            context=await browser.new_context()
            page=await context.new_page()
            errors=[]; external=[]
            page.on("console",lambda m: errors.append(m.text) if m.type=="error" else None)
            page.on("request",lambda r: external.append(r.url) if not r.url.startswith("http://127.0.0.1:8090") else None)
            await page.goto("http://127.0.0.1:8090/?test=1")
            await page.evaluate("navigator.serviceWorker.ready")
            await page.reload(wait_until="load")
            await page.wait_for_function("navigator.serviceWorker.controller !== null")
            canvas=page.locator("#board")
            box=await canvas.bounding_box()
            for i in range(3):
                await page.mouse.move(box["x"]+100+i*100,box["y"]+100+i*40)
                await page.mouse.down();await page.mouse.move(box["x"]+180+i*100,box["y"]+160+i*40,steps=8);await page.mouse.up()
            await page.wait_for_timeout(800)
            count=await page.evaluate("window.__ob.getStrokeCount()")
            assert count==3, count
            await page.reload(wait_until="load");await page.wait_for_timeout(300)
            assert await page.evaluate("window.__ob.getStrokeCount()")==3
            await context.set_offline(True);await page.reload(wait_until="load");await page.wait_for_timeout(300)
            assert await page.evaluate("window.__ob.getStrokeCount()")==3
            await page.screenshot(path=str(ROOT/"docs/screenshots/offline.png"))
            await context.set_offline(False)
            await page.evaluate("window.__ob.rename('<img src=x onerror=window.__xss=1>')")
            await page.reload(wait_until="load")
            assert await page.evaluate("window.__xss") is None
            assert await page.locator("#boardName").text_content()=="<img src=x onerror=window.__xss=1>"
            await page.screenshot(path=str(ROOT/"docs/screenshots/whiteboard.png"))
            assert not external, external
            assert not [e for e in errors if "CSP" in e], errors
            await browser.close()
            print("PASS: 8 e2e assertions (SW, 3 strokes, reload, offline, XSS, external requests)")
    finally:
        proc.terminate();proc.wait(timeout=5)

asyncio.run(main())
