import { useEffect, useRef } from "react";
export function useEditorFocus(setup: boolean, writing: boolean) {
  const setupTrigger = useRef<HTMLButtonElement>(null);
  const setupPanel = useRef<HTMLDivElement>(null);
  const notesTrigger = useRef<HTMLButtonElement>(null);
  const notesPanel = useRef<HTMLDivElement>(null);
  const activeEditor = useRef<"cat" | "notes" | null>(null);
  useEffect(() => {
    const opened = setup ? "cat" : writing ? "notes" : null;
    if (opened && opened !== activeEditor.current)
      (opened === "cat" ? setupPanel : notesPanel).current?.focus();
    if (!opened && activeEditor.current)
      (activeEditor.current === "cat" ? setupTrigger : notesTrigger).current?.focus();
    activeEditor.current = opened;
  }, [setup, writing]);

  return { setupTrigger, setupPanel, notesTrigger, notesPanel };
}
