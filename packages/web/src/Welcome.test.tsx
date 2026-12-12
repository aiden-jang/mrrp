// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { sceneFor } from "./hours.js";
import { Invitation, Welcome } from "./Welcome.js";

afterEach(cleanup);

const scene = sceneFor({ tz: "UTC", homeHour: 19 }, Date.parse("2026-12-11T11:35:00Z"));

it("links to the room instructions without creating a room", () => {
  const onMake = vi.fn();
  render(
    <Welcome scene={scene} name=" " onName={vi.fn()} onMake={onMake} back={null}>
      <canvas />
    </Welcome>,
  );
  const link = screen.getByRole("link", { name: "How it works" });
  const steps = screen.getByRole("list", { name: "How Mrrp works" });
  expect(document.querySelector(link.getAttribute("href")!)).toBe(steps);
  fireEvent.click(link);
  expect(screen.getByRole("button", { name: "Make a room" }).hasAttribute("disabled")).toBe(true);
  expect(onMake).not.toHaveBeenCalled();
});

it("offers a direct route back while keeping the new room form available", () => {
  const onMake = vi.fn();
  const onName = vi.fn();
  render(
    <Welcome scene={scene} name="River" onName={onName} onMake={onMake} back="abc123">
      <canvas />
    </Welcome>,
  );
  expect(screen.getByRole("link", { name: "Back to the room" }).getAttribute("href")).toBe("/r/abc123");
  fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Sky" } });
  expect(onName).toHaveBeenCalledWith("Sky");
  fireEvent.click(screen.getByRole("button", { name: "Make a room" }));
  expect(onMake).toHaveBeenCalledOnce();
});

it("lets the invitee preview the room before explicitly joining", () => {
  const enter = vi.fn();
  render(
    <Invitation scene={scene} onEnter={enter}>
      <canvas />
    </Invitation>,
  );
  fireEvent.click(screen.getByRole("figure", { name: "Room preview" }));
  expect(enter).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Go in" }));
  expect(enter).toHaveBeenCalledOnce();
});
