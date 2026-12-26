import { expect, test, type Locator, type Page } from "@playwright/test";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const album = (page: Page) => page.getByRole("dialog", { name: "Our album" });

async function photoPixels(image: Locator) {
  return image.evaluate(async (img: HTMLImageElement) => {
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const pen = canvas.getContext("2d")!;
    pen.drawImage(img, 0, 0);
    const colors = new Set(new Uint32Array(pen.getImageData(0, 0, canvas.width, canvas.height).data.buffer));
    return { width: canvas.width, height: canvas.height, colors: colors.size };
  });
}

test("a phone drawing and a live portrait can trade places in the shared frame after a reload", async ({
  page,
  browser,
}) => {
  await page.goto("/");
  await page.getByPlaceholder("your name").fill("Rowan");
  await button(page, "Make a room").click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("room");
  const phone = await browser.newContext({
    viewport: { width: 320, height: 750 },
    hasTouch: true,
    reducedMotion: "reduce",
    serviceWorkers: "block",
  });
  try {
    const cat = await phone.newPage();
    await cat.goto(page.url());
    await button(cat, "Go in").tap();
    await cat.getByText("Around the room", { exact: true }).click();
    await button(cat, "Draw something for the frame").tap();
    const cell = cat.getByRole("button", { name: /^Row 1, column 1:/ });
    await cell.press("Space");
    await expect(cell).toHaveAttribute("aria-label", "Row 1, column 1: ink");
    await button(cat, "Hang it up").tap();
    await page.getByText("Around the room", { exact: true }).click();
    await expect(button(page, "on the wall")).toBeVisible();

    await button(page, "Take her photo").click();
    await expect(page.getByRole("button", { name: /^Enlarge print of / })).toBeVisible();
    const fresh = button(page, "See photo");
    await fresh.click();
    await expect(album(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(fresh).toBeFocused();
    await page.getByText("Keepsakes", { exact: true }).click();
    const open = button(page, "Open album");
    await open.press("Enter");
    await expect(album(page)).toBeVisible();
    await expect(button(page, "Close album")).toBeFocused();
    const current = album(page)
      .getByRole("button", { name: /· On the wall$/ })
      .locator("img");
    const pixels = await photoPixels(current);
    expect(pixels.width).toBe(75);
    expect(pixels.height).toBe(45);
    expect(pixels.colors).toBeGreaterThan(5);
    const saved = await current.getAttribute("src");
    await expect(album(page).getByRole("button", { name: /Their drawing/ })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(open).toBeFocused();

    await cat.reload();
    await cat.getByText("Keepsakes", { exact: true }).click();

    await button(cat, "Open album").tap();
    await expect(
      album(cat)
        .getByRole("button", { name: /· On the wall$/ })
        .locator("img"),
    ).toHaveAttribute("src", saved!);
    await expect.poll(() => album(cat).evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await album(cat)
      .getByRole("button", { name: /Your drawing/ })
      .tap();
    await button(cat, "Hang in frame").tap();
    await expect(album(cat).getByRole("button", { name: /Your drawing.*On the wall/ })).toBeVisible();
    await expect(button(page, "on the wall")).toBeVisible();
    await page.reload();
    await page.getByText("Keepsakes", { exact: true }).click();

    await open.click();
    await expect(album(page).getByRole("button", { name: /Their drawing.*On the wall/ })).toBeVisible();
    await expect(
      album(page).getByRole("group", { name: "Pictures in your album" }).getByRole("button"),
    ).toHaveCount(2);
  } finally {
    await phone.close();
  }
});
