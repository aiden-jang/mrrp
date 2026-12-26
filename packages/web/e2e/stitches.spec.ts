import { expect, test, type Page } from "@playwright/test";

const action = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const edit = (page: Page) => action(page, "Stitch the rug").click();
const preview = (page: Page) => page.getByRole("region", { name: "Stitch the rug" });

test("both people can stitch the rug without publishing the other person's preview", async ({
  page,
  browser,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByPlaceholder("your name").fill("Sam");
  await action(page, "Make a room").click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("room");
  const context = await browser.newContext({ serviceWorkers: "block", reducedMotion: "reduce" });
  try {
    const cat = await context.newPage();
    await cat.goto(page.url());
    await action(cat, "Go in").click();
    for (const person of [page, cat]) {
      await person.getByText("Keepsakes", { exact: true }).click();
      await edit(person);
      await expect(preview(person)).toContainText("No stitching");
    }
    await action(page, "Moon").click();
    await action(cat, "Star").click();
    await expect(preview(page)).toContainText("Preview · moon");
    await expect(preview(cat)).toContainText("Preview · star");
    await action(page, "Stitch mine").click();
    await expect(preview(cat)).toContainText("Preview · moon and star");
    await expect(action(cat, "Star")).toHaveAttribute("aria-pressed", "true");
    await action(cat, "Stitch mine").click();
    await expect(preview(cat)).toHaveCount(0);
    await edit(page);
    await expect(preview(page)).toContainText("Preview · moon and star");
    await action(page, "Preview without mine").click();
    await expect(preview(page)).toContainText("Preview · star");
    await action(page, "Remove mine").click();
    await expect(page.getByText("Your stitch is off the rug.")).toBeVisible();
    await cat.reload();
    await cat.getByText("Keepsakes", { exact: true }).click();
    await edit(cat);
    await expect(preview(cat)).toContainText("Preview · star");
    await cat.keyboard.press("Escape");
    await expect(action(cat, "Stitch the rug")).toBeFocused();
  } finally {
    await context.close();
  }
});
