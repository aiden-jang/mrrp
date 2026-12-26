// @vitest-environment jsdom
import { useRef } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { fetchNotes, saveCatSetup, saveRoomNotes } from "./api.js";
import { CatSetupPanel } from "./CatSetupPanel.js";
import { EYES, LOOKS } from "./looks.js";
import { RoomNotesPanel } from "./RoomNotesPanel.js";
import { NOTES_KEPT, type RoomView } from "./types.js";
import { useCatSetup } from "./useCatSetup.js";
import { useRoomNotes } from "./useRoomNotes.js";

vi.mock("./api.js", () => ({ fetchNotes: vi.fn(), saveRoomNotes: vi.fn(), saveCatSetup: vi.fn() }));
vi.mock("./sound.js", () => ({ play: vi.fn() }));
vi.mock("../../../analytics/browser.js", () => ({ reportAnalytics: vi.fn() }));
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

const view = {
  cat: { name: "Bean", ...LOOKS[0]!.cat, eyes: EYES[0]!.hex },
  clock: { tz: "UTC", homeHour: 19 },
  noteDay: 2,
} as RoomView;

function Editors() {
  const panelRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const cat = useCatSetup("room", view, vi.fn());
  const notes = useRoomNotes("room", vi.fn());
  if (cat.open)
    return (
      <>
        <div ref={previewRef} role="img" aria-label="Live room" />
        <CatSetupPanel cat={cat} panelRef={panelRef} previewRef={previewRef} onSaved={vi.fn()} />
      </>
    );
  if (notes.open) return <RoomNotesPanel notes={notes} view={view} panelRef={panelRef} onSaved={vi.fn()} />;
  return (
    <>
      <button onClick={cat.start}>Customize</button>
      <button onClick={() => void notes.start()}>Write</button>
    </>
  );
}

const button = (name: string) => screen.getByRole("button", { name });
const change = (element: HTMLElement, value: string) => fireEvent.change(element, { target: { value } });

it("keeps separate drafts while paging, jumping, appending and retrying a failed save", async () => {
  vi.mocked(fetchNotes).mockResolvedValue(["One", "Two"]);
  vi.mocked(saveRoomNotes).mockRejectedValueOnce(new Error("Offline"));
  render(<Editors />);
  fireEvent.click(button("Write"));
  const second = await screen.findByLabelText("Note for day 2");
  expect(screen.getByText("On her side now")).toBeTruthy();
  change(second, "Two changed");
  fireEvent.click(button("Previous day"));
  change(screen.getByLabelText("Note for day 1"), "One changed");
  fireEvent.click(button("Next day"));
  expect(screen.getByDisplayValue("Two changed")).toBeTruthy();
  fireEvent.click(button("Add a note"));
  expect(document.activeElement).toBe(screen.getByLabelText("Note for day 3"));
  change(document.activeElement as HTMLElement, "Three");
  change(screen.getByRole("combobox", { name: "Jump to day" }), "1");
  expect(screen.getByDisplayValue("One changed")).toBeTruthy();
  fireEvent.click(button("Save notes"));
  expect((await screen.findByRole("alert")).textContent).toBe("Offline");
  change(screen.getByRole("combobox", { name: "Jump to day" }), "3");
  expect(screen.getByDisplayValue("Three")).toBeTruthy();
  fireEvent.click(button("Save notes"));
  await screen.findByText("Write");
  expect(saveRoomNotes).toHaveBeenLastCalledWith("room", ["One changed", "Two changed", "Three"]);
});

it("allows the last day to be edited at the limit without adding a day the server would drop", async () => {
  vi.mocked(fetchNotes).mockResolvedValue(Array.from({ length: NOTES_KEPT }, (_, day) => String(day + 1)));
  render(<Editors />);
  fireEvent.click(button("Write"));
  change(await screen.findByRole("combobox", { name: "Jump to day" }), String(NOTES_KEPT));
  expect(button("Add a note").hasAttribute("disabled")).toBe(true);
  fireEvent.click(button("Next day"));
  expect(screen.getByLabelText(`Note for day ${NOTES_KEPT}`)).toBeTruthy();
});

it("returns from the live room to the swatch chosen before tabbing to Preview", () => {
  render(<Editors />);
  fireEvent.click(button("Customize"));
  fireEvent.click(button("The room"));
  const room = screen.getByRole("img", { name: "Live room" });
  const rose = button("Rose");
  room.scrollIntoView = vi.fn();
  rose.scrollIntoView = vi.fn();
  fireEvent.click(rose.querySelector("svg")!);
  button("Ink").focus();
  fireEvent.click(button("Preview room"));
  expect(room.scrollIntoView).toHaveBeenCalledWith({ block: "start" });
  expect(document.activeElement).toBe(button("Back to edits"));
  fireEvent.click(button("Back to edits"));
  expect(document.activeElement).toBe(rose);
  expect(rose.getAttribute("aria-pressed")).toBe("true");
  expect(rose.scrollIntoView).toHaveBeenCalledWith({ block: "center" });
  expect(saveCatSetup).not.toHaveBeenCalled();
});

it("previews the selected coat and eyes and preserves choices across all three sections", async () => {
  render(<Editors />);
  fireEvent.click(button("Customize"));
  change(screen.getByLabelText("Her name"), "Clover");
  fireEvent.click(button("calico"));
  fireEvent.click(button("blue"));
  const preview = screen.getByRole("img", { name: "calico cat with blue eyes" });
  const coat = LOOKS.find((look) => look.id === "calico")!.cat;
  const eyes = EYES.find((eye) => eye.id === "blue")!.hex;
  expect(preview.querySelector(`path[fill="${coat.fur}"]`)).toBeTruthy();
  expect(preview.querySelector(`path[fill="${eyes}"]`)).toBeTruthy();
  fireEvent.click(button("The room"));
  for (const name of ["Moss", "Stripes", "Moon", "Rose"]) fireEvent.click(button(name));
  fireEvent.click(button("Her day"));
  change(screen.getByLabelText("Her timezone"), "Asia/Seoul");
  fireEvent.click(button("The cat"));
  expect(button("blue").getAttribute("aria-pressed")).toBe("true");
  expect(screen.getByDisplayValue("Clover")).toBeTruthy();
  expect(saveCatSetup).not.toHaveBeenCalled();
  fireEvent.click(button("Save"));
  await waitFor(() => expect(screen.getByText("Customize")).toBeTruthy());
  expect(saveCatSetup).toHaveBeenCalledWith("room", {
    cat: { ...coat, eyes, name: "Clover" },
    clock: { tz: "Asia/Seoul", homeHour: 19 },
    decor: { palette: "moss", rug: "stripe", art: "moon", mug: "rose" },
  });
});
