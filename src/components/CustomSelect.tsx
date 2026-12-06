import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useMobile } from "../util/device";
import { getAppZoom, toZoomCss } from "../util/appZoom";
import { Icon } from "./Icons";

export interface SelectOption<T extends string | number = string> {
  value: T;
  label: string;
  hint?: string;
  group?: string;
  disabled?: boolean;
}

export interface MenuRect {
  left: number;
  top: number;
  width: number;
  maxHeight: number;
  placedAbove: boolean;
}

/** Pure viewport-clamped menu placement calculation for desktop dropdown popovers. */
export function computeMenuRect(
  trigger: { left: number; top: number; bottom: number; width: number },
  viewport: { width: number; height: number },
  itemCount: number,
  rowHeight = 34,
): MenuRect {
  const pad = 8;
  const maxWidth = Math.max(160, viewport.width - pad * 2);
  const width = Math.min(maxWidth, Math.max(trigger.width, 190));
  const left = Math.max(pad, Math.min(trigger.left, viewport.width - width - pad));
  const wanted = Math.min(340, Math.max(rowHeight + 12, itemCount * rowHeight + 12));
  const spaceBelow = viewport.height - trigger.bottom - pad;
  const spaceAbove = trigger.top - pad;
  const placedAbove = spaceBelow < Math.min(wanted, 180) && spaceAbove > spaceBelow;
  const available = Math.max(120, placedAbove ? spaceAbove : spaceBelow);
  const maxHeight = Math.min(340, available);
  const height = Math.min(wanted, maxHeight);
  const top = placedAbove ? Math.max(pad, trigger.top - height - 4) : Math.min(viewport.height - height - pad, trigger.bottom + 4);
  return { left, top, width, maxHeight, placedAbove };
}

/** Pure keyboard navigation helper skipping disabled options. */
export function nextOptionIndex<T extends string | number>(
  options: readonly SelectOption<T>[],
  current: number,
  delta: 1 | -1 | "first" | "last",
): number {
  const enabled = options.map((o, i) => (!o.disabled ? i : -1)).filter((i) => i >= 0);
  if (enabled.length === 0) return -1;
  if (delta === "first") return enabled[0];
  if (delta === "last") return enabled[enabled.length - 1];
  const pos = enabled.indexOf(current);
  if (pos === -1) return delta === 1 ? enabled[0] : enabled[enabled.length - 1];
  return enabled[(pos + delta + enabled.length) % enabled.length];
}

interface Props<T extends string | number> {
  value: T;
  options: readonly SelectOption<T>[];
  onChange: (value: T) => void;
  ariaLabel?: string;
  id?: string;
  className?: string;
  disabled?: boolean;
  placeholder?: string;
  title?: string;
}

/**
 * Theme-matched custom select replacing raw OS `<select>` popups:
 * renders an anchored popover on desktop and a bottom-sheet picker on phones.
 */
export function Select<T extends string | number>({
  value,
  options,
  onChange,
  ariaLabel,
  id,
  className = "",
  disabled,
  placeholder = "Choose…",
  title,
}: Props<T>) {
  const autoId = useId();
  const listId = `${id ?? autoId}-list`;
  const triggerRef = useRef<HTMLButtonElement>(null);
  const mobile = useMobile();
  const [open, setOpen] = useState(false);
  const [focusIdx, setFocusIdx] = useState(0);
  const [rect, setRect] = useState<MenuRect | null>(null);

  const selected = useMemo(
    () => options.find((o) => String(o.value) === String(value)),
    [options, value],
  );

  const updatePos = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const z = getAppZoom();
    const computed = computeMenuRect(r, { width: window.innerWidth, height: window.innerHeight }, options.length);
    setRect({
      ...computed,
      left: toZoomCss(computed.left, z),
      top: toZoomCss(computed.top, z),
      width: toZoomCss(computed.width, z),
      maxHeight: toZoomCss(computed.maxHeight, z),
    });
  }, [options.length]);

  useLayoutEffect(() => {
    if (!open || mobile) return;
    updatePos();
    window.addEventListener("resize", updatePos);
    window.addEventListener("scroll", updatePos, true);
    return () => {
      window.removeEventListener("resize", updatePos);
      window.removeEventListener("scroll", updatePos, true);
    };
  }, [open, mobile, updatePos]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setFocusIdx((i) => nextOptionIndex(options, i, 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setFocusIdx((i) => nextOptionIndex(options, i, -1));
      } else if (e.key === "Home") {
        e.preventDefault();
        setFocusIdx((i) => nextOptionIndex(options, i, "first"));
      } else if (e.key === "End") {
        e.preventDefault();
        setFocusIdx((i) => nextOptionIndex(options, i, "last"));
      } else if (e.key === "Enter" || e.key === " ") {
        const picked = options[focusIdx];
        if (picked && !picked.disabled) {
          e.preventDefault();
          onChange(picked.value);
          setOpen(false);
          triggerRef.current?.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, options, focusIdx, onChange]);

  const toggle = () => {
    if (disabled) return;
    if (!open) {
      const curIdx = options.findIndex((o) => String(o.value) === String(value) && !o.disabled);
      setFocusIdx(curIdx >= 0 ? curIdx : nextOptionIndex(options, -1, 1));
      updatePos();
    }
    setOpen((o) => !o);
  };

  const pick = (opt: SelectOption<T>) => {
    if (opt.disabled) return;
    onChange(opt.value);
    setOpen(false);
    triggerRef.current?.focus();
  };

  // Detect active mobile look on `.m-app` if present so portal sheet matches Google / Samsung / Apple theme tokens.
  const phoneLook =
    typeof document !== "undefined" ? document.querySelector(".m-app")?.getAttribute("data-phone") ?? undefined : undefined;

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-controls={listId}
        aria-expanded={open}
        aria-haspopup="listbox"
        disabled={disabled}
        title={title}
        className={`cs-trigger ${className}`.trim()}
        data-open={open || undefined}
        onClick={toggle}
        onKeyDown={(e) => {
          if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
            e.preventDefault();
            toggle();
          }
        }}
      >
        <span className="cs-trigger-label">{selected?.label ?? placeholder}</span>
        <span className="cs-trigger-arrow" aria-hidden="true">
          <Icon name="chevron" size={13} />
        </span>
      </button>
      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="cs-backdrop"
            data-mobile={mobile || undefined}
            data-phone={phoneLook}
            onPointerDown={(e) => {
              if (e.target === e.currentTarget) {
                e.preventDefault();
                setOpen(false);
              }
            }}
          >
            <div
              id={listId}
              role="listbox"
              aria-label={ariaLabel}
              className={mobile ? "cs-menu cs-sheet" : "cs-menu"}
              style={
                !mobile && rect
                  ? { left: rect.left, top: rect.top, width: rect.width, maxHeight: rect.maxHeight }
                  : undefined
              }
            >
              {mobile && (
                <div className="cs-sheet-head">
                  <span className="cs-sheet-grip" aria-hidden="true" />
                  {ariaLabel && <strong>{ariaLabel}</strong>}
                </div>
              )}
              <div className="cs-options">
                {options.map((opt, idx) => {
                  const active = String(opt.value) === String(value);
                  return (
                    <button
                      key={`${String(opt.value)}-${idx}`}
                      type="button"
                      role="option"
                      aria-selected={active}
                      disabled={opt.disabled}
                      className="cs-option"
                      data-active={active || undefined}
                      data-focused={idx === focusIdx || undefined}
                      onMouseEnter={() => setFocusIdx(idx)}
                      onClick={() => pick(opt)}
                    >
                      <span className="cs-option-text">
                        <span className="cs-option-label">{opt.label}</span>
                        {(opt.hint || opt.group) && (
                          <span className="cs-option-hint">{[opt.group, opt.hint].filter(Boolean).join(" · ")}</span>
                        )}
                      </span>
                      {active && (
                        <span className="cs-option-check" aria-hidden="true">
                          <Icon name="check" size={14} />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
