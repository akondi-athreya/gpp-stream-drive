import { mkdir } from "node:fs/promises";
import { chromium } from "@playwright/test";

const BASE_URL = "http://localhost:3000";
const OUTPUT_DIR = "public/screenshots";

async function capture() {
  await mkdir(OUTPUT_DIR, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 980 },
    deviceScaleFactor: 1,
  });

  await page.goto(BASE_URL, { waitUntil: "domcontentloaded" });
  await page.locator('[data-test-id="file-browser-container"]').waitFor({ state: "visible" });
  await page.getByRole("button", { name: /^my_folder$/i }).waitFor({ state: "visible" });
  await page.waitForTimeout(500);

  await page.screenshot({
    path: `${OUTPUT_DIR}/explorer-overview.png`,
    fullPage: true,
  });

  const folderButton = page.getByRole("button", { name: /^my_folder$/i });
  await folderButton.waitFor({ state: "visible" });
  await folderButton.click();

  const textFileButton = page.getByRole("button", { name: /^note\.txt$/i });
  await textFileButton.waitFor({ state: "visible" });
  await textFileButton.click();
  await page.locator('[data-test-id="file-preview-sidebar"]').waitFor({ state: "visible" });
  await page.waitForTimeout(700);
  await page.screenshot({
    path: `${OUTPUT_DIR}/text-preview-sidebar.png`,
    fullPage: true,
  });

  await page.keyboard.press("Escape");
  await page.waitForTimeout(400);

  const rootBreadcrumb = page.locator('[data-test-id="breadcrumb-link-root"]');
  await rootBreadcrumb.click();
  await page.waitForTimeout(400);

  const imageFileButton = page.getByRole("button", { name: /^test\.png$/i });
  await imageFileButton.waitFor({ state: "visible" });
  await imageFileButton.click();
  await page.locator('[data-test-id="file-preview-sidebar"]').waitFor({ state: "visible" });
  await page.waitForTimeout(700);
  await page.screenshot({
    path: `${OUTPUT_DIR}/image-preview-sidebar.png`,
    fullPage: true,
  });

  await browser.close();
  console.log("Documentation screenshots created in public/screenshots");
}

capture().catch((error) => {
  console.error("Failed to capture screenshots:", error);
  process.exitCode = 1;
});