import { useSyncExternalStore } from "react";

const ZAPYTANIE = "(max-width: 767px)";

/** true na telefonie (poniżej breakpointu md, 768 px). Po stronie serwera false. */
export function useCzyTelefon(): boolean {
  return useSyncExternalStore(
    (zmiana) => {
      const mq = window.matchMedia(ZAPYTANIE);
      mq.addEventListener("change", zmiana);
      return () => mq.removeEventListener("change", zmiana);
    },
    () => window.matchMedia(ZAPYTANIE).matches,
    () => false
  );
}
