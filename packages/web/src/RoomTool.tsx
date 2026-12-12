import { forwardRef, type ComponentPropsWithoutRef } from "react";
import { Icon } from "./RoomMarks.js";
import d from "./RoomSides.module.css";

type Props = ComponentPropsWithoutRef<"button"> & { icon: "book" | "draw" | "settings" };

export const RoomTool = forwardRef<HTMLButtonElement, Props>(function RoomTool(
  { icon, children, ...props },
  ref,
) {
  return (
    <button type="button" ref={ref} className={d.tool} {...props}>
      <Icon id={icon} size={19} />
      <span>{children}</span>
      <Icon id="chevron" size={15} />
    </button>
  );
});
