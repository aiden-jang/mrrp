// @vitest-environment jsdom
import { createRef, type ComponentProps } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { CatRoom } from "./CatRoom.js";
import { CompanionRoom } from "./CompanionRoom.js";
import { Keepsakes } from "./RoomExtras.js";
import type { RoomView } from "./types.js";

afterEach(cleanup);

const room = (view: Partial<RoomView>) => ({
  view: {
    clock: { tz: "UTC", homeHour: 19 },
    them: "Bean",
    herLine: { at: Date.now(), text: "Saved you the warm spot." },
    ...view,
  } as RoomView,
  history: { trigger: createRef<HTMLButtonElement>(), panel: null, loading: false, open: vi.fn() },
  theirLive: [],
  now: Date.now(),
});

it("puts the note and its reply before other tools, keeping a new line separate from a reply", () => {
  const start = vi.fn();
  const tell = vi.fn();
  const props = room({
    youAreHer: true,
    them: "Jamie",
    note: { text: "It’s going to rain.", day: 3, total: 5, final: false },
    catMood: "good",
  });
  render(
    <CatRoom
      {...props}
      actions={{ giftWords: "", tell } as unknown as ComponentProps<typeof CatRoom>["actions"]}
      sayBox={{ open: false, start } as unknown as ComponentProps<typeof CatRoom>["sayBox"]}
    />,
  );
  const fold = screen.getByText("Open your note");
  const letter = fold.closest("details")!;
  fireEvent.click(fold);
  expect(letter.open).toBe(true);
  fireEvent(letter, new Event("toggle"));
  expect(screen.getByText("Fold your note")).toBeTruthy();
  const buttons = screen.getAllByRole("button");
  const reply = screen.getByRole("button", { name: "Say something back" });

  const mood = screen.getByRole("button", { name: "happy", pressed: true });
  expect(buttons.indexOf(reply)).toBeLessThan(buttons.indexOf(mood));
  fireEvent.click(reply);
  expect(start).toHaveBeenCalledWith(2);
  fireEvent.click(screen.getByRole("button", { name: /Your last reply/ }));
  expect(start).toHaveBeenLastCalledWith(null);
  fireEvent.click(screen.getByRole("button", { name: "tired" }));
  expect(tell).toHaveBeenCalledWith("tired");
  expect(screen.queryByRole("button", { name: "Write her notes" })).toBeNull();
});

it("keeps the companion’s notes, item controls and history focus target distinct", () => {
  const props = room({ noteDay: 2, boxOut: false, forHer: "yarn" });
  const start = vi.fn();
  const boxOut = vi.fn();
  const leaveOut = vi.fn();
  type Props = ComponentProps<typeof CompanionRoom>;
  render(
    <CompanionRoom
      {...props}
      actions={{ boxOut, leaveOut } as unknown as Props["actions"]}
      cat={{ open: false } as Props["cat"]}
      setupTrigger={createRef()}
      notes={{ start } as unknown as Props["notes"]}
      notesTrigger={createRef()}
    />,
  );
  expect(screen.getByText("Saved you the warm spot.")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Say something back" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Write her notes" }));
  expect(start).toHaveBeenCalledOnce();
  fireEvent.click(screen.getByRole("button", { name: "Box", pressed: false }));
  expect(boxOut).toHaveBeenCalledWith(true);
  fireEvent.click(screen.getByRole("button", { name: "Yarn", pressed: true }));
  expect(leaveOut).toHaveBeenCalledWith("yarn");
  render(<Keepsakes {...props} actions={{} as Props["actions"]} />);
  const history = screen.getByRole("button", { name: "Your notes & replies" });
  expect(props.history.trigger.current).toBe(history);
  fireEvent.click(history);
  expect(props.history.open).toHaveBeenCalledOnce();
  expect(screen.queryByText(/hasn’t shared/)).toBeNull();
});
