"""Exercise Midway Atlas from a project URL with Chromium."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json
import shutil
import tempfile
import threading

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main():
    screenshots = ROOT / "browser-checks"
    screenshots.mkdir(exist_ok=True)
    edition = json.loads((ROOT / "dist/parks.json").read_text())
    with tempfile.TemporaryDirectory() as temp:
        shutil.copytree(ROOT / "dist", Path(temp) / "midwayatlas")
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=temp))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as p:
                browser = p.chromium.launch()
                errors = []
                home = f"http://127.0.0.1:{server.server_port}/midwayatlas/"
                page = browser.new_page(viewport={"width":1280, "height":980})
                page.set_default_timeout(5000)
                page.on("pageerror", lambda error: errors.append(str(error)))
                page.goto(home)
                loc = page.locator
                assert loc("#choices button").count() == len(edition["parks"])
                assert loc("#park-name").inner_text() == "Playland"
                assert loc("#operator").get_attribute("href").startswith("https://pne.ca/")
                assert loc("#map").is_visible()
                page.screenshot(path=screenshots / "desktop.png", full_page=True)
                loc("#pins .pin").first.click()
                assert loc("#ungroup").is_visible()
                assert loc("#choices button").count() < len(edition["parks"])
                loc("#ungroup").click()
                assert loc("#choices button").count() == len(edition["parks"])
                loc("#query").fill("Edmonton")
                loc("#type").select_option("water")
                assert loc("#park-name").inner_text() == "World Waterpark"
                loc("#add").click()
                assert loc("#plan-count").inner_text() == "1"
                loc("#world-waterpark-rate").fill("29.95")
                loc("#world-waterpark-extras").fill("10")
                assert "$69.90 total" in loc("output").inner_text()
                if edition["compareLimit"] > 1:
                    loc("#type").select_option("rides")
                    loc("#add").click()
                    loc("#galaxyland-rate").fill("18,50")
                    assert "$32.90" in loc("#difference").inner_text()
                    loc("#other").fill("1")
                    assert loc("#difference").inner_text() == ""
                    loc("#galaxyland-second").fill("5")
                    loc("#world-waterpark-second").fill("10")
                    assert "$37.90" in loc("#difference").inner_text()
                loc("#notes").fill("Meet at the gate")
                loc("#visit").fill("2027-07-24")
                loc("#plan").screenshot(path=screenshots / "plan.png")
                page.emulate_media(media="print")
                page.evaluate("window.dispatchEvent(new Event('beforeprint'))")
                assert loc("#paper").inner_text() == "Meet at the gate"
                assert not loc("#map").is_visible()
                assert loc("#budgets").is_visible()
                page.emulate_media(media="screen")
                page.goto(home + "#park=crystal-palace")
                loc("#tags .closed").wait_for()
                assert loc("#add").is_hidden()
                assert loc("#operator").inner_text().startswith("Read history")
                loc("#reset").click()
                loc("#query").fill("<img src=x onerror='alert(1)'>")
                assert loc("#ticket").is_hidden() and not loc("img").count()
                loc("#reset").click()
                assert loc("#plan-count").inner_text() != "0"
                page.reload()
                assert loc("#park-name").inner_text() == "Crystal Palace"
                assert loc("#plan-count").inner_text() == "0"
                assert loc("#notes").input_value() == ""
                for width in (390, 320):
                    page.set_viewport_size({"width":width, "height":844})
                    page.goto(home)
                    page.reload()
                    assert loc("#query").bounding_box()["y"] < 844
                    loc("#query").fill("Halifax")
                    loc("#province").select_option("NS")
                    loc("#type").select_option("water")
                    assert loc("#park-name").inner_text() == "Atlantic Splash Adventure"
                    loc("#add").click()
                    assert loc("#plan-count").inner_text() == "1"
                    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
                    page.screenshot(path=screenshots / f"mobile-{width}.png", full_page=True)
                assert not errors, errors
                browser.close()
        finally:
            server.shutdown()
            server.server_close()


if __name__ == "__main__":
    main()
