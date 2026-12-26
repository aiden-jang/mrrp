import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function noOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
}
async function accessible(page: Page) {
  const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(result.violations).toEqual([]);
}

test("a folded note fits below the four cat actions on a 3x phone", async ({ page, browser }) => {
  await page.goto("/");
  await page.getByLabel("Your name", { exact: true }).fill("Sam");
  await page.getByRole("button", { name: "Make a room" }).click();
  await page.getByRole("button", { name: "Write her notes" }).click();
  await page.getByLabel("Note for day 1", { exact: true }).fill("Warm spot reserved.");
  await page.getByRole("button", { name: "Save notes" }).click();
  await expect(page.locator("#notes-panel")).toBeHidden();
  const cat = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
    serviceWorkers: "block",
  });
  try {
    await cat.goto(page.url());
    await cat.getByRole("button", { name: "Go in" }).tap();
    const note = cat.locator("summary").filter({ hasText: "Open your note" });
    await expect(note).toBeVisible();
    await cat.evaluate(() => document.fonts.ready);
    await noOverflow(cat);
    const canvas = (await cat.locator("canvas").first().boundingBox())!;
    expect(canvas.height).toBeGreaterThanOrEqual(260);
    const summary = (await note.boundingBox())!;
    expect(summary.y).toBeLessThanOrEqual(620);
    const letter = (await note.locator("..").boundingBox())!;
    expect(letter.y + letter.height).toBeLessThan(844);
    const play = cat.getByText("Play together", { exact: true });
    expect((await play.boundingBox())!.y).toBeGreaterThan(summary.y + summary.height);
    await expect(cat.getByRole("button", { name: "Get in the box" })).toHaveCount(0);
    const skip = cat.getByRole("link", { name: "Skip to notes" });
    await skip.press("Enter");
    await expect(cat.locator("#room-actions")).toBeFocused();
    await note.tap();
    await cat.getByRole("button", { name: "Say something back" }).tap();
    await expect(cat.getByText("Warm spot reserved.", { exact: true }).first()).toBeVisible();
    await noOverflow(cat);
  } finally {
    await cat.close();
  }
});

test("incomplete room links explain how to recover", async ({ page }) => {
  for (const path of ["/r", "/r/", "/r/x", "/r/abc/extra"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: "This room link is incomplete." })).toBeVisible();
    await expect(page.getByRole("link", { name: "Back to mrrp", exact: true })).toHaveAttribute("href", "/");
    await noOverflow(page);
  }
});

for (const width of [1440, 390, 320]) {
  test(`room setup stays usable at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 1440 ? 1000 : 844 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await noOverflow(page);
    await accessible(page);
    await page.getByLabel("Your name", { exact: true }).fill("River");
    await page.getByLabel("Your name", { exact: true }).press("Enter");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("room");
    await noOverflow(page);
    await accessible(page);
    const edit = page.getByRole("button", { name: "Change the cat and room", exact: true });
    await edit.click();
    const panel = page.getByRole("region", { name: "Edit cat appearance and room" });
    await expect(panel).toBeFocused();
    await page.getByLabel("Her name", { exact: true }).fill("Bean");
    await page.getByRole("button", { name: "Her day", exact: true }).click();
    const timezone = page.getByLabel("Her timezone", { exact: true });
    await timezone.selectOption(
      (await timezone.inputValue()) === "Asia/Tokyo" ? "Europe/London" : "Asia/Tokyo",
    );
    const clocks = page.locator('time[aria-label^="Room time"]');
    await expect(clocks).toHaveCount(2);
    await expect.poll(async () => new Set(await clocks.allTextContents()).size).toBe(1);
    await noOverflow(page);
    await accessible(page);
    await panel.getByRole("button", { name: "The room", exact: true }).click();
    const rose = panel.getByRole("button", { name: "Rose", exact: true });
    await rose.click();
    const preview = panel.getByRole("button", { name: "Preview room" });
    if (width < 1024) {
      await expect(preview).toBeInViewport();
      await preview.press("Enter");
      await expect(page.locator("canvas").first()).toBeInViewport({ ratio: 0.99 });
      const back = panel.getByRole("button", { name: "Back to edits" });
      await expect(back).toBeFocused();
      await expect(back).toBeInViewport();
      await back.press("Enter");
      await expect(rose).toBeFocused();
      await expect(rose).toBeInViewport({ ratio: 0.99 });
      await expect(rose).toHaveAttribute("aria-pressed", "true");
      await expect(panel.getByRole("button", { name: "Save", exact: true })).toBeInViewport();
    } else await expect(preview).toBeHidden();
    await noOverflow(page);
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(edit).toBeFocused();
    const notes = page.getByRole("button", { name: "Write her notes", exact: true });
    await notes.click();
    await expect(page.getByRole("region", { name: "Notes for Bean" })).toBeFocused();
    await page.getByLabel("Note for day 1", { exact: true }).fill("a".repeat(300));
    await page.getByRole("button", { name: "Next day" }).click();
    await page.getByLabel("Note for day 2", { exact: true }).fill("Tomorrow");
    await page.getByRole("combobox", { name: "Jump to day" }).selectOption("1");
    await expect(page.getByLabel("Note for day 1", { exact: true })).toHaveValue("a".repeat(280));
    await page.getByRole("button", { name: "Next day" }).click();
    await expect(page.getByLabel("Note for day 2", { exact: true })).toHaveValue("Tomorrow");
    await page.getByRole("button", { name: "Previous day" }).click();
    await noOverflow(page);
    await accessible(page);
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(notes).toBeFocused();
    await page.getByText("How this room works", { exact: true }).click();
    await expect(page.getByText(/The cat has declined a schedule/)).toBeVisible();
    await expect(page.getByRole("link", { name: "privacy", exact: true })).toBeVisible();
    const links = page.getByRole("navigation", { name: "Help and information" }).getByRole("link");
    await expect(links.first()).toBeVisible();
    for (const link of await links.all()) {
      const box = await link.boundingBox();
      expect(box?.width).toBeGreaterThanOrEqual(44);
      expect(box?.height).toBeGreaterThanOrEqual(44);
    }
    await noOverflow(page);
  });
}

test("a failed notes fetch leaves the room closed and offers a safe retry", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Your name", { exact: true }).fill("River");
  await page.getByRole("button", { name: "Make a room" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("room");
  await page.route("**/api/room/*/notes**", (route) => route.fulfill({ status: 503, body: "offline" }));
  await page.getByRole("button", { name: /Write her notes/ }).click();
  await expect(page.getByText(/saved notes haven’t changed/)).toBeVisible();
  await expect(page.getByRole("region", { name: "Notes for Bean" })).toHaveCount(0);
  await page.unroute("**/api/room/*/notes**");
  await page.getByRole("button", { name: /Write her notes/ }).click();
  await expect(page.getByLabel("Note for day 1", { exact: true })).toBeVisible();
});

test("a failed notes save keeps the words and shows the error beside the save controls", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Your name", { exact: true }).fill("River");
  await page.getByRole("button", { name: "Make a room", exact: true }).click();
  await page.getByRole("button", { name: "Write her notes", exact: true }).click();
  const first = page.getByLabel("Note for day 1", { exact: true });
  await first.fill("These words should survive the failed save.");
  await page.route("**/api/room/*/notes", (route) => route.fulfill({ status: 503, body: "offline" }));
  await page.getByRole("button", { name: "Save notes", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("your words are still here");
  await expect(page.getByRole("alert")).toBeInViewport();
  await expect(first).toHaveValue("These words should survive the failed save.");
  await page.unroute("**/api/room/*/notes");
  await page.getByRole("button", { name: "Save notes", exact: true }).click();
  await expect(page.locator("#notes-panel")).toHaveCount(0);
});

test("an invitation keeps the consent button and the whole scene in a short landscape window", async ({
  page,
}) => {
  await page.setViewportSize({ width: 640, height: 360 });
  await page.goto("/r/abc123");
  await expect(page.getByRole("button", { name: "Go in", exact: true })).toBeInViewport();
  await expect
    .poll(() =>
      page.locator("canvas").evaluate((canvas: HTMLCanvasElement) => {
        const corner = canvas.getContext("2d")!.getImageData(canvas.width - 1, canvas.height - 1, 1, 1);
        const scale = canvas.height / 80;
        return (
          Number.isInteger(scale) &&
          canvas.width / scale <= 160 &&
          canvas.width / scale >= 60 &&
          corner.data[3] === 255
        );
      }),
    )
    .toBe(true);
});

test("occupied rooms give the scene space while keeping both seats' controls reachable", async ({
  page,
  browser,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByLabel("Your name", { exact: true }).fill("River");
  await page.getByLabel("Your name", { exact: true }).press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("room");
  const guest = await browser.newContext({ serviceWorkers: "block", reducedMotion: "reduce" });
  try {
    const her = await guest.newPage();
    await her.goto(page.url());
    await her.getByRole("button", { name: "Go in", exact: true }).click();
    await expect(page.getByRole("button", { name: "Pet her", exact: true })).toBeVisible();
    for (const [surface, name] of [
      [page, "Keep her company"],
      [her, "Be a cat about it"],
    ] as const) {
      for (const [width, height] of [
        [1440, 1000],
        [390, 844],
        [640, 360],
        [667, 320],
        [740, 320],
      ] as const) {
        await surface.setViewportSize({ width, height });
        const canvas = surface.locator("canvas").first();
        await expect
          .poll(async () => {
            const box = await canvas.boundingBox();
            return (
              box !== null && box.width <= width && (width === 1440 ? box.height > 320 : box.height < height)
            );
          })
          .toBe(true);
        const dock = surface.getByRole("region", { name, exact: true });
        const scene = (await canvas.boundingBox())!;
        const controls = (await dock.boundingBox())!;
        if (height <= 500) {
          expect(scene.height).toBeGreaterThanOrEqual(160);
          expect(controls.x).toBeGreaterThanOrEqual(scene.x + scene.width);
          expect(controls.y).toBeLessThan(scene.y + scene.height);
          await expect(canvas).toBeInViewport({ ratio: 0.99 });
          await expect(dock).toBeInViewport({ ratio: 0.99 });
        } else {
          expect(controls.y).toBeGreaterThanOrEqual(scene.y + scene.height);
        }
        await expect(dock.locator("fieldset > :is(button, a):visible")).toHaveCount(4);
        for (const action of await dock.locator("button:visible, a:visible, summary:visible").all()) {
          expect((await action.boundingBox())!.height).toBeGreaterThanOrEqual(44);
        }
        await noOverflow(surface);
      }
    }
  } finally {
    await guest.close();
  }
});
