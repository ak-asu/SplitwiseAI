const { chromium } = require("playwright");
const path = require("path");

(async () => {
  const browser = await chromium.launch({ headless: true });

  const phoneCtx = await browser.newContext({
    viewport: { width: 430, height: 932 },
    deviceScaleFactor: 2,
  });
  const page = await phoneCtx.newPage();
  page.on("console", () => {});
  page.on("pageerror", () => {});

  const dir = path.join(__dirname);

  // 1. Initial empty state (no image, no description)
  await page.goto("http://localhost:19006/", { waitUntil: "networkidle" });
  await page.waitForTimeout(3000);
  await page.screenshot({ path: path.join(dir, "01-initial.png") });
  console.log("✓ Screenshot 1: initial empty state");

  // 2. Description entered state
  await page.goto("http://localhost:19006/", { waitUntil: "networkidle" });
  await page.waitForTimeout(2000);
  // Type in description
  const textarea = await page.$('[placeholder="Enter bill split description"]');
  if (textarea) {
    await textarea.click();
    await page.keyboard.type("Alice had the salmon ($24), Bob had the burger ($18), Carol had the salad ($14). Split drinks ($30) evenly.");
    await page.screenshot({ path: path.join(dir, "02-description.png") });
    console.log("✓ Screenshot 2: description entered");
  } else {
    console.log("⚠ Could not find textarea");
  }

  // 3. Full demo state: image + description + results
  await page.goto("http://localhost:19006/?demo=1", { waitUntil: "networkidle" });
  await page.waitForTimeout(3000);
  await page.screenshot({ path: path.join(dir, "03-results.png") });
  console.log("✓ Screenshot 3: results with mock data");

  // 4. Wide desktop view of results
  await phoneCtx.close();
  const desktopCtx = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1,
  });
  const desktopPage = await desktopCtx.newPage();
  desktopPage.on("console", () => {});
  desktopPage.on("pageerror", () => {});
  await desktopPage.goto("http://localhost:19006/?demo=1", { waitUntil: "networkidle" });
  await desktopPage.waitForTimeout(3000);
  await desktopPage.screenshot({ path: path.join(dir, "04-desktop-results.png") });
  console.log("✓ Screenshot 4: desktop results view");

  await browser.close();
  console.log("All screenshots saved.");
})();
