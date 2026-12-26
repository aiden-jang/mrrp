// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { whoAmI, signOut, manageSeat } from "./seatAccount.js";
import { doRelease } from "./api.js";
import { RoomSettings, RoomSettingsLink } from "./RoomSettings.js";
import type { RoomView } from "./types.js";
import { useOurDay } from "./useOurDay.js";
import { useRoomEnding } from "./useRoomEnding.js";
import { useSeatAccount } from "./useSeatAccount.js";

vi.mock("./api.js", () => ({
  doRecover: vi.fn(),
  myToken: () => "test",
  doRelease: vi.fn(),
}));

const identity = {
  signedIn: true,
  mode: "isolated",
  name: "Sam",
  hint: "s•••@example.test",
  confirmation: "a".repeat(64),
} as const;
vi.mock("./seatAccount.js", () => ({
  whoAmI: vi.fn(async () => identity),
  signOut: vi.fn(),
  manageSeat: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function Settings({ cat }: { cat: boolean }) {
  const view = {
    you: cat ? "Bean" : "Sam",
    them: cat ? "Sam" : "Bean",
    cat: { name: "Bean" },
    youAreHer: cat,
    seat: "this-seat",
    recoveryCode: "xxxx-xxxx-xxxx",
  } as RoomView;
  const reload = vi.fn();
  const account = useSeatAccount("room", reload);
  const exit = useRoomEnding("room", vi.fn(), vi.fn());
  const ourDay = useOurDay("room", view, reload, vi.fn());
  return (
    <>
      <RoomSettingsLink />
      <RoomSettings
        id="room"
        view={view}
        account={account}
        exit={exit}
        ourDay={ourDay}
        shareResult={null}
        onShare={vi.fn()}
        reload={reload}
        onError={vi.fn()}
      />
    </>
  );
}

async function openSettings(cat = false) {
  render(<Settings cat={cat} />);
  const panel = document.querySelector<HTMLDetailsElement>("#room-account")!;
  panel.scrollIntoView = vi.fn();
  fireEvent.click(screen.getByRole("link", { name: "Room & account" }));
  await screen.findByText("Signed in as Sam");
  return panel;
}

it("opens and focuses the settings, hiding the recovery code again on close", async () => {
  const panel = await openSettings();
  const summary = panel.querySelector("summary")!;
  expect(panel.open).toBe(true);
  expect(document.activeElement).toBe(summary);
  const code = screen.getByText("Use a recovery code");
  const disclosure = code.closest("details")!;
  expect(disclosure.open).toBe(false);
  fireEvent.click(code);
  expect(disclosure.open).toBe(true);
  fireEvent.click(summary);
  await waitFor(() => expect(disclosure.open).toBe(false));
});

it("returns focus on cancellation and requires the companion’s own name for deletion", async () => {
  await openSettings();
  const trigger = screen.getByRole("button", { name: "Bean can't get in" });
  fireEvent.click(trigger);
  fireEvent.click(screen.getByRole("button", { name: "Never mind" }));
  expect(document.activeElement).toBe(trigger);
  expect(doRelease).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("delete this room"));
  const input = screen.getByLabelText("Type Sam to confirm deleting this room");
  const confirm = screen.getByRole("button", { name: "Delete this room for both of us" });
  fireEvent.change(input, { target: { value: "Bean" } });
  expect(confirm.hasAttribute("disabled")).toBe(true);
  fireEvent.change(input, { target: { value: "Sam" } });
  expect(confirm.hasAttribute("disabled")).toBe(false);
});

it("keeps a private date draft through disclosure changes and separates leaving from deletion", async () => {
  await openSettings(true);
  const date = screen.getByText("a day worth remembering");
  fireEvent.click(date);
  fireEvent.change(screen.getByLabelText("What the day is"), { target: { value: "Our day" } });
  fireEvent.click(date);
  expect(date.closest("summary")?.textContent).toContain("Unsaved");
  expect(date.closest("summary")?.textContent).not.toContain("Our day");
  fireEvent.click(date);
  expect(screen.getByDisplayValue("Our day")).toBeTruthy();
  expect(screen.queryByText("delete this room")).toBeNull();
  fireEvent.click(screen.getByText("leave this room"));
  fireEvent.click(screen.getByRole("button", { name: "Leave this room" }));
  expect(screen.getByRole("button", { name: "Yes, take my side out of it" })).toBeTruthy();
});

it("never links on sign-in return and requires a fresh choice on an account change", async () => {
  sessionStorage.setItem("mrrp:finish-link", "room");
  await openSettings();
  expect(manageSeat).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Link this seat" }));
  expect(manageSeat).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: "Confirm link" })).toBeTruthy();
  vi.mocked(whoAmI).mockResolvedValueOnce({ ...identity, name: "Pat", confirmation: "b".repeat(64) });
  fireEvent.focus(window);
  await screen.findByText("Signed in as Pat");
  expect(screen.queryByRole("button", { name: "Confirm link" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Link this seat" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirm link" }));
  await waitFor(() => expect(manageSeat).toHaveBeenCalledWith("room", "link", "b".repeat(64), "this-seat"));
  sessionStorage.clear();
});

it("keeps sign-out scopes separate and rechecks identity after local logout", async () => {
  await openSettings();
  expect(screen.getByRole("link", { name: "Sign out of Accounts and apps" }).getAttribute("href")).toMatch(
    /\/logout$/,
  );
  vi.mocked(whoAmI).mockResolvedValueOnce({ signedIn: false, mode: "isolated" });
  fireEvent.click(screen.getByRole("button", { name: "Sign out of mrrp" }));
  await screen.findByRole("button", { name: "Sign in to mrrp" });
  expect(signOut).toHaveBeenCalledOnce();
  expect(manageSeat).not.toHaveBeenCalled();
});
