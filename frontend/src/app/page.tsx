"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  CalendarDays,
  Check,
  GraduationCap,
  Menu,
  UserCog,
  UserRound,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { PersonAvatar } from "@/components/ui/LiquidGlassDefs";
import { CAMPUS_IMAGES } from "@/lib/avatars";
import {
  DEFAULT_REFERENCE_ISO,
  getAcademicScheduleSnapshot,
  toLocalIsoDate,
  type AcademicNotice,
  type ComputedAcademicEvent,
} from "@/lib/academicSchedule";
import type { UserRole } from "@/types/api";

type IconType = React.ComponentType<{ className?: string }>;

const CONTAINER = "mx-auto w-full max-w-[1360px] px-5 sm:px-8 lg:px-12";

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF9F6] dark:focus-visible:ring-blue-400 dark:focus-visible:ring-offset-navy-950";

const NAV_LINKS = [
  { label: "Portals", href: "#portals" },
  { label: "Notices", href: "#notices" },
  { label: "Calendar", href: "#calendar" },
] as const;

interface PortalRoleDefinition {
  id: string;
  role: UserRole;
  title: string;
  actionLabel: string;
  summary: string;
  capabilities: readonly string[];
  href: string;
  icon: IconType;
}

const PORTAL_ROLES: readonly PortalRoleDefinition[] = [
  {
    id: "student",
    role: "STUDENT",
    title: "Student",
    actionLabel: "Student sign in",
    summary: "Course registration, grades, and personal academic progress.",
    capabilities: [
      "Browse open courses and self-enroll with live seat checks",
      "Track enrolled credits, letter grades, and cumulative GPA",
      "Review current semester schedule and standing",
    ],
    href: "/login?demo=student",
    icon: GraduationCap,
  },
  {
    id: "instructor",
    role: "INSTRUCTOR",
    title: "Instructor",
    actionLabel: "Instructor sign in",
    summary: "Class rosters, enrolled student details, and grade entry.",
    capabilities: [
      "View assigned courses and live seat capacity",
      "Inspect enrolled student rosters per section",
      "Record and update course grades directly",
    ],
    href: "/login?demo=instructor",
    icon: UserRound,
  },
  {
    id: "admin",
    role: "ADMIN",
    title: "Administrator",
    actionLabel: "Administrator sign in",
    summary: "Registrar records, course catalog setup, and role access.",
    capabilities: [
      "Maintain student profiles, status, and academic history",
      "Publish courses, set capacity, and assign instructors",
      "Oversee enrollments and manage user accounts and roles",
    ],
    href: "/login?demo=admin",
    icon: UserCog,
  },
];

const FOOTER_COLUMNS: {
  title: string;
  links: { label: string; href: string }[];
}[] = [
  {
    title: "Portals",
    links: [
      { label: "Student sign in", href: "/login?demo=student" },
      { label: "Instructor sign in", href: "/login?demo=instructor" },
      { label: "Administrator sign in", href: "/login?demo=admin" },
    ],
  },
  {
    title: "Academic Info",
    links: [
      { label: "Notices & announcements", href: "#notices" },
      { label: "Academic calendar", href: "#calendar" },
      { label: "Create account", href: "/register" },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "Portal Help Desk", href: "mailto:help@university.edu" },
      { label: "Office of the Registrar", href: "mailto:registrar@university.edu" },
    ],
  },
];

function formatRoleLabel(role: UserRole): string {
  switch (role) {
    case "ADMIN":
      return "Administrator";
    case "INSTRUCTOR":
      return "Instructor";
    case "STUDENT":
      return "Student";
    default:
      return role;
  }
}

function getNoticeCategoryTone(category: AcademicNotice["category"]): string {
  switch (category) {
    case "Registration":
      return "text-emerald-800 dark:text-emerald-300";
    case "Academic":
      return "text-amber-800 dark:text-amber-300";
    case "Administration":
      return "text-slate-600 dark:text-slate-400";
  }
}

function getEventStatusClass(event: ComputedAcademicEvent): string {
  if (event.status === "past") {
    return "text-slate-500 dark:text-slate-400";
  }
  if (event.isNext || event.status === "today") {
    return "font-semibold text-amber-800 dark:text-amber-300";
  }
  return "text-slate-600 dark:text-slate-300";
}

export default function HomePage() {
  const { user, loading } = useAuth();
  const isAuthenticated = !loading && Boolean(user);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [referenceIso, setReferenceIso] = useState(DEFAULT_REFERENCE_ISO);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    setReferenceIso(toLocalIsoDate(new Date()));
  }, []);

  const schedule = useMemo(
    () => getAcademicScheduleSnapshot(referenceIso),
    [referenceIso]
  );

  const statusDotClass =
    schedule.termStatus.tone === "open"
      ? "bg-emerald-600 dark:bg-emerald-400"
      : schedule.termStatus.tone === "upcoming"
        ? "bg-amber-600 dark:bg-amber-400"
        : "bg-slate-400 dark:bg-slate-500";

  const statusTextClass =
    schedule.termStatus.tone === "open"
      ? "text-emerald-800 dark:text-emerald-300"
      : schedule.termStatus.tone === "upcoming"
        ? "text-amber-800 dark:text-amber-300"
        : "text-slate-600 dark:text-slate-300";

  const currentYear = referenceIso.slice(0, 4);

  return (
    <div className="min-h-screen overflow-x-clip bg-[#FAF9F6] font-sans text-navy-900 transition-colors dark:bg-navy-950 dark:text-slate-100">
      {/* Skip link for keyboard navigation */}
      <a
        href="#main-content"
        className={`sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-navy-800 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white ${FOCUS_RING}`}
      >
        Skip to main content
      </a>

      {/* Institutional utility bar */}
      <div className="w-full bg-navy-800 text-slate-200 dark:bg-[#050A16]">
        <div
          className={`${CONTAINER} flex h-9 items-center justify-between gap-4 text-xs`}
        >
          <span className="min-w-0 truncate font-medium">
            <span className="hidden sm:inline">Academic Year </span>
            {schedule.academicYear} · {schedule.termName}
          </span>
          <div className="flex shrink-0 items-center gap-4">
            <a
              href="mailto:help@university.edu"
              className={`rounded-sm transition-colors hover:text-white ${FOCUS_RING}`}
            >
              Help
            </a>
            <a
              href="mailto:registrar@university.edu"
              className={`rounded-sm transition-colors hover:text-white ${FOCUS_RING}`}
            >
              Contact Registrar
            </a>
          </div>
        </div>
      </div>

      {/* Sticky navigation header */}
      <header className="sticky top-0 z-40 w-full border-b border-slate-200/90 bg-[#FAF9F6]/95 backdrop-blur-md transition-colors dark:border-white/10 dark:bg-navy-950/95">
        <div
          className={`${CONTAINER} flex h-16 items-center justify-between gap-4`}
        >
          <Link
            href="/"
            className={`flex min-w-0 shrink items-center gap-3 rounded-lg py-1 ${FOCUS_RING}`}
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-navy-800 text-white dark:bg-blue-600">
              <GraduationCap className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="flex min-w-0 flex-col leading-tight">
              <span className="truncate font-serif text-base font-semibold tracking-tight text-navy-900 dark:text-white">
                Student Management System
              </span>
              <span className="hidden text-xs text-slate-600 dark:text-slate-400 sm:block">
                University Academic Portal
              </span>
            </span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1 md:flex"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className={`rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-200/60 hover:text-navy-900 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white ${FOCUS_RING}`}
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <ThemeToggle variant="surface" />

            {isAuthenticated && user ? (
              <>
                <div
                  title={`${user.fullName} (${formatRoleLabel(user.role)})`}
                  className="hidden items-center sm:flex"
                >
                  <PersonAvatar
                    name={user.fullName}
                    email={user.email}
                    role={user.role}
                    size="xs"
                  />
                </div>
                <Link
                  href="/dashboard"
                  className={`inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 sm:px-4 sm:text-sm ${FOCUS_RING}`}
                >
                  <span>Open Dashboard</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className={`hidden rounded-lg px-3.5 py-2 text-sm font-semibold text-navy-800 transition-colors hover:bg-slate-200/60 dark:text-slate-100 dark:hover:bg-white/10 sm:inline-flex ${FOCUS_RING}`}
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  className={`hidden items-center rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 sm:inline-flex ${FOCUS_RING}`}
                >
                  Create Account
                </Link>
              </>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-white text-navy-900 transition-colors hover:bg-slate-100 dark:border-white/15 dark:bg-navy-900 dark:text-white dark:hover:bg-white/10 md:hidden ${FOCUS_RING}`}
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileMenuOpen && (
            <m.div
              id="mobile-nav-drawer"
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.14, ease: "easeOut" }}
              className="border-t border-slate-200 bg-[#FAF9F6] px-5 py-4 dark:border-white/10 dark:bg-navy-950 md:hidden"
            >
              <nav
                aria-label="Mobile navigation"
                className="flex flex-col gap-1"
              >
                {NAV_LINKS.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200/60 hover:text-navy-900 dark:text-slate-200 dark:hover:bg-white/10 dark:hover:text-white ${FOCUS_RING}`}
                  >
                    {link.label}
                  </a>
                ))}

                {isAuthenticated ? (
                  <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-200 pt-3 dark:border-white/10">
                    <Link
                      href="/dashboard"
                      onClick={() => setMobileMenuOpen(false)}
                      className={`rounded-lg bg-blue-700 px-3 py-2 text-center text-sm font-semibold text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 ${FOCUS_RING}`}
                    >
                      Dashboard
                    </Link>
                    <Link
                      href="/courses"
                      onClick={() => setMobileMenuOpen(false)}
                      className={`rounded-lg border border-slate-300 px-3 py-2 text-center text-sm font-semibold text-navy-900 hover:bg-slate-100 dark:border-white/15 dark:text-white dark:hover:bg-white/10 ${FOCUS_RING}`}
                    >
                      Courses
                    </Link>
                  </div>
                ) : (
                  <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-200 pt-3 dark:border-white/10">
                    <Link
                      href="/login"
                      onClick={() => setMobileMenuOpen(false)}
                      className={`rounded-lg border border-slate-300 px-3 py-2 text-center text-sm font-semibold text-navy-900 hover:bg-slate-100 dark:border-white/15 dark:text-white dark:hover:bg-white/10 ${FOCUS_RING}`}
                    >
                      Sign In
                    </Link>
                    <Link
                      href="/register"
                      onClick={() => setMobileMenuOpen(false)}
                      className={`rounded-lg bg-blue-700 px-3 py-2 text-center text-sm font-semibold text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 ${FOCUS_RING}`}
                    >
                      Create Account
                    </Link>
                  </div>
                )}
              </nav>
            </m.div>
          )}
        </AnimatePresence>
      </header>

      <main id="main-content">
        {/* Primary Hero & Portal Entry */}
        <section
          id="portals"
          className={`${CONTAINER} scroll-mt-24 pt-8 pb-12 sm:pt-10 lg:pt-12 lg:pb-16`}
        >
          {/* Top split: Headline + quiet term status on left, clean unobstructed campus photo on right */}
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-7">
              <h1 className="font-serif text-3xl font-semibold leading-[1.15] tracking-tight text-navy-900 dark:text-white sm:text-4xl lg:text-[2.65rem]">
                Manage courses, rosters, and academic records.
              </h1>
              <p className="mt-3.5 max-w-2xl text-base leading-relaxed text-slate-700 dark:text-slate-300">
                Select your campus portal below to register for classes, manage
                faculty rosters, or maintain institutional records for{" "}
                {schedule.termName}.
              </p>

              {/* Secondary semester status & live next deadline from single data source */}
              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2.5 border-t border-slate-200 pt-4 text-sm dark:border-white/10">
                <div className="inline-flex items-center gap-2 font-medium">
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 rounded-full ${statusDotClass}`}
                  />
                  <span className={statusTextClass}>
                    {schedule.termName}: {schedule.termStatus.label}
                  </span>
                </div>

                {schedule.nextEvent && (
                  <>
                    <span
                      aria-hidden="true"
                      className="hidden h-4 w-px bg-slate-300 dark:bg-white/15 sm:inline-block"
                    />
                    <a
                      href="#calendar"
                      className={`inline-flex flex-wrap items-center gap-1.5 text-slate-700 transition-colors hover:text-blue-700 dark:text-slate-300 dark:hover:text-blue-400 ${FOCUS_RING}`}
                    >
                      <CalendarDays
                        className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400"
                        aria-hidden="true"
                      />
                      <span>
                        Next: <strong className="font-semibold text-navy-900 dark:text-white">{schedule.nextEvent.title}</strong>{" "}
                        <span className="tabular-nums">
                          ({schedule.nextEvent.shortDate} · {schedule.nextEvent.relativeLabel})
                        </span>
                      </span>
                    </a>
                  </>
                )}
              </div>

              {/* Authenticated returning user shortcut */}
              {isAuthenticated && user && (
                <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-4 py-3.5 dark:border-white/15 dark:bg-navy-900/70">
                  <div className="flex min-w-0 items-center gap-3">
                    <PersonAvatar
                      name={user.fullName}
                      email={user.email}
                      role={user.role}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-navy-900 dark:text-white">
                        Signed in as {user.fullName}
                      </p>
                      <p className="truncate text-xs text-slate-600 dark:text-slate-400">
                        {formatRoleLabel(user.role)} · {user.email}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2.5">
                    <Link
                      href="/courses"
                      className={`rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-navy-800 transition-colors hover:bg-slate-100 dark:border-white/15 dark:text-slate-100 dark:hover:bg-white/10 sm:text-sm ${FOCUS_RING}`}
                    >
                      Browse Courses
                    </Link>
                    <Link
                      href="/dashboard"
                      className={`inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 sm:text-sm ${FOCUS_RING}`}
                    >
                      <span>Open Dashboard</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Clean, unobstructed campus photography — no scrim or overlaid text */}
            <figure className="lg:col-span-5">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-white/10 dark:bg-navy-900">
                <Image
                  src={CAMPUS_IMAGES.hero}
                  alt="Students collaborating inside the sunlit university library atrium"
                  fill
                  priority
                  sizes="(min-width: 1024px) 40vw, 100vw"
                  className="object-cover"
                />
              </div>
              <figcaption className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                Main Campus Library Atrium · {schedule.termName}
              </figcaption>
            </figure>
          </div>

          {/* Portal Sign-In Directory (primary focus, role capabilities merged in) */}
          <div className="mt-10 border-t border-slate-300/90 pt-8 dark:border-white/15">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
              <h2 className="font-serif text-2xl font-semibold tracking-tight text-navy-900 dark:text-white sm:text-[1.75rem]">
                Choose your portal
              </h2>
              {!isAuthenticated && (
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  New student or faculty member?{" "}
                  <Link
                    href="/register"
                    className={`font-semibold text-blue-700 underline-offset-4 hover:underline dark:text-blue-400 ${FOCUS_RING}`}
                  >
                    Create an account
                  </Link>
                </p>
              )}
            </div>

            <div className="mt-6 grid grid-cols-1 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-white/10 dark:border-white/15 dark:bg-[#0D172B] md:grid-cols-3 md:divide-x md:divide-y-0">
              {PORTAL_ROLES.map((portal) => {
                const Icon = portal.icon;
                const isCurrentRole =
                  isAuthenticated && user?.role === portal.role;
                const targetHref = isCurrentRole ? "/dashboard" : portal.href;
                const ctaText = isCurrentRole
                  ? "Open your dashboard"
                  : portal.actionLabel;

                return (
                  <div
                    key={portal.id}
                    className="flex flex-col justify-between p-5 lg:p-7"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-navy-800 dark:bg-white/10 dark:text-slate-100">
                            <Icon className="h-5 w-5" aria-hidden="true" />
                          </span>
                          <h3 className="font-serif text-xl font-semibold text-navy-900 dark:text-white">
                            {portal.title}
                          </h3>
                        </div>
                        {isCurrentRole && (
                          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
                            Active
                          </span>
                        )}
                      </div>

                      <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                        {portal.summary}
                      </p>

                      <ul className="mt-4 space-y-2 border-t border-slate-100 pt-4 dark:border-white/10">
                        {portal.capabilities.map((capability) => (
                          <li
                            key={capability}
                            className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-300"
                          >
                            <Check
                              className="mt-0.5 h-4 w-4 shrink-0 text-navy-600 dark:text-slate-400"
                              aria-hidden="true"
                            />
                            <span>{capability}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-6 pt-2">
                      <Link
                        href={targetHref}
                        className={`group inline-flex w-full items-center justify-between rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 ${FOCUS_RING}`}
                      >
                        <span>{ctaText}</span>
                        <ArrowRight
                          className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transform-none motion-reduce:transition-none"
                          aria-hidden="true"
                        />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Side-by-Side Notices & Academic Calendar */}
        <section className="border-t border-slate-200 bg-white/70 py-12 dark:border-white/10 dark:bg-navy-900/35 lg:py-16">
          <div
            className={`${CONTAINER} grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-0`}
          >
            {/* Notices column (7 cols) */}
            <div
              id="notices"
              className="scroll-mt-24 lg:col-span-7 lg:pr-12"
            >
              <div className="flex items-baseline justify-between gap-4 border-b border-slate-200 pb-4 dark:border-white/10">
                <h2 className="font-serif text-2xl font-semibold tracking-tight text-navy-900 dark:text-white sm:text-[1.75rem]">
                  Notices &amp; Announcements
                </h2>
                <span className="shrink-0 text-xs font-medium text-slate-600 dark:text-slate-400">
                  {schedule.termName}
                </span>
              </div>

              <ul className="divide-y divide-slate-200 dark:divide-white/10">
                {schedule.notices.map((notice) => (
                  <li key={notice.id} className="py-5 first:pt-5 last:pb-0">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                      <time
                        dateTime={notice.isoDate}
                        className="font-semibold tabular-nums text-navy-800 dark:text-slate-200"
                      >
                        {notice.formattedDate}
                      </time>
                      <span
                        aria-hidden="true"
                        className="text-slate-300 dark:text-white/20"
                      >
                        ·
                      </span>
                      <span
                        className={`font-semibold ${getNoticeCategoryTone(notice.category)}`}
                      >
                        {notice.category}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-base font-semibold text-navy-900 dark:text-white">
                      {notice.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                      {notice.summary}
                    </p>
                  </li>
                ))}
              </ul>
            </div>

            {/* Academic Calendar column (5 cols) */}
            <div
              id="calendar"
              className="scroll-mt-24 border-t border-slate-200 pt-10 dark:border-white/10 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-12 lg:pt-0"
            >
              <div className="flex items-baseline justify-between gap-4 border-b border-slate-200 pb-4 dark:border-white/10">
                <h2 className="font-serif text-2xl font-semibold tracking-tight text-navy-900 dark:text-white sm:text-[1.75rem]">
                  Academic Calendar
                </h2>
                <span className="shrink-0 text-xs font-medium tabular-nums text-slate-600 dark:text-slate-400">
                  {schedule.academicYear}
                </span>
              </div>

              <ol className="divide-y divide-slate-200 dark:divide-white/10">
                {schedule.events.map((event) => {
                  const isPast = event.status === "past";
                  const isHighlighted = event.isNext || event.status === "today";

                  return (
                    <li
                      key={event.id}
                      className="flex items-start gap-4 py-4 first:pt-5 last:pb-0"
                    >
                      <div className="w-16 shrink-0 pt-0.5">
                        <time
                          dateTime={event.isoDate}
                          className={`block text-sm font-semibold tabular-nums ${
                            isPast
                              ? "text-slate-500 dark:text-slate-400"
                              : isHighlighted
                                ? "text-blue-700 dark:text-blue-400"
                                : "text-navy-900 dark:text-white"
                          }`}
                        >
                          {event.shortDate}
                        </time>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                          <h3
                            className={`text-sm font-semibold ${
                              isPast
                                ? "text-slate-600 dark:text-slate-400"
                                : "text-navy-900 dark:text-white"
                            }`}
                          >
                            {event.title}
                          </h3>
                          <span
                            className={`text-xs tabular-nums ${getEventStatusClass(event)}`}
                          >
                            {event.isNext
                              ? `Next · ${event.relativeLabel}`
                              : event.relativeLabel}
                          </span>
                        </div>
                        <p className="mt-0.5 text-sm leading-snug text-slate-600 dark:text-slate-400">
                          {event.note}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </section>
      </main>

      {/* Clean institutional footer */}
      <footer className="border-t border-slate-200 bg-[#FAF9F6] dark:border-white/10 dark:bg-navy-950">
        <div className={`${CONTAINER} py-10`}>
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 md:grid-cols-4">
            <div className="sm:col-span-2 md:col-span-1">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy-800 text-white dark:bg-blue-600">
                  <GraduationCap className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="font-serif text-sm font-semibold text-navy-900 dark:text-white">
                  Student Management System
                </span>
              </div>
              <p className="mt-3 max-w-xs text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                University portal for course enrollment, class rosters, grades,
                and student records.
              </p>
            </div>

            {FOOTER_COLUMNS.map((column) => (
              <div key={column.title}>
                <h3 className="text-sm font-semibold text-navy-900 dark:text-white">
                  {column.title}
                </h3>
                <ul className="mt-3 space-y-2">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      {link.href.startsWith("/") ? (
                        <Link
                          href={link.href}
                          className={`rounded-sm text-sm text-slate-700 transition-colors hover:text-blue-700 dark:text-slate-300 dark:hover:text-blue-400 ${FOCUS_RING}`}
                        >
                          {link.label}
                        </Link>
                      ) : (
                        <a
                          href={link.href}
                          className={`rounded-sm text-sm text-slate-700 transition-colors hover:text-blue-700 dark:text-slate-300 dark:hover:text-blue-400 ${FOCUS_RING}`}
                        >
                          {link.label}
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-col gap-2 border-t border-slate-200 pt-5 text-xs text-slate-600 dark:border-white/10 dark:text-slate-400 sm:flex-row sm:items-center sm:justify-between">
            <p>© {currentYear} Student Management System. All rights reserved.</p>
            <p>
              Academic Year {schedule.academicYear} · {schedule.termName}
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
