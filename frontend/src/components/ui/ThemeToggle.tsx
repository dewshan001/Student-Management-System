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
  const isDark = mounted ? theme === "dark" : true;
  const label = isDark ? "Switch to light mode" : "Switch to dark mode";

  const variantClasses =
    variant === "glass"
      ? "border-slate-200/80 bg-white/75 text-slate-700 shadow-sm hover:border-indigo-300/80 hover:bg-white hover:text-indigo-600 dark:border-white/15 dark:bg-white/10 dark:text-slate-100 dark:hover:border-indigo-400/50 dark:hover:bg-white/15 dark:hover:text-amber-300"
      : "border-white/80 bg-white/80 text-slate-700 shadow-sm hover:border-indigo-200 hover:bg-white hover:text-indigo-600 dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-indigo-400/50 dark:hover:bg-slate-800 dark:hover:text-amber-300";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className={`btn-modern relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${variantClasses} ${className}`}
    >
      <span className="relative flex h-4 w-4 items-center justify-center">
        <Sun
          aria-hidden="true"
          className={`h-4 w-4 text-amber-400 transition-all duration-200 motion-reduce:transition-none ${
            isDark
              ? "rotate-0 scale-100 opacity-100"
              : "pointer-events-none absolute -rotate-90 scale-50 opacity-0"
          }`}
        />
        <Moon
          aria-hidden="true"
          className={`h-4 w-4 text-indigo-600 transition-all duration-200 motion-reduce:transition-none ${
            !isDark
              ? "rotate-0 scale-100 opacity-100"
              : "pointer-events-none absolute rotate-90 scale-50 opacity-0"
          }`}
        />
      </span>
    </button>
  );
}
