import { useLayoutEffect, useState } from "react";

/**
 * Which ends of a sideways scroller have more past them, for Optic's edge
 * fade (`data-more` on the scroller): "start", "end", "both" or nothing.
 * Returns the scroller's ref and the value.
 */
export function useScrollEdges() {
  const [scroller, setScroller] = useState<HTMLElement | null>(null);
  const [more, setMore] = useState<"start" | "end" | "both">();
  useLayoutEffect(() => {
    if (!scroller) return;
    const measure = () => {
      const start = scroller.scrollLeft > 1;
      const end =
        scroller.scrollLeft + scroller.clientWidth < scroller.scrollWidth - 1;
      setMore(
        start && end ? "both" : start ? "start" : end ? "end" : undefined,
      );
    };
    measure();
    scroller.addEventListener("scroll", measure, { passive: true });
    // The scroller's own size, and its content's (columns come and go).
    const resize = new ResizeObserver(measure);
    resize.observe(scroller);
    for (const child of scroller.children) resize.observe(child);
    return () => {
      scroller.removeEventListener("scroll", measure);
      resize.disconnect();
    };
  }, [scroller]);
  return { setScroller, more };
}
