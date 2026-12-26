import { expect, test as base, type Page } from "@playwright/test";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const games = (page: Page) => page.getByRole("group", { name: "Play together" });
const keys = (page: Page) => page.getByRole("group", { name: "Piano keys" });
const bubbles = (page: Page) => page.getByRole("group", { name: "Shared bubbles" });

const test = base.extend<{ cat: Page }>({
  cat: async ({ page, browser }, use) => {
    await page.goto("/");
    await page.getByPlaceholder("your name").fill("Rowan");
    await button(page, "Make a room").click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("room");
    const phone = await browser.newContext({
      viewport: { width: 375, height: 812 },
      hasTouch: true,
      reducedMotion: "reduce",
      serviceWorkers: "block",
    });
    try {
      const cat = await phone.newPage();
      await cat.goto(page.url());
      await button(cat, "Go in").tap();
      await cat.getByText("Play together", { exact: true }).click();
      await page.getByText("Play together", { exact: true }).click();
      await expect(games(cat)).toBeVisible();
      await expect(games(page)).toBeVisible();
      await use(cat);
    } finally {
      await phone.close();
    }
  },
});

test("a duet keeps a failed melody, waits for the other seat, and lets them start the next round", async ({
  page,
  cat,
}) => {
  const start = button(page, "Piano duet");
  await expect(start).toBeEnabled();
  await start.press("Enter");
  await expect(keys(page).getByRole("button")).toHaveCount(5);
  await expect(button(page, "Piano key 1")).toBeEnabled();
  await expect(button(page, "Piano key 1")).toBeFocused();
  await expect(button(cat, "Piano key 1")).toBeDisabled();
  await page.route("**/play", (route) => route.abort(), { times: 1 });
  for (const n of [1, 3, 5]) await button(page, `Piano key ${n}`).press("Enter");
  await expect(button(page, "Retry")).toBeEnabled();
  await expect(page.getByRole("group", { name: "You, 1, 3, 5" })).toBeVisible();
  await expect(cat.getByRole("group", { name: "Rowan, no notes yet" })).toBeVisible();
  await expect(button(cat, "Piano key 1")).toBeDisabled();

  await button(page, "Retry").press("Enter");
  await expect(cat.getByRole("group", { name: "Rowan, 1, 3, 5" })).toBeVisible();
  await expect(button(page, "Piano key 1")).toBeDisabled();
  for (const n of [4, 2, 1]) await button(cat, `Piano key ${n}`).tap();
  await expect(page.getByRole("group", { name: "Bean, 4, 2, 1" })).toBeVisible();
  await expect(keys(cat)).toHaveCount(0);
  await expect(button(cat, "Save duet and wind up the music box")).toBeVisible();
  const replay = button(page, "Replay");
  await expect(replay).toBeEnabled();
  await replay.press("Enter");
  await expect(replay).toBeDisabled();
  await expect(replay).toBeEnabled();

  await button(cat, "Save duet").tap();
  for (const seat of [cat, page]) await expect(button(seat, "Wind up")).toBeVisible();
  await button(cat, "New duet").tap();
  await expect(button(cat, "Piano key 1")).toBeEnabled();
  await expect(page.getByRole("group", { name: "Bean, no notes yet" })).toBeVisible();
  await expect(button(page, "Piano key 1")).toBeDisabled();
  await button(page, "End game").press("Enter");
  await expect(keys(page)).toHaveCount(0);
  await expect(keys(cat)).toHaveCount(0);
  await expect(start).toBeFocused();
  await cat.reload();
  for (const seat of [cat, page]) {
    const box = button(seat, "Wind up the music box");
    await expect(box).toBeVisible();
    const art = await box.locator("svg").first().boundingBox();
    const scene = await seat.locator("canvas").first().boundingBox();
    expect(art!.width).toBeGreaterThan(0);
    expect(art!.x + art!.width).toBeLessThan(scene!.x + scene!.width * 0.2);
    if (seat === cat) await box.tap();
    else await box.press("Enter");
    await expect(seat.getByText("Playing your saved duet.", { exact: true })).toHaveCount(1);
    await expect(box).toBeDisabled();
    expect(await seat.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test("both seats pop bubbles, see who claimed them after reload, and play again", async ({ page, cat }) => {
  await button(cat, "Bubble play").tap();
  await expect(bubbles(page).getByRole("button", { name: /^Pop bubble/ })).toHaveCount(5);
  const first = button(page, "Pop bubble 1");
  await first.focus();
  await first.press("Space");
  await expect(button(page, "Bubble 1, popped by you")).toBeDisabled();
  await expect(button(cat, "Bubble 1, popped by Rowan")).toBeDisabled();
  await expect(button(page, "Pop bubble 2")).toBeFocused();
  await button(cat, "Pop bubble 2").tap();
  await expect(button(page, "Bubble 2, popped by Bean")).toBeDisabled();
  await cat.reload();
  await expect(button(cat, "Bubble 1, popped by Rowan")).toBeDisabled();
  await expect(button(cat, "Bubble 2, popped by you")).toBeDisabled();

  await button(page, "Pop bubble 3").press("Enter");
  await expect(button(cat, "Bubble 3, popped by Rowan")).toBeDisabled();
  await button(cat, "Pop bubble 4").tap();
  await expect(button(page, "Bubble 4, popped by Bean")).toBeDisabled();
  await button(page, "Pop bubble 5").press("Enter");
  for (const seat of [page, cat]) {
    await expect(seat.getByText("All five together!", { exact: true })).toBeVisible();
    await expect(button(seat, "Play again")).toBeEnabled();
  }
  await button(page, "Play again").press("Enter");
  for (const seat of [page, cat])
    await expect(bubbles(seat).getByRole("button", { name: /^Pop bubble/ })).toHaveCount(5);
  await button(cat, "End game").tap();
  await expect(bubbles(page)).toHaveCount(0);
  await expect(bubbles(cat)).toHaveCount(0);
  await expect(button(cat, "Bubble play")).toBeFocused();
});

test("both seats can call the cat, match a tap and exchange window lights", async ({ page, cat }) => {
  await button(page, "Call Bean").press("Enter");
  await expect(page.getByText("Bean!", { exact: true })).toBeVisible();
  await button(cat, "Call my name").tap();
  await expect(cat.getByText("Bean!", { exact: true })).toBeVisible();
  await page.getByText("Around the room", { exact: true }).click();
  await page.getByText("Things in the room", { exact: true }).click();
  await button(page, "the plant").press("Enter");
  await button(cat, "Join in with Rowan at the plant").tap();
  await expect(page.getByText("Both of you reached for the plant.", { exact: true })).toHaveCount(1);
  const windowButton = button(page, "the window");
  await windowButton.press("Enter");
  await windowButton.press("Enter");
  await button(cat, "Send a light back to Rowan").tap();
  for (const seat of [page, cat]) {
    await expect(seat.getByText(/Your light glows beside/)).toHaveCount(1);
    await expect(seat.getByRole("button", { name: /Send a light back/ })).toHaveCount(0);
    expect(await seat.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});
