import { expect, test, type Page } from "@playwright/test";

const FOLDER_NODE_PREFIX = "tree-folder-node-";

function folderPathFromTestId(testId: string): string {
  const folderName = testId.replace(FOLDER_NODE_PREFIX, "");
  return `/${folderName}`;
}

async function waitForRootDirectoryLoad(page: Page): Promise<void> {
  await page.waitForResponse(
    (response) =>
      response.url().includes("/api/smb/list?path=%2F") && response.status() === 200
  );
}

test("API list endpoint returns schema", async ({ request }) => {
  const response = await request.get("/api/smb/list?path=/");
  expect(response.status()).toBe(200);

  const body = await response.json();
  expect(Array.isArray(body)).toBeTruthy();

  if (body.length > 0) {
    const first = body[0] as {
      name?: unknown;
      type?: unknown;
      size?: unknown;
      lastModified?: unknown;
    };

    expect(typeof first.name).toBe("string");
    expect(first.type === "file" || first.type === "directory").toBeTruthy();
    expect(typeof first.size).toBe("number");
    expect(typeof first.lastModified).toBe("string");
  }
});

test("Folder expansion lazy-loads children with loading indicator", async ({ page }) => {
  await page.goto("/");
  await waitForRootDirectoryLoad(page);

  const folderToggle = page.locator(`[data-test-id^="${FOLDER_NODE_PREFIX}"]`).first();
  const folderCount = await page.locator(`[data-test-id^="${FOLDER_NODE_PREFIX}"]`).count();
  test.skip(folderCount === 0, "No folders available in SMB share for lazy-load test.");

  await expect(folderToggle).toBeVisible();
  const folderTestId = await folderToggle.getAttribute("data-test-id");
  expect(folderTestId).toBeTruthy();

  const folderPath = folderPathFromTestId(folderTestId!);
  const encodedPath = encodeURIComponent(folderPath);

  await page.route(`**/api/smb/list?path=${encodedPath}`, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    await route.continue();
  });

  const requestPromise = page.waitForRequest((request) =>
    request.url().includes(`/api/smb/list?path=${encodedPath}`)
  );

  await folderToggle.click();
  await requestPromise;

  const folderName = folderPath.slice(1);
  await expect(page.locator(`[data-test-id="tree-loading-${folderName}"]`)).toBeVisible();
  await expect(page.locator(`[data-test-id="tree-children-${folderName}"]`)).toBeVisible();
});

test("Folder re-expansion uses cache (no duplicate API call)", async ({ page }) => {
  await page.goto("/");
  await waitForRootDirectoryLoad(page);

  const folderToggle = page.locator(`[data-test-id^="${FOLDER_NODE_PREFIX}"]`).first();
  const folderCount = await page.locator(`[data-test-id^="${FOLDER_NODE_PREFIX}"]`).count();
  test.skip(folderCount === 0, "No folders available in SMB share for cache test.");

  await expect(folderToggle).toBeVisible();
  const folderTestId = await folderToggle.getAttribute("data-test-id");
  expect(folderTestId).toBeTruthy();

  const folderPath = folderPathFromTestId(folderTestId!);
  const encodedPath = encodeURIComponent(folderPath);
  const folderName = folderPath.slice(1);

  let requestCount = 0;
  page.on("request", (request) => {
    if (request.url().includes(`/api/smb/list?path=${encodedPath}`)) {
      requestCount += 1;
    }
  });

  await folderToggle.click();
  await expect(page.locator(`[data-test-id="tree-children-${folderName}"]`)).toBeVisible();

  await folderToggle.click();
  await expect(page.locator(`[data-test-id="tree-children-${folderName}"]`)).toHaveCount(0);

  await folderToggle.click();
  await expect(page.locator(`[data-test-id="tree-children-${folderName}"]`)).toBeVisible();

  expect(requestCount).toBe(1);
});

test("Breadcrumb reflects navigation and root link is clickable", async ({ page }) => {
  await page.goto("/");
  await waitForRootDirectoryLoad(page);

  await expect(page.locator('[data-test-id="breadcrumb-bar"]')).toBeVisible();

  const folderToggle = page.locator(`[data-test-id^="${FOLDER_NODE_PREFIX}"]`).first();
  const folderCount = await page.locator(`[data-test-id^="${FOLDER_NODE_PREFIX}"]`).count();
  test.skip(folderCount === 0, "No folders available in SMB share for breadcrumb test.");

  const row = folderToggle.locator("xpath=..");
  const folderNameButton = row.locator("button").nth(1);
  const folderName = (await folderNameButton.textContent())?.trim() || "";
  test.skip(folderName.length === 0, "Could not determine folder name from tree row.");

  await folderNameButton.click();

  await expect(
    page.locator(`[data-test-id="breadcrumb-link-${folderName.toLowerCase()}"]`)
  ).toBeVisible();

  await page.locator('[data-test-id="breadcrumb-link-root"]').click();
  await expect(
    page.locator(`[data-test-id="breadcrumb-link-${folderName.toLowerCase()}"]`)
  ).toHaveCount(0);
});

test("Initial server HTML does not include SMB directory nodes", async ({ request }) => {
  const response = await request.get("/");
  expect(response.status()).toBe(200);

  const html = await response.text();
  expect(html).toContain('data-test-id="file-browser-container"');
  expect(html).not.toContain("tree-folder-node-");
});
