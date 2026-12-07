import { useEffect, useLayoutEffect, useRef } from "react";

type Rect = { left: number; top: number };

const MAX_REFLOW_ITEMS = 60;

function motionAllowed(): boolean {
  if (typeof document === "undefined") return false;
  if (document.documentElement.dataset.motion === "off") return false;
  if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
    return false;
  }
  return true;
}

/**
 * Synchronous pre-paint GPU FLIP animation for dynamic horizontal/vertical lists (such as the
 * draggable tab bar, split-pane tabs, breadcrumbs, and collapsible tab groups) so elements never
 * teleport when neighbors reorder, insert, collapse, or detach.
 */
export function useLayoutFlip(ref: React.RefObject<HTMLElement | null>, depsKey: string | number, duration = 110) {
  const rectsRef = useRef<Map<string, Rect>>(new Map());
  const animsRef = useRef<Map<HTMLElement, Animation>>(new Map());

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const children = Array.from(el.children) as HTMLElement[];
    if (children.length === 0 || children.length > MAX_REFLOW_ITEMS) {
      rectsRef.current.clear();
      return;
    }

    const prev = rectsRef.current;
    const next = new Map<string, Rect>();
    const moved: Array<{ node: HTMLElement; dx: number; dy: number }> = [];
    const animate = prev.size > 0 && motionAllowed() && typeof Element.prototype.animate === "function";

    for (let i = 0; i < children.length; i++) {
      const c = children[i];
      if (c.dataset.dragging || c.style.display === "none") continue;
      const key = c.dataset.reflowKey || c.dataset.tabId || String(i);
      // offsetLeft/offsetTop ignore active CSS transforms, keeping chained drags jitter-free.
      const cur: Rect = { left: c.offsetLeft, top: c.offsetTop };
      next.set(key, cur);
      if (animate) {
        const old = prev.get(key);
        if (old) {
          const dx = old.left - cur.left;
          const dy = old.top - cur.top;
          if (Math.abs(dx) >= 1.5 || Math.abs(dy) >= 1.5) {
            moved.push({ node: c, dx, dy });
          }
        }
      }
    }
    rectsRef.current = next;

    for (const { node, dx, dy } of moved) {
      animsRef.current.get(node)?.cancel();
      const anim = node.animate(
        [{ transform: `translate3d(${dx}px, ${dy}px, 0)` }, { transform: "none" }],
        { duration, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "none" },
      );
      animsRef.current.set(node, anim);
      anim.onfinish = () => {
        if (animsRef.current.get(node) === anim) animsRef.current.delete(node);
      };
    }
  }, [ref, depsKey, duration]);

  useEffect(() => {
    const anims = animsRef.current;
    return () => {
      for (const a of anims.values()) a.cancel();
      anims.clear();
    };
  }, []);
}

/**
 * Lightweight GPU FLIP reflow observer for responsive flex/grid containers (card grids, toolbars, chips).
 * When a container resizes or items wrap onto a new line, moved elements smoothly glide to their new
 * coordinates via `transform: translate3d(dx, dy, 0) -> none` using Web Animations API.
 */
export function useReflowFlip(ref: React.RefObject<HTMLElement | null>, watchKey?: string | number) {
  const rectsRef = useRef<Map<string, Rect>>(new Map());
  const animsRef = useRef<Map<HTMLElement, Animation>>(new Map());

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;

    const motionEnabled = () => {
      const root = document.documentElement;
      if (root.dataset.motion === "off") return false;
      if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
        return false;
      }
      return true;
    };

    const measure = () => {
      const children = Array.from(el.children) as HTMLElement[];
      if (children.length > MAX_REFLOW_ITEMS) return;
      const next = new Map<string, Rect>();
      for (let i = 0; i < children.length; i++) {
        const c = children[i];
        const key = c.dataset.reflowKey || String(i);
        next.set(key, { left: c.offsetLeft, top: c.offsetTop });
      }
      rectsRef.current = next;
    };

    const runFlip = () => {
      const children = Array.from(el.children) as HTMLElement[];
      if (children.length === 0 || children.length > MAX_REFLOW_ITEMS) {
        rectsRef.current.clear();
        return;
      }
      if (!motionEnabled()) {
        measure();
        return;
      }
      const prev = rectsRef.current;
      const next = new Map<string, Rect>();
      const moved: Array<{ node: HTMLElement; dx: number; dy: number }> = [];

      for (let i = 0; i < children.length; i++) {
        const c = children[i];
        const key = c.dataset.reflowKey || String(i);
        const cur: Rect = { left: c.offsetLeft, top: c.offsetTop };
        next.set(key, cur);
        const old = prev.get(key);
        if (old) {
          const dx = old.left - cur.left;
          const dy = old.top - cur.top;
          if (Math.abs(dx) >= 2 || Math.abs(dy) >= 2) {
            moved.push({ node: c, dx, dy });
          }
        }
      }
      rectsRef.current = next;
      if (moved.length === 0 || typeof Element.prototype.animate !== "function") return;

      for (const { node, dx, dy } of moved) {
        animsRef.current.get(node)?.cancel();
        const anim = node.animate(
          [{ transform: `translate3d(${dx}px, ${dy}px, 0)` }, { transform: "none" }],
          { duration: 115, easing: "cubic-bezier(0.4, 0, 0.2, 1)", fill: "none" },
        );
        animsRef.current.set(node, anim);
        anim.onfinish = () => {
          if (animsRef.current.get(node) === anim) animsRef.current.delete(node);
        };
      }
    };

    let raf = 0;
    let lastW = el.clientWidth;
    measure();

    const ro = new ResizeObserver(() => {
      const w = el.clientWidth;
      if (Math.abs(w - lastW) < 1) return;
      lastW = w;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(runFlip);
    });
    ro.observe(el);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      for (const a of animsRef.current.values()) a.cancel();
      animsRef.current.clear();
    };
  }, [ref, watchKey]);
}
