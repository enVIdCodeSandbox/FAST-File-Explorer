"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

const NAV_ORDER = [
  "/",
  "/downloads",
  "/docs/user",
  "/docs/developer",
  "/docs/styling",
  "/docs",
];

function getNavIndex(pathname: string): number {
  const exact = NAV_ORDER.indexOf(pathname);
  if (exact !== -1) return exact;
  for (let i = 0; i < NAV_ORDER.length; i++) {
    const route = NAV_ORDER[i];
    if (route !== "/" && pathname.startsWith(route)) return i;
  }
  return -1;
}

export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const contentRef = useRef<HTMLDivElement>(null);
  const prevPathRef = useRef<string>(pathname);
  const pendingHtmlRef = useRef<string | null>(null);
  const pendingSourcePathRef = useRef<string | null>(null);
  const exitTimerRef = useRef<number | null>(null);

  const [enterClass, setEnterClass] = useState<string>("fast-page-enter");
  const [exitLayer, setExitLayer] = useState<{
    key: string;
    html: string;
    className: string;
  } | null>(null);

  useEffect(() => {
    const handleClickCapture = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) {
        return;
      }

      try {
        const url = new URL(anchor.href, window.location.origin);
        if (url.origin !== window.location.origin) return;
        if (url.pathname === pathname) return;
      } catch {
        return;
      }

      if (contentRef.current) {
        pendingHtmlRef.current = contentRef.current.innerHTML.replace(/\sid="[^"]*"/g, "");
        pendingSourcePathRef.current = pathname;
      }
    };

    document.addEventListener("click", handleClickCapture, true);
    return () => {
      document.removeEventListener("click", handleClickCapture, true);
    };
  }, [pathname]);

  useLayoutEffect(() => {
    const prevPath = prevPathRef.current;
    if (prevPath === pathname) return;

    const prevIdx = getNavIndex(prevPath);
    const nextIdx = getNavIndex(pathname);

    let direction: "forward" | "backward" | "neutral" = "neutral";
    if (prevIdx !== -1 && nextIdx !== -1 && prevIdx !== nextIdx) {
      direction = nextIdx > prevIdx ? "forward" : "backward";
    }

    setEnterClass(
      direction === "forward"
        ? "fast-page-enter-right"
        : direction === "backward"
          ? "fast-page-enter-left"
          : "fast-page-enter"
    );

    if (pendingHtmlRef.current && pendingSourcePathRef.current === prevPath) {
      const exitClass =
        direction === "forward"
          ? "fast-page-exit-left"
          : direction === "backward"
            ? "fast-page-exit-right"
            : "fast-page-exit-left";

      setExitLayer({
        key: `${prevPath}->${pathname}-${Date.now()}`,
        html: pendingHtmlRef.current,
        className: exitClass,
      });

      if (exitTimerRef.current) {
        window.clearTimeout(exitTimerRef.current);
      }
      exitTimerRef.current = window.setTimeout(() => {
        setExitLayer(null);
      }, 210);
    }

    pendingHtmlRef.current = null;
    pendingSourcePathRef.current = null;
    prevPathRef.current = pathname;
  }, [pathname]);

  useEffect(() => {
    return () => {
      if (exitTimerRef.current) {
        window.clearTimeout(exitTimerRef.current);
      }
    };
  }, []);

  return (
    <div className="relative flex-1 overflow-x-hidden">
      {exitLayer && (
        <div
          key={exitLayer.key}
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 z-10 select-none overflow-hidden ${exitLayer.className}`}
          dangerouslySetInnerHTML={{ __html: exitLayer.html }}
        />
      )}
      <div ref={contentRef} key={pathname} className={`relative z-20 ${enterClass}`}>
        {children}
      </div>
    </div>
  );
}
