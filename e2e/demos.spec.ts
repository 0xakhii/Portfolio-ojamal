import { expect, test, type Page } from "@playwright/test";

const runDemo = async (page: Page, slug: string, title: string) => {
  await page.goto(`/demos/${slug}`);
  await page.getByRole("button", { name: "Run demo" }).click();
  const frame = page.frameLocator(`iframe[title^="${title}"]`);
  await expect(frame.locator('#stage[data-state="running"]')).toBeVisible({
    timeout: 45_000,
  });
  return frame;
};

test("homepage renders Selected Works and navigates to Wasm Demos and Data Science Lab", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { level: 1, name: /OMAR\s*JAMAL/i }),
  ).toBeVisible();
  await expect(page.getByText("Inception-of-Context")).toBeVisible();
  await expect(page.getByText(/LGTM — Looks Good To Monitor/)).toBeVisible();

  await page.getByRole("link", { name: /Open Wasm Catalog/i }).click();
  await expect(page).toHaveURL(/\/demos$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "C/C++ demos" }),
  ).toBeVisible();

  await page.goto("/");
  await page
    .getByRole("link", { name: "Open Data Science Lab", exact: true })
    .click();
  await expect(page).toHaveURL(/\/data-science$/);
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Python for Data Science Lab",
    }),
  ).toBeVisible();
});

test("catalog lists every demo and links to its page", async ({ page }) => {
  await page.goto("/demos");
  await expect(
    page.getByRole("heading", { level: 1, name: "C/C++ demos" }),
  ).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(5);
  await expect(page.getByText("minishell — POSIX Unix Shell")).toBeVisible();
  await expect(page.getByText("ft_irc — RFC 2812 IRC Server")).toBeVisible();
  await page.getByRole("link", { name: "Boids flocking" }).click();
  await expect(page).toHaveURL(/\/demos\/boids-flocking$/);
});

test("unknown slugs show a not-found page, not an iframe", async ({ page }) => {
  await page.goto("/demos/does-not-exist");
  await expect(page.getByText("Demo not found")).toBeVisible();
  await expect(page.locator("iframe")).toHaveCount(0);
});

test("keyboard: the Run button is reachable with Tab and activates with Enter", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "no physical keyboard");
  await page.goto("/demos/expr-calc");
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press("Tab");
    if (
      await page
        .getByRole("button", { name: "Run demo" })
        .evaluate((el) => el === document.activeElement)
    )
      break;
  }
  await expect(page.getByRole("button", { name: "Run demo" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(
    page.locator('iframe[title^="Expression calculator"]'),
  ).toBeVisible();
});

test("nothing is downloaded before the user presses Run", async ({ page }) => {
  const wasm: string[] = [];
  page.on("request", (r) => {
    if (r.url().endsWith(".wasm")) wasm.push(r.url());
  });
  await page.goto("/demos/boids-flocking");
  await page.waitForLoadState("networkidle");
  expect(wasm).toHaveLength(0);
});

test("expr-calc: evaluates, keeps state, and never renders HTML from input", async ({
  page,
}) => {
  const frame = await runDemo(page, "expr-calc", "Expression calculator");
  const input = frame.locator("#cli-input");
  await input.fill("x = 2 + 2 * 3");
  await input.press("Enter");
  await input.fill("x * 2");
  await input.press("Enter");
  await expect(frame.locator("#console")).toContainText("16");
  await input.fill("<img src=x onerror=alert(1)>");
  await input.press("Enter");
  await expect(frame.locator("#console")).toContainText(
    "error: unexpected '<'",
  );
  await expect(frame.locator("#console img")).toHaveCount(0);
});

test("boids: renders, animates, pauses, and the Stop button unloads the iframe", async ({
  page,
}) => {
  const frame = await runDemo(page, "boids-flocking", "Boids flocking");
  const canvas = frame.locator("#canvas");
  await expect(canvas).toBeVisible();
  const shot = () => canvas.screenshot();
  const a = await shot();
  await page.waitForTimeout(400);
  const b = await shot();
  expect(Buffer.compare(a, b), "frames differ while running").not.toBe(0);
  await frame.getByRole("button", { name: "Pause" }).click();
  await page.waitForTimeout(200);
  const c = await shot();
  await page.waitForTimeout(400);
  const d = await shot();
  expect(Buffer.compare(c, d), "frames are identical while paused").toBe(0);
  await page.getByRole("button", { name: "Stop demo" }).click();
  await expect(page.locator("iframe")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Run demo" })).toBeVisible();
});

test("cub3d: renders, responds to toolbar actions, and stops cleanly", async ({
  page,
}) => {
  const frame = await runDemo(page, "cub3d", "Cub3D Raycaster");
  const canvas = frame.locator("#canvas");
  await expect(canvas).toBeVisible();
  const before = await canvas.screenshot();
  await frame.getByRole("button", { name: "Turn Right" }).click();
  await page.waitForTimeout(250);
  const after = await canvas.screenshot();
  expect(
    Buffer.compare(before, after),
    "turning changes rendered raycast view",
  ).not.toBe(0);
  await frame.getByRole("button", { name: "Minimap" }).click();
  await frame.getByRole("button", { name: "Reset" }).click();
  await page.getByRole("button", { name: "Stop demo" }).click();
  await expect(page.locator("iframe")).toHaveCount(0);
});

test("so-long: renders level, responds to move action, and stops cleanly", async ({
  page,
}) => {
  const frame = await runDemo(page, "so-long", "so_long (2D Tile Game)");
  const canvas = frame.locator("#canvas");
  await expect(canvas).toBeVisible();
  const before = await canvas.screenshot();
  await frame.getByRole("button", { name: "Right" }).click();
  await page.waitForTimeout(200);
  const after = await canvas.screenshot();
  expect(Buffer.compare(before, after), "stepping updates tile frame").not.toBe(
    0,
  );
  await frame.getByRole("button", { name: "Next Level" }).click();
  await page.getByRole("button", { name: "Stop demo" }).click();
  await expect(page.locator("iframe")).toHaveCount(0);
});

test("push-swap: animates stack sorting, pauses, and stops cleanly", async ({
  page,
}) => {
  const frame = await runDemo(page, "push-swap", "push_swap Visualizer");
  const canvas = frame.locator("#canvas");
  await expect(canvas).toBeVisible();
  const shot = () => canvas.screenshot();
  const a = await shot();
  await page.waitForTimeout(350);
  const b = await shot();
  expect(Buffer.compare(a, b), "stack bars animate during sort").not.toBe(0);
  await frame.getByRole("button", { name: "Pause" }).click();
  await page.waitForTimeout(200);
  const c = await shot();
  await page.waitForTimeout(350);
  const d = await shot();
  expect(Buffer.compare(c, d), "frames freeze when paused").toBe(0);
  await page.getByRole("button", { name: "Stop demo" }).click();
  await expect(page.locator("iframe")).toHaveCount(0);
});

test("boids: pointer (mouse or touch) interacts without scrolling the page", async ({
  page,
  isMobile,
}) => {
  const frame = await runDemo(page, "boids-flocking", "Boids flocking");
  const box = (await page.locator("iframe").boundingBox())!;
  const before = await page.evaluate(() => window.scrollY);
  if (isMobile)
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  else {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + 50, box.y + 50);
    await page.mouse.up();
  }
  expect(await page.evaluate(() => window.scrollY)).toBe(before);
  await expect(frame.locator('#stage[data-state="running"]')).toBeVisible();
});

test("data-science: explores DataTable charts, RGB filters, and DOD statistics", async ({
  page,
}) => {
  await page.goto("/data-science");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Python for Data Science Lab",
    }),
  ).toBeVisible();
  await page.getByRole("button", { name: /aff_pop/i }).click();
  await page.getByRole("button", { name: /projection_life/i }).click();

  await page.getByRole("tab", { name: /Array & RGB Filters/i }).click();
  await expect(page.getByText(/shape: \(240, 360, 3\)/)).toBeVisible();
  await page.getByRole("button", { name: "ft_invert" }).click();
  await expect(page.getByRole("button", { name: "ft_invert" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  await page.getByRole("tab", { name: /DOD Statistics/i }).click();
  await expect(page.getByText("95.60")).toBeVisible();
  await expect(page.getByText("42.00")).toBeVisible();
});

test("without WebAssembly the page shows the fallback and never loads the iframe", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "WebAssembly", {
      value: undefined,
      configurable: true,
    }),
  );
  await page.goto("/demos/boids-flocking");
  await expect(
    page.getByRole("alert").filter({ hasText: /cannot run WebAssembly/i }),
  ).toBeVisible();
  await expect(page.locator("iframe")).toHaveCount(0);
  await expect(page.locator('img[alt*="flock"]').first()).toBeVisible();
});

test("a broken demo URL reports an error instead of hanging", async ({
  page,
}) => {
  await page.route("**/wasm/boids-flocking/boids-flocking.wasm", (r) =>
    r.abort(),
  );
  await page.goto("/demos/boids-flocking");
  await page.getByRole("button", { name: "Run demo" }).click();
  await expect(page.getByText(/Could not run this demo/)).toBeVisible({
    timeout: 50_000,
  });
});
