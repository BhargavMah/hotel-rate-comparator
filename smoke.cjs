const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  try {
    const page = await browser.newPage();
    await page.goto("http://localhost:3000");
    await page.waitForSelector("form");
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: "/tmp/home.png", fullPage: true });
    await page.getByText("Mumbai").click();
    await page.getByText("Search hotels").click();
    await page.getByText(/Supplier [AB]/).waitFor({ timeout: 10000 });
    const summary = await page.locator("article").innerText();
    assert.match(summary, /₹[2-6],\d{3}/);
    assert.match(summary, /INR/);
    console.log(summary);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: "/tmp/mobile.png", fullPage: true });
    assert(
      await page.evaluate(() => document.documentElement.scrollWidth <= 390),
    );
    await page.getByText("Search hotels").click();
    await page.getByText("Cancel").click();
    assert.equal(await page.locator("article").count(), 0);
  } finally {
    await browser.close();
  }
})();
