"use client";

import React, { useCallback } from "react";
import Link from "next/link";
import { m } from "motion/react";
import { ArrowLeft, GraduationCap } from "lucide-react";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { ConstellationCanvas } from "@/components/home/ConstellationCanvas";

export interface AuthStageLayoutProps {
  mode: "login" | "register";
  eyebrow: string;
  title: string;
  accentTitle: string;
  subtitle: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}

const AUTH_MODES: ReadonlyArray<{
  key: "login" | "register";
  label: string;
  href: string;
}> = [
  { key: "login", label: "Sign In", href: "/login" },
  { key: "register", label: "Create Account", href: "/register" },
];

export function AuthStageLayout({
  mode,
  eyebrow,
  title,
  accentTitle,
  subtitle,
  maxWidthClass = "max-w-lg",
  children,
}: AuthStageLayoutProps) {
  const handleCardPointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const rect = event.currentTarget.getBoundingClientRect();
      event.currentTarget.style.setProperty(
        "--mx",
        `${event.clientX - rect.left}px`
      );
      event.currentTarget.style.setProperty(
        "--my",
        `${event.clientY - rect.top}px`
      );
    },
    []
  );

  return (
    <div className="home-obsidian relative flex min-h-screen flex-col overflow-x-clip text-slate-900 transition-colors duration-300 selection:bg-indigo-500/20 selection:text-indigo-900 dark:text-white dark:selection:bg-indigo-500/30 dark:selection:text-indigo-100">
      {/* Interactive Constellation Particle Background */}
      <ConstellationCanvas className="pointer-events-none fixed inset-0 h-full w-full" />

      {/* Subtle radial vignette for crisp foreground contrast in both themes */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,transparent_28%,rgba(244,247,255,0.68)_78%,#f4f7ff_100%)] dark:bg-[radial-gradient(ellipse_at_top,transparent_25%,rgba(6,9,24,0.72)_78%,#060918_100%)]"
      />

      {/* Floating Glass Capsule Navbar */}
      <header className="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-3 sm:px-6">
        <div className="capsule-nav pointer-events-auto flex w-full max-w-5xl items-center justify-between gap-2 rounded-full px-3 py-2 sm:px-4">
          {/* Left: ScholarOS Brand Mark */}
          <Link
            href="/"
            className="group flex shrink-0 items-center gap-2.5 rounded-full pr-1"
          >
            <div className="relative flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-indigo-600 via-sky-500 to-emerald-500 text-white shadow-[0_0_20px_rgba(99,102,241,0.45)] transition-transform duration-200 group-hover:scale-105">
              <GraduationCap className="h-4 w-4" />
            </div>
            <div className="flex flex-col leading-none">
              <span className="font-display text-sm font-bold tracking-tight text-slate-900 dark:text-white">
                ScholarOS
              </span>
              <span className="hidden text-[10px] font-medium text-slate-500 dark:text-slate-400 sm:block">
                University Academic Portal
              </span>
            </div>
          </Link>

          {/* Center: Segmented Sign In / Create Account Switcher */}
          <nav
            aria-label="Campus portal access"
            className="relative flex items-center rounded-full border border-slate-200/80 bg-slate-100/85 p-1 dark:border-white/12 dark:bg-white/[0.06]"
          >
            {AUTH_MODES.map((item) => {
              const isActive = mode === item.key;
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`relative rounded-full px-3 py-1 text-xs font-semibold transition-colors sm:px-4 sm:py-1.5 ${
                    isActive
                      ? "text-white"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                  }`}
                >
                  {isActive && (
                    <m.span
                      layoutId="authModePill"
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 34,
                      }}
                      className="absolute inset-0 rounded-full bg-gradient-to-r from-indigo-600 via-sky-600 to-emerald-600 shadow-sm shadow-indigo-500/30 dark:from-indigo-500 dark:via-sky-500 dark:to-emerald-500"
                    />
                  )}
                  <span className="relative z-10 whitespace-nowrap">
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </nav>

          {/* Right: Home Link & Theme Switcher */}
          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/"
              aria-label="Back to Home"
              className="btn-modern inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white/80 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-300/80 hover:bg-white hover:text-slate-900 dark:border-white/15 dark:bg-white/[0.06] dark:text-slate-200 dark:hover:border-indigo-400/40 dark:hover:bg-white/[0.12] dark:hover:text-white sm:px-3.5"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Home</span>
            </Link>
            <ThemeToggle variant="glass" className="!h-8 !w-8 !rounded-full" />
          </div>
        </div>
      </header>

      {/* Centered Auth Stage */}
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-4 pb-16 pt-28 sm:px-6 sm:pb-20 sm:pt-32">
        <div className="mx-auto w-full max-w-2xl text-center">
          {/* Luminous Eyebrow Badge */}
          <div className="inline-flex items-center gap-2.5 rounded-full border border-indigo-200/90 bg-white/90 px-4 py-1.5 text-xs font-medium text-indigo-800 shadow-[0_8px_28px_-12px_rgba(79,70,229,0.28)] dark:border-indigo-400/25 dark:bg-[#0c1229]/85 dark:text-indigo-100 dark:shadow-[0_8px_28px_-10px_rgba(79,70,229,0.55)]">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75 motion-reduce:hidden" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.85)] dark:bg-emerald-400" />
            </span>
            <span>{eyebrow}</span>
          </div>

          {/* Kinetic Display Headline (100% SSR Visible) */}
          <h1
            aria-label={`${title} ${accentTitle}`}
            className="mt-5 font-display text-3xl font-bold leading-[1.08] tracking-[-0.03em] text-slate-900 dark:text-white sm:text-4xl lg:text-5xl"
          >
            <span aria-hidden="true" className="kinetic-mask">
              <span className="kinetic-line">
                {title}{" "}
                <span className="text-shimmer">{accentTitle}</span>
              </span>
            </span>
          </h1>

          {/* Crisp Centered Subtitle */}
          <p className="mx-auto mt-3.5 max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
            {subtitle}
          </p>
        </div>

        {/* Centered Luminous Portal & Pointer-Tracked Frosted Spotlight Card */}
        <div className={`mt-8 w-full ${maxWidthClass}`}>
          <div className="portal-glow rounded-[1.75rem] p-1.5 sm:p-2">
            <div
              onPointerMove={handleCardPointerMove}
              className="spotlight-card relative z-10 rounded-3xl p-6 hover:!transform-none sm:p-8"
            >
              {children}
            </div>
          </div>
        </div>
      </main>

      {/* Minimal University Footer */}
      <footer className="relative z-10 border-t border-slate-200/80 bg-white/75 dark:border-white/10 dark:bg-[#040714]/85">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-3 px-4 py-5 text-xs text-slate-600 dark:text-slate-400 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-5 w-5 items-center justify-center rounded-md bg-gradient-to-br from-indigo-600 to-sky-500 text-white">
              <GraduationCap className="h-3 w-3" />
            </div>
            <span className="font-display font-semibold text-slate-900 dark:text-white">
              ScholarOS
            </span>
            <span className="text-slate-400 dark:text-slate-500">·</span>
            <span>University Academic Operations</span>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="transition-colors hover:text-slate-900 dark:hover:text-white"
            >
              Campus Home
            </Link>
            <Link
              href="/login"
              className="transition-colors hover:text-slate-900 dark:hover:text-white"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="transition-colors hover:text-slate-900 dark:hover:text-white"
            >
              Admissions
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
