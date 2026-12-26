import { expect, test } from "@playwright/test";

test("both revisit kept gifts, retry a failed read, change the shelf and grow flowers", async ({
  page,
  browser,
}) => {
  await page.goto("/");
  await page.getByPlaceholder("your name").fill("Review companion");
  await page.getByRole("button", { name: "Make a room", exact: true }).click();
  const context = await browser.newContext({ serviceWorkers: "block" });
  try {
    const her = await context.newPage();
    await her.goto(page.url());
    await her.getByRole("button", { name: "Go in", exact: true }).click();
    const words = her.getByLabel("A message with your gift", { exact: true });
    await words.fill("The first leaf was for your desk.");
    await her.getByRole("button", { name: "A leaf", exact: true }).click();
    await page.getByRole("button", { name: "Keep the leaf", exact: true }).click();
    await expect(page.getByRole("button", { name: "Kept", exact: true })).toBeVisible();
    await words.fill("This one is for your pocket.");
    await her.getByRole("button", { name: "A leaf", exact: true }).click();
    await page.getByRole("button", { name: "Keep the leaf", exact: true }).click();
    await expect(page.getByRole("button", { name: "Kept", exact: true })).toBeVisible();
    await page.reload();
    await page.route("**/keepsakes?*", (route) => route.abort());
    await page.getByText("Keepsakes", { exact: true }).click();
    await page.getByRole("button", { name: "Kept gifts", exact: true }).click();
    const panel = page.getByRole("region", { name: "Kept gifts", exact: true });
    await expect(panel.getByRole("alert")).toContainText("Couldn’t open the kept gifts.");
    await expect(panel.getByText("Gifts will be here after you keep them.")).toHaveCount(0);
    await page.unroute("**/keepsakes?*");
    await panel.getByRole("button", { name: "Try again", exact: true }).click();
    await expect(panel.getByText("The first leaf was for your desk.", { exact: true })).toBeVisible();
    await expect(panel.getByText("This one is for your pocket.", { exact: true })).toBeVisible();
    const older = panel
      .getByRole("listitem")
      .filter({ hasText: "The first leaf was for your desk." })
      .getByRole("button");
    await expect(older).toHaveAttribute("aria-pressed", "false");
    await older.click();
    await expect(older).toHaveAttribute("aria-pressed", "true");
    await panel.getByRole("button", { name: "Close kept gifts", exact: true }).click();
    await expect(page.getByRole("button", { name: "Kept gifts", exact: true })).toBeFocused();
    await her.getByText("Keepsakes", { exact: true }).click();
    await her.getByRole("button", { name: "Kept gifts", exact: true }).click();
    await expect(
      her
        .getByRole("region", { name: "Kept gifts", exact: true })
        .getByText("The first leaf was for your desk.", { exact: true }),
    ).toBeVisible();
    await her.getByRole("button", { name: "Close kept gifts", exact: true }).click();
    const shelf = her.getByRole("button", { name: "leaf on the shelf. Read note" });
    await shelf.click();
    await expect(
      her.getByRole("status").filter({ hasText: "The first leaf was for your desk." }),
    ).toBeVisible();
    await her.keyboard.press("Escape");
    await expect(shelf).toHaveAttribute("aria-expanded", "false");
    await page.getByText("Around the room", { exact: true }).click();
    await her.getByText("Around the room", { exact: true }).click();
    const water = page.getByRole("button", { name: "Water plant", exact: true });
    await water.click();
    await her.getByRole("button", { name: "Water the flowers", exact: true }).click();
    await expect(water).toHaveAccessibleDescription(/Now there are 2 flowers/);
    await page.reload();
    await page.getByText("Around the room", { exact: true }).click();
    await expect(water).toHaveAccessibleDescription(/Now there are 2 flowers/);
    await page.getByRole("button", { name: "leaf on the shelf. Read note" }).click();
    await expect(
      page.getByRole("status").filter({ hasText: "The first leaf was for your desk." }),
    ).toBeVisible();
  } finally {
    await context.close();
  }
});
