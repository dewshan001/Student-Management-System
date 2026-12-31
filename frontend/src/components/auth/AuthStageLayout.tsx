"use client";

import React from "react";
import Link from "next/link";
import { GraduationCap } from "lucide-react";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

export interface AuthStageLayoutProps {
  mode: "login" | "register";
  showcase: React.ReactNode;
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
  showcase,
  children,
}: AuthStageLayoutProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-white text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100 lg:fixed lg:inset-0 lg:h-dvh lg:w-screen lg:overflow-hidden">
      {/* Clean Top Navigation Bar */}
      <header className="shrink-0 border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <GraduationCap className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Student Management System
            </span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/"
              className="hidden rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white sm:inline-flex"
            >
              Home
            </Link>

            <nav
              aria-label="Account navigation"
              className="flex items-center rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 dark:border-slate-800 dark:bg-slate-900"
            >
              {AUTH_MODES.map((item) => {
                const isActive = mode === item.key;
                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors sm:px-3 ${
                      isActive
                        ? "bg-white text-indigo-700 shadow-sm dark:bg-slate-800 dark:text-indigo-300"
                        : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <ThemeToggle className="!h-8 !w-8 !rounded-lg !border-slate-200 !bg-white !shadow-none hover:!border-slate-300 hover:!bg-slate-50 dark:!border-slate-800 dark:!bg-slate-900 dark:hover:!border-slate-700 dark:hover:!bg-slate-800" />
          </div>
        </div>
      </header>

      {/* Full-Page 2-Column Split */}
      <main className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-12">
        {/* Left Academic Context Column */}
        <aside className="flex flex-col justify-center border-b border-slate-200 bg-slate-50 px-6 py-8 dark:border-slate-800 dark:bg-slate-900/60 sm:px-10 lg:col-span-5 lg:border-b-0 lg:border-r lg:px-12 lg:py-10">
          <div className="mx-auto w-full max-w-md">{showcase}</div>
        </aside>

        {/* Right Full-Page Form Canvas */}
        <section className="flex flex-col justify-center bg-white px-6 py-8 dark:bg-slate-950 sm:px-10 lg:col-span-7 lg:overflow-y-auto lg:px-14 lg:py-10">
          {children}
        </section>
      </main>

      {/* Slim Clean Footer */}
      <footer className="shrink-0 border-t border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/40">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 py-2.5 text-xs text-slate-500 dark:text-slate-400 sm:px-6 lg:px-8">
          <span className="font-medium text-slate-600 dark:text-slate-300">
            Student Management System
          </span>

          <nav
            aria-label="Footer navigation"
            className="flex items-center gap-3 sm:gap-4"
          >
            <Link
              href="/"
              className="transition-colors hover:text-slate-900 dark:hover:text-white"
            >
              Home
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
              Register
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
