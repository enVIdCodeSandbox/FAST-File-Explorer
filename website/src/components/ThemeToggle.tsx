"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export function ThemeToggle({ className = "" }: { className?: string }) {
  const [dark, setDark] = useState(true);

  useEffect(() => {
    const root = document.documentElement;
    const current = root.getAttribute("data-theme");
    if (current === "light") {
      setDark(false);
    } else if (current === "dark") {
      setDark(true);
    } else {
      setDark(!window.matchMedia("(prefers-color-scheme: light)").matches);
    }
  }, []);

  const toggle = () => {
    const next = !dark;
    setDark(next);
    const val = next ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", val);
    try {
      localStorage.setItem("fast-web-theme", val);
    } catch {
      // ignore storage failure
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      title={dark ? "Switch to light theme" : "Switch to dark theme"}
      className={`group inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-bg-raised text-muted transition-all duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:text-ink-strong active:translate-y-0 active:scale-95 ${className}`}
    >
      {dark ? (
        <Sun className="h-4 w-4 transition-transform duration-300 group-hover:rotate-12" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4 transition-transform duration-300 group-hover:-rotate-12" aria-hidden="true" />
      )}
    </button>
  );
}
