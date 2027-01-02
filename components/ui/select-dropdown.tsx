"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ArrowDown01Icon, CheckmarkCircle02Icon } from "hugeicons-react";

export interface SelectDropdownOption {
  value: string;
  label: string;
  count?: number;
}

interface SelectDropdownProps {
  options: SelectDropdownOption[];
  value: string;
  onChange: (value: string) => void;
  label?: string;
  ariaLabel?: string;
  placeholder?: string;
  align?: "left" | "right";
  menuWidth?: "trigger" | "auto";
  fullWidth?: boolean;
  className?: string;
  disabled?: boolean;
}

export function SelectDropdown({
  options,
  value,
  onChange,
  label,
  ariaLabel,
  placeholder = "Select an option",
  align = "left",
  menuWidth = "auto",
  fullWidth = false,
  className = "",
  disabled = false,
}: SelectDropdownProps) {
  const id = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );
  const selected = options[selectedIndex];

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open]);

  const close = (returnFocus = false) => {
    setOpen(false);
    setActiveIndex(-1);
    if (returnFocus) triggerRef.current?.focus();
  };

  const choose = (optionValue: string) => {
    onChange(optionValue);
    close(true);
  };

  const openMenu = (startIndex = selectedIndex) => {
    if (disabled || options.length === 0) return;
    setActiveIndex(startIndex);
    setOpen(true);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;

    if (event.key === "Escape" && open) {
      event.preventDefault();
      close(true);
      return;
    }

    if (event.key === "Tab" && open) {
      close();
      return;
    }

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        openMenu();
        return;
      }
      const delta = event.key === "ArrowDown" ? 1 : -1;
      setActiveIndex((current) =>
        (current + delta + options.length) % options.length,
      );
      return;
    }

    if (event.key === "Home" && open) {
      event.preventDefault();
      setActiveIndex(0);
      return;
    }

    if (event.key === "End" && open) {
      event.preventDefault();
      setActiveIndex(options.length - 1);
      return;
    }

    if ((event.key === "Enter" || event.key === " ") && open) {
      event.preventDefault();
      const option = options[activeIndex];
      if (option) choose(option.value);
    }
  };

  const optionId = (index: number) => `${id}-option-${index}`;

  return (
    <div
      ref={containerRef}
      onKeyDown={handleKeyDown}
      className={`relative text-left ${
        fullWidth ? "block w-full" : "inline-block"
      } ${className}`}
    >
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={() => (open ? close() : openMenu())}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-listbox`}
        aria-activedescendant={open ? optionId(activeIndex) : undefined}
        aria-label={ariaLabel ?? label ?? placeholder}
        className={`h-10 px-3.5 bg-muted border-[1.5px] border-border text-xs font-sans inline-flex items-center justify-between gap-4 cursor-pointer transition-colors hover:border-brand focus-visible:border-brand focus-visible:outline-none disabled:opacity-50 ${
          fullWidth ? "w-full" : "w-full sm:w-auto"
        }`}
      >
        <span className="inline-flex items-center gap-2 min-w-0">
          {label && (
            <span className="text-muted-foreground shrink-0">{label}:</span>
          )}
          <span className="font-semibold text-foreground truncate">
            {selected?.label ?? placeholder}
          </span>
        </span>
        <ArrowDown01Icon
          size={15}
          className={`text-brand shrink-0 transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <ul
          id={`${id}-listbox`}
          role="listbox"
          aria-label={label ?? placeholder}
          className={`absolute z-50 mt-1 max-h-72 overflow-y-auto border border-border bg-card py-1 shadow-[var(--shadow-hover)] ${
            align === "right" ? "right-0" : "left-0"
          } ${menuWidth === "trigger" ? "w-full" : "min-w-48 w-max max-w-72"}`}
        >
          {options.map((option, index) => {
            const isSelected = option.value === value;
            const isActive = index === activeIndex;
            return (
              <li
                key={option.value}
                id={optionId(index)}
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => choose(option.value)}
                className={`flex items-center justify-between gap-4 px-3.5 py-2.5 text-xs font-sans cursor-pointer transition-colors ${
                  isActive ? "bg-muted text-foreground" : "text-muted-foreground"
                }`}
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <CheckmarkCircle02Icon
                    size={14}
                    className={`shrink-0 ${
                      isSelected ? "text-brand" : "opacity-0"
                    }`}
                  />
                  <span
                    className={`truncate ${
                      isSelected ? "font-semibold text-foreground" : ""
                    }`}
                  >
                    {option.label}
                  </span>
                </span>
                {option.count !== undefined && (
                  <span className="text-[11px] tabular-nums text-muted-foreground shrink-0">
                    {option.count}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
