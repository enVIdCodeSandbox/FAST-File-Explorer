// The selection box: drag over empty space in a list to select what the box touches, like the
// blue box in Windows Explorer. Drawn from where the press began to the pointer, anchored to the
// list's content so it keeps growing while the list scrolls under it (the list scrolls by itself
// when the pointer is near or past its top or bottom edge). Ctrl toggles what the box touches and
// Shift adds it, both relative to what was chosen before the press; Escape puts that back.

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type React from "react";
import { adv } from "../settings/advanced";
import { useStore } from "../store";
import { touchedIndexes, type BandGeometry } from "../util/band";
import { getAppZoom } from "../util/appZoom";

interface Options {
  scroller: React.RefObject<HTMLDivElement | null>;
  geometry: BandGeometry;
  /** A key for each item in list order (names, or paths). */
  keys: string[];
  selected: Set<string>;
  /** Checkbox mode: what is ticked stays ticked, so the box adds to it instead of replacing it. */
  sticky?: boolean;
  commit: (next: Set<string>) => void;
  /** Called when an empty-area click clears selection everywhere across folders. */
  onClearAll?: () => void;
  /** The last item the box touched, so the keyboard carries on from there. */
  onLast: (index: number) => void;
}

export function useSelectionBand(o: Options) {
  const [bandVisible, setBandVisible] = useState(false);
  const [bandClosing, setBandClosing] = useState(false);
  const bandRef = useRef<HTMLDivElement | null>(null);
  const rectRef = useRef<{ l: number; t: number; w: number; h: number } | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const stopActiveRef = useRef<(() => void) | null>(null);
  // The drag outlives renders, so it reads the latest layout and items from here.
  const live = useRef(o);
  live.current = o;

  useEffect(() => () => {
    clearTimeout(closeTimer.current);
    stopActiveRef.current?.();
  }, []);

  useLayoutEffect(() => {
    if (!bandVisible) return;
    const b = bandRef.current;
    const r = rectRef.current;
    if (!b || !r) return;
    b.style.translate = `${r.l}px ${r.t}px`;
    b.style.width = `${r.w}px`;
    b.style.height = `${r.h}px`;
  }, [bandVisible]);

  const applyRect = (l: number, t: number, w: number, h: number) => {
    rectRef.current = { l, t, w, h };
    const b = bandRef.current;
    if (!b) return;
    b.style.translate = `${l}px ${t}px`;
    b.style.width = `${w}px`;
    b.style.height = `${h}px`;
  };

  const startBand = (ev: React.MouseEvent) => {
    const el = o.scroller.current;
    if (!el || ev.button !== 0) return;
    const settings = useStore.getState().settings;
    const on = !settings || adv<boolean>(settings, "files.selectionBox");
    const autoScroll = !settings || adv<boolean>(settings, "band.autoScroll");
    const zone = settings ? adv<number>(settings, "band.edgeZone") : 28;
    const fastest = settings ? adv<number>(settings, "band.scrollSpeed") : 48;
    if (!on) {
      // No box: a press on empty space clears the selection (with Ctrl or Shift it keeps it).
      if (!ev.ctrlKey && !ev.shiftKey && !ev.metaKey && !o.sticky) {
        o.onClearAll?.();
        o.commit(new Set());
      }
      return;
    }
    const rect = el.getBoundingClientRect();
    const z = getAppZoom();
    // Not on the scrollbars.
    if (ev.clientX >= rect.left + el.clientWidth * z || ev.clientY >= rect.top + el.clientHeight * z) return;
    ev.preventDefault();
    el.focus();
    const ctrl = ev.ctrlKey || ev.metaKey;
    const add = ev.shiftKey || !!o.sticky;
    const before = new Set(o.selected);
    if (!ctrl && !add) {
      o.onClearAll?.();
      o.commit(new Set());
    }
    const minStartY = o.geometry.details ? el.scrollTop + o.geometry.headerHeight : 0;
    const startX = (ev.clientX - rect.left) / z + el.scrollLeft;
    const startY = Math.max(minStartY, (ev.clientY - rect.top) / z + el.scrollTop);
    let pointer = { x: ev.clientX, y: ev.clientY };
    let moved = false;
    let visible = false;
    let dirty = false;
    let lastL = -1;
    let lastT = -1;
    let lastR = -1;
    let lastB = -1;
    let raf = 0;
    let shown = new Set<string>(ctrl || add ? before : []);
    const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(v, hi));

    const update = () => {
      const r0 = el.getBoundingClientRect();
      const g = live.current.geometry;
      const minY = g.details ? el.scrollTop + g.headerHeight : 0;
      const x = clamp((pointer.x - r0.left) / z + el.scrollLeft, 0, Math.max(el.scrollWidth, el.clientWidth));
      const y = clamp((pointer.y - r0.top) / z + el.scrollTop, minY, Math.max(el.scrollHeight, el.clientHeight));
      const l = Math.min(startX, x), r = Math.max(startX, x), t = Math.min(startY, y), b = Math.max(startY, y);
      if (!moved && Math.hypot(pointer.x - ev.clientX, pointer.y - ev.clientY) < 4) return;
      if (moved && l === lastL && t === lastT && r === lastR && b === lastB) return;
      lastL = l;
      lastT = t;
      lastR = r;
      lastB = b;
      moved = true;
      if (!visible) {
        visible = true;
        clearTimeout(closeTimer.current);
        setBandClosing(false);
        setBandVisible(true);
      }
      applyRect(l, t, r - l, b - t);
      const hits = touchedIndexes(g, l, t, r, b);
      const keys = live.current.keys;
      const touched = new Set(hits.map((i) => keys[i]));
      let next: Set<string>;
      if (ctrl) {
        next = new Set(before);
        for (const k of touched) next.has(k) ? next.delete(k) : next.add(k);
      } else if (add) next = new Set([...before, ...touched]);
      else next = touched;
      let diff = next.size !== shown.size;
      if (!diff) {
        for (const k of next) {
          if (!shown.has(k)) {
            diff = true;
            break;
          }
        }
      }
      if (diff) {
        shown = next;
        live.current.commit(next);
      }
      if (hits.length) live.current.onLast(hits[hits.length - 1]);
    };

    const tick = () => {
      // Near or past the top or bottom edge, the list scrolls, faster the further out.
      const r0 = el.getBoundingClientRect();
      const top = r0.top + live.current.geometry.headerHeight * z;
      const dy = (pointer.y < top + zone * z ? -(top + zone * z - pointer.y) : pointer.y > r0.bottom - zone * z ? pointer.y - (r0.bottom - zone * z) : 0) / z;
      const dx = (pointer.x < r0.left + zone * z ? -(r0.left + zone * z - pointer.x) : pointer.x > r0.right - zone * z ? pointer.x - (r0.right - zone * z) : 0) / z;
      let scrolled = false;
      if (autoScroll && moved && (dy || dx)) {
        const prevTop = el.scrollTop;
        const prevLeft = el.scrollLeft;
        el.scrollTop += Math.sign(dy) * Math.min(fastest, 4 + Math.abs(dy) / 2);
        el.scrollLeft += Math.sign(dx) * Math.min(fastest, 4 + Math.abs(dx) / 2);
        scrolled = el.scrollTop !== prevTop || el.scrollLeft !== prevLeft;
      }
      if (dirty || scrolled) {
        dirty = false;
        update();
      }
      raf = requestAnimationFrame(tick);
    };

    const move = (m: MouseEvent) => {
      pointer = { x: m.clientX, y: m.clientY };
      dirty = true;
    };
    const onScroll = () => {
      dirty = true;
    };
    const stop = (restore: boolean) => {
      if (stopActiveRef.current === abortOnUnmount) stopActiveRef.current = null;
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", up);
      window.removeEventListener("keydown", key, true);
      window.removeEventListener("blur", blur);
      el.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
      if (!restore && dirty) {
        dirty = false;
        update();
      }
      if (moved) {
        setBandClosing(true);
        clearTimeout(closeTimer.current);
        closeTimer.current = setTimeout(() => {
          setBandVisible(false);
          setBandClosing(false);
          rectRef.current = null;
        }, 52);
      } else {
        setBandClosing(false);
        setBandVisible(false);
        rectRef.current = null;
      }
      if (restore) live.current.commit(before);
    };
    const abortOnUnmount = () => {
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", up);
      window.removeEventListener("keydown", key, true);
      window.removeEventListener("blur", blur);
      el.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
      stopActiveRef.current = null;
    };
    const up = () => stop(false);
    const blur = () => stop(false);
    const key = (k: KeyboardEvent) => {
      if (k.key === "Escape") {
        k.preventDefault();
        k.stopPropagation();
        stop(true);
      }
    };
    stopActiveRef.current?.();
    stopActiveRef.current = abortOnUnmount;
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
    window.addEventListener("keydown", key, true);
    window.addEventListener("blur", blur);
    el.addEventListener("scroll", onScroll, { passive: true });
    raf = requestAnimationFrame(tick);
  };

  return { bandVisible, bandClosing, bandRef, startBand };
}
