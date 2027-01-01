"use client";

import React from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";

interface ThemeToggleProps {
  className?: string;
  variant?: "surface" | "glass";
}

export function ThemeToggle({
  className = "",
  variant = "surface",
}: ThemeToggleProps) {
  const { theme, toggleTheme, mounted } = useTheme();
  const isDark = mounted ? theme === "dark" : false;
  const label = isDark ? "Switch to light mode" : "Switch to dark mode";

  const variantClasses =
    variant === "glass"
      ? "border-navy-900/10 bg-ivory-50/75 text-navy-800 shadow-sm hover:border-navy-600/30 hover:bg-ivory-50/95 hover:text-navy-700 dark:border-white/15 dark:bg-white/10 dark:text-ivory-100 dark:hover:border-gold-400/45 dark:hover:bg-white/15 dark:hover:text-gold-400"
      : "border-navy-900/10 bg-ivory-50/85 text-navy-800 shadow-sm hover:border-navy-600/30 hover:bg-ivory-50 hover:text-navy-700 dark:border-white/10 dark:bg-navy-800/80 dark:text-ivory-100 dark:hover:border-gold-400/45 dark:hover:bg-navy-800 dark:hover:text-gold-400";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className={`btn-modern relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 dark:focus-visible:ring-gold-400 ${variantClasses} ${className}`}
    >
      <span className="relative flex h-4 w-4 items-center justify-center">
        <Sun
          aria-hidden="true"
          className={`h-4 w-4 text-gold-400 transition-all duration-200 motion-reduce:transition-none ${
            isDark
              ? "rotate-0 scale-100 opacity-100"
              : "pointer-events-none absolute -rotate-90 scale-50 opacity-0"
          }`}
        />
        <Moon
          aria-hidden="true"
          className={`h-4 w-4 text-navy-700 transition-all duration-200 motion-reduce:transition-none ${
            !isDark
              ? "rotate-0 scale-100 opacity-100"
              : "pointer-events-none absolute rotate-90 scale-50 opacity-0"
          }`}
        />
      </span>
    </button>
  );
}
