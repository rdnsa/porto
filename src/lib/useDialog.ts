import { type RefObject, useEffect, useRef } from "react";

// Open dialogs, newest last: Escape closes only the top one (e.g. the image viewer over a case study).
const stack: object[] = [];

/** Escape to close, focus moved into the dialog on open and handed back on close. */
export function useDialog(ref: RefObject<HTMLElement | null>, open: boolean, onClose: () => void) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const token = {};
    stack.push(token);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && stack.at(-1) === token) onCloseRef.current();
    };
    document.addEventListener("keydown", onKey);
    const timer = window.setTimeout(() => {
      ref.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus({ preventScroll: true });
    }, 60);
    return () => {
      window.clearTimeout(timer);
      stack.splice(stack.indexOf(token), 1);
      document.removeEventListener("keydown", onKey);
      previous?.focus?.({ preventScroll: true });
    };
  }, [open, ref]);
}
