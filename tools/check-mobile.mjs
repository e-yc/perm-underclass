// Optional browser check. With Playwright installed and the local game
// served, run node tools/check-mobile.mjs [base URL] [chromium|webkit].
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const [url = "http://127.0.0.1:8137", engine = "chromium"] = process.argv.slice(2);
const playwright = createRequire(import.meta.url)("playwright");
const browser = await playwright[engine].launch(engine === "chromium" ? {
  channel: process.env.CHROME_CHANNEL || undefined, args: ["--enable-unsafe-swiftshader"],
} : {});
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("response", r => { if (r.status() >= 400) errors.push(r.status() + " " + r.url()); });
  const stage = async (i, extra = "") => {
    await page.goto(new URL("?stage=" + i + "&fill=.35&still" + extra, url).href);
    await page.waitForFunction(() => window.Scene3D && NOSAVE && document.documentElement.classList.contains("phone"));
    await page.evaluate(() => document.fonts.ready);
  };
  await stage(1);
  const initial = await page.evaluate(() => [G.gpus, M.fed]);
  await page.tap("#dockChips");
  await page.tap("#chipBuy");
  assert.equal(await page.evaluate(() => G.gpus), initial[0] + 1);
  await page.tap("#dockTrain");
  await page.tap("#feedMeter");
  await page.waitForSelector("#phoneLayer", { state: "hidden" });
  assert.equal(await page.evaluate(() => M.fed), initial[1] + 1);

  await stage(3, "&event");
  await page.tap("#stageEvent");
  assert.equal(await page.evaluate(() => BOOST), 10);
  await page.evaluate(() => { G.money = 2 * expandCost(); update(); });
  await page.setViewportSize({ width: 320, height: 568 });
  await page.waitForFunction(() => $("expand").getBoundingClientRect().right < document.querySelector(".ticker").getBoundingClientRect().left);
  await page.tap("#expand");
  assert.equal(await page.evaluate(() => G.stage), 4);

  await stage(12);
  for (const [width, height] of [[320, 568], [568, 320], [390, 844], [844, 390], [768, 1024]]) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction(w => innerWidth === w, width);
    const frame = await page.locator("#scene").boundingBox();
    assert.ok(frame.width * frame.height > width * height * .60, "scene area at " + width);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight), true);
    for (const [button, control] of [["dockUpgrades", "electricityBuy"], ["dockChips", "chipBuy"], ["dockTrain", "feedPC"]]) {
      await page.tap("#" + button);
      await page.waitForSelector("#" + control);
      assert.deepEqual(await page.locator("#scene").boundingBox(), frame);
      await page.tap("#phoneClose");
    }
    console.log(engine, width, height, "passed");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
