import { useEffect } from "react";
import { lenis } from "./smooth";

let locks = 0;

export function useBodyScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    locks += 1;
    document.body.style.overflow = "hidden";
    lenis?.stop();
    return () => {
      locks -= 1;
      if (locks === 0) {
        document.body.style.overflow = "";
        lenis?.start();
      }
    };
  }, [active]);
}
