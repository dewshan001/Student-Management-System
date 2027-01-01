"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { getPortraitForPerson } from "@/lib/avatars";
import { getInitials } from "@/lib/format";

/**
 * Hidden zero-size SVG defining the gentle liquid-glass refraction filter
 * (`#liquid-glass-refract`). Apply via `.liquid-refract-accent` strictly to
 * decorative hero backdrop sheen layers — never to text content.
 */
export function LiquidGlassFilterDefs() {
  return (
    <svg
      aria-hidden="true"
      width="0"
      height="0"
      className="pointer-events-none absolute"
    >
      <defs>
        <filter
          id="liquid-glass-refract"
          x="-10%"
          y="-10%"
          width="120%"
          height="120%"
          colorInterpolationFilters="sRGB"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.008 0.012"
            numOctaves="2"
            seed="3"
            result="noise"
          >
            <animate
              attributeName="baseFrequency"
              dur="18s"
              values="0.008 0.012;0.012 0.008;0.008 0.012"
              repeatCount="indefinite"
            />
          </feTurbulence>
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale="10"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  );
}

function formatAnimatedNumber(value: number, decimals: number): string {
  if (!Number.isFinite(value)) {
    return decimals > 0 ? (0).toFixed(decimals) : "0";
  }
  if (decimals > 0) {
    return value.toFixed(decimals);
  }
  return Math.round(value).toLocaleString("en-US");
}

const ANIMATION_DURATION_MS = 600;

export function AnimatedNumber({
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
  className = "",
}: {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}) {
  const safeTarget = Number.isFinite(value) ? value : 0;
  // SSR-safe: render the exact formatted value on first paint (no flash of 0)
  const [displayValue, setDisplayValue] = useState<number>(safeTarget);
  const currentRef = useRef<number | null>(null);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      currentRef.current = safeTarget;
      setDisplayValue(safeTarget);
      return;
    }

    const from = currentRef.current === null ? 0 : currentRef.current;
    const to = safeTarget;

    if (from === to) {
      currentRef.current = to;
      setDisplayValue(to);
      return;
    }

    let rafId = 0;
    let startTime: number | null = null;

    const tick = (timestamp: number) => {
      if (startTime === null) {
        startTime = timestamp;
      }
      const elapsed = timestamp - startTime;
      const progress = Math.min(1, elapsed / ANIMATION_DURATION_MS);
      // Ease-out cubic: 1 - (1 - t)^3
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = from + (to - from) * eased;

      currentRef.current = next;
      setDisplayValue(next);

      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        currentRef.current = to;
        setDisplayValue(to);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [safeTarget]);

  return (
    <span className={`tabular-nums ${className}`.trim()}>
      {prefix}
      {formatAnimatedNumber(displayValue, decimals)}
      {suffix}
    </span>
  );
}

const AVATAR_SIZE_MAP = {
  xs: "h-6 w-6 text-[10px]",
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-xs",
  lg: "h-12 w-12 text-sm",
  xl: "h-16 w-16 text-lg",
} as const;

const INITIALS_GRADIENTS = [
  "from-indigo-500 via-indigo-600 to-violet-600",
  "from-sky-500 via-blue-600 to-indigo-600",
  "from-emerald-500 via-teal-600 to-cyan-600",
  "from-violet-500 via-purple-600 to-indigo-600",
  "from-amber-500 via-orange-500 to-rose-500",
] as const;

function pickInitialsGradient(name: string, role?: string | null): string {
  const normalizedRole = role?.trim().toUpperCase();
  if (normalizedRole === "ADMIN") {
    return "from-indigo-600 via-violet-600 to-purple-600";
  }
  if (normalizedRole === "INSTRUCTOR") {
    return "from-sky-500 via-indigo-600 to-blue-700";
  }
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return INITIALS_GRADIENTS[hash % INITIALS_GRADIENTS.length];
}

export function PersonAvatar({
  name,
  email,
  role,
  size = "md",
  className = "",
}: {
  name: string;
  email?: string | null;
  role?: string | null;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}) {
  const portrait = getPortraitForPerson({ email, name, role });
  const sizeClass = AVATAR_SIZE_MAP[size];
  const radiusClass = /\brounded(?:-[^\s]+)?\b/.test(className)
    ? ""
    : "rounded-full";

  if (portrait) {
    return (
      <span
        className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden ring-2 ring-white/80 dark:ring-slate-700/80 shadow-sm ${radiusClass} ${sizeClass} ${className}`.trim()}
      >
        <Image
          src={portrait}
          alt={name || "User portrait"}
          fill
          sizes="64px"
          className="object-cover"
        />
      </span>
    );
  }

  const gradient = pickInitialsGradient(name, role);

  return (
    <span
      aria-label={name || "User avatar"}
      className={`relative inline-flex shrink-0 select-none items-center justify-center bg-gradient-to-br font-semibold tracking-tight text-white ring-2 ring-white/80 dark:ring-slate-700/80 shadow-sm ${gradient} ${radiusClass} ${sizeClass} ${className}`.trim()}
    >
      {getInitials(name)}
    </span>
  );
}
