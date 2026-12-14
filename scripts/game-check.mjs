// A new browser context keeps test cities separate from personal saves.
import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { preview } from "vite";

const server = await preview({
  preview: { port: 0, host: "127.0.0.1", open: false },
});
let browser;
try {
  const url = server.resolvedUrls.local[0];
  browser =
    process.env.ENGINE === "webkit"
      ? await webkit.launch()
      : await chromium.launch({
          channel: process.env.CHROME_CHANNEL || "chrome",
        });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  const errors = [];
  page.on("pageerror", (e) => {
    console.error(e.message);
    errors.push(e.message);
  });
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("dialog", (d) => d.accept());
  const label = (t) => page.getByText(t, { exact: true }).first();
  const click = (t) => label(t).click();
  const icon = (t) => page.getByTitle(t, { exact: true }).first().click();
  const aside = page.locator("aside");
  const state = async (t) => {
    await label(t).waitFor();
    assert.ok(await label(t).isVisible());
  };
  const capture = async () =>
    page.screenshot({ clip: { x: 300, y: 140, width: 680, height: 500 } });
  page.setDefaultTimeout(10000);
  await page.goto(url);
  await state("居民");
  assert.equal(await page.title(), "小小人间 · MiniCity");
  assert.equal(await page.locator("vite-error-overlay").count(), 0);
  await icon("暂停 · 空格");
  const time = await page.locator(".date").innerText();
  await page.mouse.click(650, 300);
  await state("建筑详情");
  assert.match(await aside.innerText(), /钟楼市政厅/);
  await icon("关闭");
  const initial = await capture();
  await icon("拉近");
  await page.waitForTimeout(650);
  assert.notDeepEqual(await capture(), initial);
  const angle = await page.locator(".compass div").getAttribute("style");
  await page.mouse.move(720, 450);
  await page.mouse.down({ button: "right" });
  await page.mouse.move(920, 415, { steps: 10 });
  await page.mouse.up({ button: "right" });
  await page.waitForFunction(
    (prev) =>
      document.querySelector(".compass div").getAttribute("style") !== prev,
    angle,
  );
  await icon("回到广场");
  assert.equal(await page.locator(".date").innerText(), time);
  console.log("✓ 启动、建筑拾取、暂停、缩放、旋转与复位");
  await click("居民");
  await aside.locator("input").fill("林小满");
  await aside.locator(".row").first().click();
  await click("收藏");
  await click("跟随");
  await state("停止跟随");
  await click("日记");
  await aside.locator("input").fill("市政厅");
  await aside.locator(".entry").first().click();
  await state("往事");
  await click("建造");
  await aside.locator("select").first().selectOption({ index: 0 });
  await aside.locator(".row").first().click();
  await state("操作完成");
  await click("改为步行街");
  await state("恢复通车");
  await click("恢复通车");
  await click("车道提速 ¥2,600");
  await state("已升级");
  console.log("✓ 居民搜索、收藏跟随、事件定位、建造及路段状态");
  await click("市政");
  await aside.locator("input[type=range]").first().press("ArrowRight");
  assert.match(await aside.innerText(), /13%/);
  await click("生活补助 · 已关闭");
  await click("自定义站点与顺序");
  await click("清空");
  for (let n of [14, 15, 21, 20])
    await aside
      .locator(".stops button")
      .nth(n - 1)
      .click();
  await click("启用线路");
  await state("1 路公交 · 4 站");
  await aside.locator(".row").first().click();
  await click("跟随公交");
  await state("停止跟随");
  await click("市政");
  await click("暴雨");
  await page.getByText(/举办广场音乐节/).click();
  await page.getByText(/音乐节进行中/).waitFor();
  await click("图层");
  for (let l of [
    "道路车流",
    "在场人数",
    "到店热度",
    "地价指数",
    "在场者幸福度",
  ]) {
    await click(l);
    await state(l + " · 关闭 ×");
  }
  await click("原景");
  await icon("设置与存档");
  const canvasWidth = () =>
    page.locator("canvas").evaluate((canvas) => canvas.width);
  await click("精细");
  const full = await canvasWidth();
  await click("流畅");
  assert.ok((await canvasWidth()) < full);
  await click("自动");
  assert.equal(await canvasWidth(), full);
  await click("声音关");
  await state("声音开");
  await click("独立保存");
  await state("已保存独立存档");
  await click("声音开");
  await click("新城市");
  await aside.waitFor({ state: "hidden" });
  await icon("设置与存档");
  await click("读取存档");
  await aside.waitFor({ state: "hidden" });
  await click("居民");
  await click("收藏");
  assert.match(await aside.innerText(), /林小满 ★/);
  await click("市政");
  await state("1 路公交 · 4 站");
  await state("生活补助 · 已启用");
  console.log("✓ 公交规划、政策、活动、声音、五种图层和独立读档");
  await click("电影");
  await page.locator("nav").waitFor({ state: "hidden" });
  await page.keyboard.press("Escape");
  await page.keyboard.press("f");
  await page.locator(".hint").waitFor();
  await page.waitForTimeout(700);
  const before = await capture();
  await page.keyboard.down("w");
  await page.waitForTimeout(550);
  await page.keyboard.up("w");
  assert.notDeepEqual(await capture(), before);
  await page.keyboard.press("Escape");
  await icon("设置与存档");
  await click("600×");
  await page.waitForFunction(
    () => !document.querySelector(".date span").textContent.includes("1日"),
  );
  await page.keyboard.press("Space");
  await icon("关闭");
  await page.evaluate(() =>
    window.dispatchEvent(new PageTransitionEvent("pagehide")),
  );
  await page.waitForTimeout(600);
  await page.reload();
  await click("市政");
  await state("1 路公交 · 4 站");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  for (const locator of ["nav", "aside", ".top"]) {
    let r = await page.locator(locator).boundingBox();
    assert.ok(
      r.x >= 0 && r.x + r.width <= 391 && r.y >= 0 && r.y + r.height <= 845,
    );
  }
  assert.deepEqual(errors, []);
  console.log("✓ 电影、漫步、高速跨日、刷新恢复、窄屏布局和控制台");
} finally {
  await browser?.close();
  await server.close();
}
