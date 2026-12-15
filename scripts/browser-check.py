"""Optional offline integration check. Requires Python Playwright and Chrome."""
from pathlib import Path

from playwright.sync_api import sync_playwright


INDEX = Path(__file__).resolve().parents[1] / "index.html"

# Sample the game output bus, without recording a microphone or changing the
# user's system volume. This hook runs only in the temporary test browser.
AUDIO_PROBE = """
window.buses = [];
const originalConnect = AudioNode.prototype.connect;
AudioNode.prototype.connect = function(dest, ...options) {
  if (dest instanceof AudioDestinationNode) {
    const analyser = this.context.createAnalyser();
    originalConnect.call(this, analyser);
    window.buses.push(analyser);
  }
  return originalConnect.call(this, dest, ...options);
};
window.rms = () => {
  if (!buses.length) return 0;
  const data = new Float32Array(buses[0].fftSize);
  buses[0].getFloatTimeDomainData(data);
  return Math.sqrt(data.reduce((s, x) => s+x*x, 0) / data.length);
};
"""


def check(page):
    errors = []
    page.set_default_timeout(45000)
    page.on("pageerror", lambda exc: errors.append(str(exc)[:500]))
    page.on("console", lambda msg: errors.append(msg.text[:500])
            if msg.type == "error" or "GL_INVALID" in msg.text else None)
    page.on("request", lambda r: errors.append("Unexpected network request: " + r.url[:120])
            if r.url.startswith(("http:", "https:")) else None)
    page.add_init_script(AUDIO_PROBE)
    page.goto(INDEX.as_uri())
    item = page.locator
    wait = page.wait_for_function

    def ready():
        wait("document.body.classList.contains('ready')")
        assert "noGPU" not in page.locator("body").get_attribute("class"), "WebGL 2 required"

    def audio(on):
        wait("rms() > .0005" if on else "rms() < .00001")
        assert page.evaluate("buses.length") == 1

    ready()
    assert page.evaluate("buses.length") == 0
    item("#layers").click()
    for key in ["depthLayer", "portLayer", "poiLayer"]:
        item("#" + key).check()
    assert item("#depthKey").is_visible()
    item("#layers").click()
    item("#visit").click()
    audio(True)
    item("#settings").click()
    item("#climate").select_option("2")
    item("#close").click()
    item("#play").click()
    audio(False)
    item("#play").click()
    audio(True)
    item("#goWalk").click()
    item("#toPlace").click()
    assert "Penyu" in item("#tripNote").inner_text()
    item("#tripWeather").click()
    item("#tripHud [data-audio]").click()
    audio(False)
    item("#tripHud [data-audio]").click()
    audio(True)
    item("#toReef").click()
    item("#lookFish").click()
    wait("JSON.parse(localStorage.getItem('pelagos.explore.v1')).wildlife.includes('Penyu')")
    audio(True)
    item("#toBoat").click()
    item("#pilot").click()
    wait("document.getElementById('anchorLabel').textContent.includes('Panggang')", timeout=90000)
    audio(True)
    item("#dropAnchor").click()
    assert "Panggang" in item("#walkTitle").inner_text()
    item("#tripBack").click()
    audio(False)
    print("PASS | Orbit, weather, audio levels, mute, dive, autopilot and landing")
    page.set_viewport_size({"width": 375, "height": 812})
    item("#startFish").click()
    item("#castAct").click()
    audio(True)
    item("#fishHud [data-audio]").click()
    audio(False)
    page.reload()
    ready()
    item("#layers").click()
    assert item("#seaStyle").is_visible()
    assert "2 / 110" in item("#visitCount").inner_text()
    assert "Penyu" in item("#wildlifeLog").inner_text()
    log = page.evaluate("JSON.parse(localStorage.getItem('pelagos.explore.v1'))")
    assert log["depth"] > 0 and len(log["tracks"][0]) > 2
    item("#layers").click()
    item("#mapWalk").click()
    assert item("#tripHud [data-audio]").get_attribute("aria-pressed") == "false"
    assert page.evaluate("buses.length") == 0
    item("#tripHud [data-audio]").click()
    audio(True)
    item("#toVillage").click()
    item("#visitShop").click()
    assert item("#eatHere").is_visible()
    item("#tripBack").click()
    audio(False)
    assert not errors, errors[:5]
    print("PASS | Narrow screen, fishing, saved preferences and log, village, offline WebGL")


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome", headless=True, args=["--enable-unsafe-swiftshader"])
        try:
            check(browser.new_page(viewport={"width": 1100, "height": 730}))
        finally:
            browser.close()
