"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  Bell,
  BookOpen,
  GraduationCap,
  ShieldCheck,
  Users,
} from "lucide-react";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { CAMPUS_IMAGES } from "@/lib/avatars";
import { ACADEMIC_TERM } from "@/lib/academicSchedule";

export interface AuthStageLayoutProps {
  mode: "login" | "register";
  /** Card title (rendered as the page's only h1). */
  title: string;
  /** Card subtitle shown under the title. */
  subtitle: string;
  children: React.ReactNode;
}

const PORTAL_ROLES = [
  {
    key: "student",
    icon: GraduationCap,
    title: "Student",
    line: "Enroll in courses, track grades and GPA.",
  },
  {
    key: "instructor",
    icon: BookOpen,
    title: "Instructor",
    line: "View class rosters and manage grades.",
  },
  {
    key: "admin",
    icon: Users,
    title: "Administrator",
    line: "Manage students, courses and user roles.",
  },
] as const;

export function AuthStageLayout({
  mode,
  title,
  subtitle,
  children,
}: AuthStageLayoutProps) {
  const isLogin = mode === "login";

  return (
    <div className="grid min-h-dvh w-full grid-cols-1 bg-slate-100 text-slate-900 transition-colors duration-300 dark:bg-slate-950 dark:text-slate-100 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      {/* Left info panel */}
      <aside className="relative hidden overflow-hidden bg-blue-950 text-white lg:flex lg:flex-col lg:justify-between lg:px-10 lg:py-10 xl:px-14">
        <Image
          src={CAMPUS_IMAGES.courtyard}
          alt=""
          fill
          priority
          sizes="(min-width: 1024px) 46vw, 0px"
          className="object-cover opacity-20"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-blue-950/90 via-blue-950/85 to-slate-950/95"
        />

        <div className="relative z-10 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-md bg-white text-blue-900">
            <GraduationCap className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-sm font-semibold tracking-wide">
            Student Management System
          </span>
        </div>

        <div className="relative z-10 max-w-md">
          <h2 className="text-3xl font-bold tracking-tight xl:text-4xl">
            Academic Portal
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-blue-100/85">
            Secure access to course enrollment, grades, class rosters and
            campus administration in one place.
          </p>

          <div className="mt-8">
            <p className="text-xs font-semibold uppercase tracking-widest text-blue-200/80">
              Portal access
            </p>
            <ul className="mt-3 divide-y divide-white/10 rounded-lg border border-white/15 bg-white/5">
              {PORTAL_ROLES.map((role) => {
                const Icon = role.icon;
                return (
                  <li key={role.key} className="flex items-start gap-3 px-4 py-3">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-blue-800/70 text-blue-100">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span>
                      <span className="block text-sm font-semibold">
                        {role.title}
                      </span>
                      <span className="block text-xs text-blue-100/75">
                        {role.line}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <div className="relative z-10 flex max-w-md items-start gap-3 rounded-lg border border-sky-300/30 bg-sky-400/10 px-4 py-3">
          <Bell
            className="mt-0.5 h-4 w-4 shrink-0 text-sky-200"
            aria-hidden="true"
          />
          <p className="text-xs leading-relaxed text-sky-50">
            <span className="font-semibold">Notice:</span> {ACADEMIC_TERM.termName}{" "}
            registration is open. Sign in to browse and enroll in courses.
          </p>
        </div>
      </aside>

      {/* Right form panel */}
      <div className="flex min-h-dvh flex-col px-5 py-5 sm:px-8 lg:px-10">
        <header className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:text-slate-300 dark:hover:text-sky-300"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to home
          </Link>
          <ThemeToggle variant="glass" />
        </header>

        <main className="flex flex-1 items-center justify-center py-6">
          <div className="w-full max-w-md">
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="h-1 bg-blue-800 dark:bg-blue-500" aria-hidden="true" />
              <div className="px-6 py-6 sm:px-8">
                <div className="mb-5 flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-800 dark:bg-blue-500/15 dark:text-sky-300">
                    <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                      {title}
                    </h1>
                    <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
                      {subtitle}
                    </p>
                  </div>
                </div>
                {children}
              </div>
            </div>

            <p className="mt-5 text-center text-sm text-slate-600 dark:text-slate-400">
              {isLogin ? "New to the portal? " : "Already have an account? "}
              <Link
                href={isLogin ? "/register" : "/login"}
                className="font-semibold text-blue-800 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:text-sky-300"
              >
                {isLogin ? "Create Account" : "Sign In"}
              </Link>
            </p>
          </div>
        </main>

        <footer className="flex items-center justify-center gap-4 text-xs text-slate-500 dark:text-slate-500">
          <span>Help</span>
          <span aria-hidden="true">•</span>
          <span>Privacy</span>
          <span aria-hidden="true">•</span>
          <span>© 2027 Student Management System</span>
        </footer>
      </div>
    </div>
  );
}
