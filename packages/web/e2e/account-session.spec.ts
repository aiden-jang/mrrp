import { expect, test } from "@playwright/test";

for (const mode of ["legacy", "isolated"]) {
  test(mode + " sign-in keeps the room link and its private parameters local", async ({ page }) => {
    const room = "/r/authcheck?invite=local-only#private";
    await page.route("**/api/me", (route) => route.fulfill({ json: { mode, signedIn: false, name: null } }));
    let sent = "";
    await page.route("**/auth/start", (route) => {
      sent = route.request().postDataJSON().returnTo;
      return route.fulfill({ json: { request: "r".repeat(43) } });
    });
    const accounts = "https://accounts.aidenjang.com";
    await page.route(accounts + "/**", (route) => {
      expect(route.request().headers().referer).toBeUndefined();
      return route.fulfill({ contentType: "text/html", body: "<h1>Accounts</h1>" });
    });
    await page.goto(room);
    const origin = new URL(page.url()).origin;
    await page.getByText("Return to a linked seat").click();
    await page.getByRole("button", { name: "Sign in to mrrp" }).click();
    await expect(page.getByRole("heading", { name: "Accounts" })).toBeVisible();
    if (mode === "isolated") {
      expect(sent).toBe(room);
      expect(page.url()).toBe(accounts + "/authorize?request=" + "r".repeat(43));
    } else {
      expect(sent).toBe("");
      const target = new URL(page.url()).searchParams.get("return_to");
      expect(target).toBe(origin + "/?signin=mrrp");
      await page.goto(target!);
      await expect(page).toHaveURL(origin + room);
      await expect(page.getByRole("button", { name: "Go in" })).toBeVisible();
    }
  });
}

test("switching accounts invalidates the visible seat confirmation and leaves anonymous play intact", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  let owner = "Sam";
  const proofs: string[] = [];
  await page.route("**/api/me", (route) =>
    route.fulfill({
      json: {
        mode: "isolated",
        signedIn: true,
        name: owner,
        hint: "a•••@example.test",
        confirmation: (owner === "Sam" ? "a" : "b").repeat(64),
      },
    }),
  );
  await page.route("**/api/room/*/link", (route) => {
    proofs.push(route.request().postDataJSON().confirmation);
    owner = "Another account with a very long name that must wrap";
    return route.fulfill({ status: 412, json: { error: "ACCOUNT_CHANGED" } });
  });
  await page.goto("/");
  await page.getByPlaceholder("your name").fill("Room owner");
  await page.getByRole("button", { name: "Make a room" }).click();
  await page.getByRole("link", { name: "Room & account", exact: true }).click();
  const link = page.getByRole("button", { name: "Link this seat" });
  await link.click();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(link).toBeFocused();
  expect(proofs).toEqual([]);
  await link.press("Enter");
  await page.getByRole("button", { name: "Confirm link" }).press("Enter");
  await expect(page.getByText(/Sign-in changed/)).toBeVisible();
  await expect(page.getByText(/Signed in as Another account/)).toBeVisible();
  expect(proofs).toEqual(["a".repeat(64)]);
  await expect(link).toBeEnabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(page.getByRole("button", { name: /Write her notes/ })).toBeVisible();
});
