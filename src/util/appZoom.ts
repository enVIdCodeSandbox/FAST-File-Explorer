/**
 * Current CSS root zoom factor (`ui.scale` / 100).
 * Under root CSS `zoom`, DOMRects (`getBoundingClientRect`), `window.innerWidth`/`innerHeight`,
 * and pointer `clientX`/`clientY` stay in unzoomed visual pixels, whereas CSS `left`/`top`/`width`/`height`
 * and `100vw`/`100vh` inside `<html>` are scaled by `zoom`.
 */
export function getAppZoom(): number {
  if (typeof document === "undefined") return 1;
  const raw =
    document.documentElement.style.getPropertyValue("--app-zoom") ||
    document.documentElement.style.zoom;
  const z = Number(raw);
  return Number.isFinite(z) && z > 0 ? z : 1;
}

/** Convert an unzoomed visual viewport coordinate/length into zoomed CSS px. */
export function toZoomCss(visualPx: number, zoom = getAppZoom()): number {
  return zoom === 1 ? visualPx : visualPx / zoom;
}
