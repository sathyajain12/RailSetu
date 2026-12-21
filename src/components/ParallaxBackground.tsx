"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * How far the background drifts compared with the page: 0.1 = it moves 1px for every 10px scrolled.
 * The layer is this much taller than the section (10%), so by the time the section has scrolled
 * fully out of view the layer has used up exactly its spare height and no gap can appear.
 */
const DRIFT = 0.1;

/**
 * A background layer that drifts slowly as the page scrolls (a "parallax" effect).
 * Put it first inside a `relative overflow-hidden` section, with the background image as its child.
 *
 * The layer starts 10% above the section's top. As you scroll down it slides down (up to 10%),
 * so the photo seems to move more slowly than the page, and its top edge never comes into view.
 */
export function ParallaxBackground({ children }: { children: ReactNode }) {
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = layer.current;
    const section = el?.parentElement;
    if (!el || !section) return;

    // Respect the "reduce motion" setting in Windows, macOS, iOS and Android.
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    let frame = 0;
    let lastShift = -1;

    function update() {
      frame = 0;
      const shift = reduceMotion.matches
        ? 0
        : Math.min(window.scrollY, section!.offsetHeight) * DRIFT;
      if (shift === lastShift) return; // nothing changed (e.g. hero already scrolled out of view)
      lastShift = shift;
      // Set the style directly instead of using React state: this runs on every scroll,
      // and re-rendering React that often would be wasted work.
      el!.style.transform = `translate3d(0, ${shift}px, 0)`;
    }

    // Scroll events can fire many times per screen refresh; requestAnimationFrame batches them
    // so we move the layer at most once per frame.
    function onScroll() {
      if (!frame) frame = requestAnimationFrame(update);
    }

    update(); // in case the page loads already scrolled (e.g. after a refresh)
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    reduceMotion.addEventListener("change", update);

    // Cleanup: runs when the component leaves the page, so the listeners don't pile up.
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      reduceMotion.removeEventListener("change", update);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div
      ref={layer}
      aria-hidden
      className="absolute inset-x-0 -top-[10%] h-[110%] will-change-transform"
    >
      {children}
    </div>
  );
}
