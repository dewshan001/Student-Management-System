"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  GraduationCap,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

interface FeatureItem {
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}

const CORE_FEATURES: FeatureItem[] = [
  {
    title: "Student Directory",
    description:
      "Maintain student profiles, academic status, GPA records, and enrollment history.",
    icon: Users,
  },
  {
    title: "Course Catalog",
    description:
      "Browse courses with credits, capacity, and assigned instructors.",
    icon: BookOpen,
  },
  {
    title: "Course Enrollment & Grades",
    description:
      "Students enroll directly in open courses while instructors manage rosters and grades.",
    icon: ClipboardCheck,
  },
  {
    title: "Role-Based Security",
    description:
      "Scoped access for Students, Instructors, and Administrators across every page.",
    icon: ShieldCheck,
  },
];

interface RolePortalItem {
  role: string;
  label: string;
  href: string;
  description: string;
  highlights: [string, string];
  icon: React.ComponentType<{ className?: string }>;
}

const ROLE_PORTALS: RolePortalItem[] = [
  {
    role: "Student",
    label: "Sign in as Student",
    href: "/login?demo=student",
    description:
      "Browse courses, enroll directly, and track personal GPA, credits, and grades.",
    highlights: [
      "Enroll directly in open courses",
      "View personal GPA, credits, and grades",
    ],
    icon: GraduationCap,
  },
  {
    role: "Instructor",
    label: "Sign in as Instructor",
    href: "/login?demo=instructor",
    description:
      "View enrolled students in assigned courses and manage class grades.",
    highlights: [
      "Inspect rosters for assigned courses",
      "Record and update student grades directly",
    ],
    icon: BookOpen,
  },
  {
    role: "Administrator",
    label: "Sign in as Administrator",
    href: "/login?demo=admin",
    description:
      "Manage all students, courses, enrollments, and user accounts.",
    highlights: [
      "Create and update student and course records",
      "Oversee enrollments and role-based accounts",
    ],
    icon: ShieldCheck,
  },
];

const PREVIEW_ENROLLMENTS = [
  {
    code: "CS101",
    title: "Introduction to Computer Science",
    instructor: "Dr. Nimal Fernando",
    status: "Enrolled",
    grade: "A",
  },
  {
    code: "SE301",
    title: "Enterprise Web Engineering",
    instructor: "Dr. Nimal Fernando",
    status: "Enrolled",
    grade: "A-",
  },
];

function getInitials(fullName: string): string {
  return fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export default function HomePage() {
  const { user, loading } = useAuth();
  const isAuthenticated = !loading && Boolean(user);

  return (
    <div className="min-h-screen bg-white text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-950/95">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex shrink-0 items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white dark:bg-indigo-500">
              <GraduationCap className="h-4 w-4" />
            </div>
            <div className="flex flex-col leading-tight">
              <span className="font-display text-sm font-bold tracking-tight text-slate-900 dark:text-white">
                Student Management System
              </span>
              <span className="hidden text-[11px] font-medium text-slate-500 dark:text-slate-400 sm:block">
                Academic Portal
              </span>
            </div>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300 md:flex"
          >
            <a
              href="#features"
              className="transition-colors hover:text-slate-900 dark:hover:text-white"
            >
              Features
            </a>
            <a
              href="#roles"
              className="transition-colors hover:text-slate-900 dark:hover:text-white"
            >
              Roles
            </a>
            <a
              href="#quick-access"
              className="transition-colors hover:text-slate-900 dark:hover:text-white"
            >
              Quick Access
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-2.5">
            <ThemeToggle />

            {isAuthenticated && user ? (
              <>
                <div
                  title={user.fullName}
                  className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-800 dark:bg-slate-900 sm:flex"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-indigo-600 text-[11px] font-semibold text-white dark:bg-indigo-500">
                    {getInitials(user.fullName)}
                  </span>
                  <span className="max-w-[110px] truncate text-xs font-medium text-slate-700 dark:text-slate-200">
                    {user.fullName.split(" ")[0]}
                  </span>
                </div>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                >
                  <span>Open Dashboard</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-900 dark:hover:text-white"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                >
                  Create Account
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* 2-Column Hero Section */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Hero Copy */}
            <div className="lg:col-span-6">
              <span className="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300">
                Academic Records &amp; Enrollment Portal
              </span>

              <h1 className="mt-5 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-5xl sm:leading-[1.1]">
                Manage students, courses, and enrollments in one place.
              </h1>

              <p className="mt-5 text-base leading-relaxed text-slate-600 dark:text-slate-300">
                A unified academic portal where students enroll directly in
                courses, instructors manage assigned class rosters and grades,
                and administrators oversee campus records.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href={isAuthenticated ? "/dashboard" : "/login"}
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                >
                  <span>
                    {isAuthenticated ? "Go to Dashboard" : "Sign In to Portal"}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Create Account
                </Link>
              </div>

              <ul className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-600 dark:text-slate-400">
                <li className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  <span>Role-based access</span>
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  <span>Direct course enrollment</span>
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  <span>Real-time grades</span>
                </li>
              </ul>
            </div>

            {/* Academic Portal Preview Card */}
            <div className="lg:col-span-6">
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
                  <div>
                    <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                      Academic Overview
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      Campus courses, roles, and active enrollments
                    </p>
                  </div>
                  <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    Fall 2026
                  </span>
                </div>

                {/* Stat Tiles */}
                <div className="mt-4 grid grid-cols-3 gap-3">
                  <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-950/60">
                    <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Courses
                    </p>
                    <p className="mt-1 font-display text-base font-semibold text-slate-900 dark:text-white">
                      6 Active
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-950/60">
                    <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Portals
                    </p>
                    <p className="mt-1 font-display text-base font-semibold text-slate-900 dark:text-white">
                      3 Roles
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-950/60">
                    <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Enrollments
                    </p>
                    <p className="mt-1 font-display text-base font-semibold text-emerald-700 dark:text-emerald-400">
                      Live
                    </p>
                  </div>
                </div>

                {/* Mini Enrollment List */}
                <div className="mt-5">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                    <span>Confirmed Enrollments</span>
                    <span>Status &amp; Grade</span>
                  </div>

                  <div className="mt-2.5 divide-y divide-slate-200 rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                    {PREVIEW_ENROLLMENTS.map((enrollment) => (
                      <div
                        key={enrollment.code}
                        className="flex items-center justify-between gap-3 px-3.5 py-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="rounded bg-indigo-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                              {enrollment.code}
                            </span>
                            <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                              {enrollment.title}
                            </p>
                          </div>
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            {enrollment.instructor}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
                            {enrollment.status}
                          </span>
                          <span className="inline-flex h-7 w-8 items-center justify-center rounded-md border border-slate-200 bg-slate-50 font-mono text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                            {enrollment.grade}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Core System Modules */}
        <section
          id="features"
          className="scroll-mt-16 border-t border-slate-200 bg-slate-50/70 py-16 dark:border-slate-800 dark:bg-slate-900/35"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Core Features
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                Everything needed for academic management
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {CORE_FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={feature.title}
                    className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 font-display text-base font-semibold text-slate-900 dark:text-white">
                      {feature.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {feature.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Role-Based Portals */}
        <section
          id="roles"
          className="scroll-mt-16 border-t border-slate-200 py-16 dark:border-slate-800"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Role Portals
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                Dedicated views for every campus role
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Select a portal below to sign in directly with role-scoped
                access.
              </p>
            </div>

            <div
              id="quick-access"
              className="mt-10 grid scroll-mt-24 grid-cols-1 gap-6 md:grid-cols-3"
            >
              {ROLE_PORTALS.map((portal) => {
                const Icon = portal.icon;
                return (
                  <div
                    key={portal.role}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div>
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-600 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-400">
                        <Icon className="h-5 w-5" />
                      </div>

                      <h3 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">
                        {portal.role}
                      </h3>

                      <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                        {portal.description}
                      </p>

                      <ul className="mt-4 space-y-2">
                        {portal.highlights.map((item) => (
                          <li
                            key={item}
                            className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300"
                          >
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-6 border-t border-slate-200 pt-4 dark:border-slate-800">
                      <Link
                        href={portal.href}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 transition-colors hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
                      >
                        <span>{portal.label}</span>
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Simple Footer */}
      <footer className="border-t border-slate-200 bg-slate-50 py-6 dark:border-slate-800 dark:bg-slate-900/40">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-slate-600 dark:text-slate-400 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-indigo-600 text-white dark:bg-indigo-500">
              <GraduationCap className="h-3.5 w-3.5" />
            </div>
            <span className="font-display font-semibold text-slate-900 dark:text-white">
              Student Management System
            </span>
          </div>

          <div className="flex items-center gap-5">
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
            <Link
              href="/dashboard"
              className="transition-colors hover:text-slate-900 dark:hover:text-white"
            >
              Dashboard
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
