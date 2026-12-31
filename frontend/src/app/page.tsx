"use client";

import React, { useCallback, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Briefcase,
  CalendarCheck2,
  CheckCircle2,
  Compass,
  Cpu,
  CreditCard,
  GraduationCap,
  Layers,
  Pause,
  Play,
  Receipt,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { ConstellationCanvas } from "@/components/home/ConstellationCanvas";
import { InteractiveFlowStage } from "@/components/home/InteractiveFlowStage";
import { SpotlightBento } from "@/components/home/SpotlightBento";

interface CampusServiceBadge {
  label: string;
  accent: string;
  icon: React.ComponentType<{ className?: string }>;
}

const FACULTIES_AND_SERVICES: CampusServiceBadge[] = [
  {
    label: "Computer Science",
    accent: "text-indigo-600 dark:text-indigo-300",
    icon: Cpu,
  },
  {
    label: "Software Engineering",
    accent: "text-sky-600 dark:text-sky-300",
    icon: Layers,
  },
  {
    label: "Data Science",
    accent: "text-teal-600 dark:text-teal-300",
    icon: BarChart3,
  },
  {
    label: "Artificial Intelligence",
    accent: "text-violet-600 dark:text-violet-300",
    icon: Sparkles,
  },
  {
    label: "Business Management",
    accent: "text-amber-600 dark:text-amber-300",
    icon: Briefcase,
  },
  {
    label: "Online Tuition Billing",
    accent: "text-emerald-600 dark:text-emerald-300",
    icon: CreditCard,
  },
  {
    label: "Faculty Gradebook",
    accent: "text-sky-600 dark:text-sky-300",
    icon: BookOpen,
  },
  {
    label: "Digital Receipts",
    accent: "text-emerald-600 dark:text-emerald-300",
    icon: Receipt,
  },
  {
    label: "Academic Advising",
    accent: "text-indigo-600 dark:text-indigo-300",
    icon: Compass,
  },
  {
    label: "Semester Registration",
    accent: "text-cyan-600 dark:text-cyan-300",
    icon: CalendarCheck2,
  },
  {
    label: "GPA Analytics",
    accent: "text-violet-600 dark:text-violet-300",
    icon: Award,
  },
  {
    label: "Course Waitlist & Capacity",
    accent: "text-rose-600 dark:text-rose-300",
    icon: Users,
  },
];

interface CampusPortalCard {
  key: "student" | "instructor" | "admin";
  title: string;
  roleTag: string;
  email: string;
  href: string;
  summary: string;
  perks: string[];
  ctaLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  iconBg: string;
  badgeStyle: string;
  ctaAccent: string;
}

const CAMPUS_PORTALS: CampusPortalCard[] = [
  {
    key: "student",
    title: "Student Portal",
    roleTag: "STUDENT",
    email: "student@sms.edu",
    href: "/login?demo=student",
    summary:
      "Enroll in Fall 2026 courses, settle tuition securely, download official receipts, and monitor your credits & GPA.",
    perks: ["Online Tuition & Enrollment", "Private GPA & Official Receipts"],
    ctaLabel: "Enter Student Portal",
    icon: GraduationCap,
    iconBg:
      "from-emerald-500/15 to-teal-500/15 text-emerald-700 border-emerald-300/70 dark:from-emerald-500/25 dark:to-teal-500/20 dark:text-emerald-300 dark:border-emerald-400/30",
    badgeStyle:
      "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-200",
    ctaAccent:
      "text-emerald-700 group-hover:text-emerald-600 dark:text-emerald-300 dark:group-hover:text-emerald-200",
  },
  {
    key: "instructor",
    title: "Faculty Workspace",
    roleTag: "FACULTY",
    email: "instructor@sms.edu",
    href: "/login?demo=instructor",
    summary:
      "Review confirmed rosters for your assigned courses, check class capacity, and submit student grades live.",
    perks: ["Assigned Course Rosters", "Live Gradebook & Seat Overview"],
    ctaLabel: "Enter Faculty Workspace",
    icon: BookOpen,
    iconBg:
      "from-amber-500/15 to-orange-500/15 text-amber-700 border-amber-300/70 dark:from-amber-500/25 dark:to-orange-500/20 dark:text-amber-300 dark:border-amber-400/30",
    badgeStyle:
      "border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-200",
    ctaAccent:
      "text-amber-700 group-hover:text-amber-600 dark:text-amber-300 dark:group-hover:text-amber-200",
  },
  {
    key: "admin",
    title: "Registrar & Admin",
    roleTag: "REGISTRAR",
    email: "admin@sms.edu",
    href: "/login?demo=admin",
    summary:
      "Publish semester courses with tuition fees, review every bursar receipt, and oversee campus user accounts.",
    perks: ["University Tuition Ledger", "Course Catalog & Member Directory"],
    ctaLabel: "Enter Registrar Portal",
    icon: ShieldCheck,
    iconBg:
      "from-indigo-500/15 to-violet-500/15 text-indigo-700 border-indigo-300/70 dark:from-indigo-500/25 dark:to-violet-500/20 dark:text-indigo-300 dark:border-indigo-400/30",
    badgeStyle:
      "border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-400/30 dark:bg-indigo-500/15 dark:text-indigo-200",
    ctaAccent:
      "text-indigo-700 group-hover:text-indigo-600 dark:text-indigo-300 dark:group-hover:text-indigo-200",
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
  const [marqueePaused, setMarqueePaused] = useState(false);

  const handleCardPointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
      e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`);
    },
    []
  );

  return (
    <div className="home-obsidian min-h-screen text-slate-900 transition-colors duration-300 selection:bg-indigo-500/20 selection:text-indigo-900 dark:text-white dark:selection:bg-indigo-500/30 dark:selection:text-indigo-100">
      {/* Floating Glass Capsule Navbar */}
      <header className="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-3 sm:px-6">
        <div className="capsule-nav pointer-events-auto flex w-full max-w-5xl items-center justify-between gap-2 rounded-full px-3 py-2 sm:px-4">
          {/* ScholarOS Brand Mark */}
          <Link
            href="/"
            className="group flex shrink-0 items-center gap-2.5 rounded-full pr-1.5"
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

          {/* Center Navigation Links */}
          <nav
            aria-label="Homepage navigation"
            className="hidden items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300 lg:flex"
          >
            <a
              href="#simulator"
              className="rounded-full px-3 py-1.5 transition-colors hover:bg-slate-900/[0.06] hover:text-slate-900 dark:hover:bg-white/[0.08] dark:hover:text-white"
            >
              Registration Flow
            </a>
            <a
              href="#campus"
              className="rounded-full px-3 py-1.5 transition-colors hover:bg-slate-900/[0.06] hover:text-slate-900 dark:hover:bg-white/[0.08] dark:hover:text-white"
            >
              Campus Modules
            </a>
            <a
              href="#faculties"
              className="rounded-full px-3 py-1.5 transition-colors hover:bg-slate-900/[0.06] hover:text-slate-900 dark:hover:bg-white/[0.08] dark:hover:text-white"
            >
              Faculties
            </a>
            <a
              href="#portals"
              className="rounded-full px-3 py-1.5 transition-colors hover:bg-slate-900/[0.06] hover:text-slate-900 dark:hover:bg-white/[0.08] dark:hover:text-white"
            >
              Portals
            </a>
          </nav>

          {/* Theme Switcher & Auth Actions */}
          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle variant="glass" className="!h-8 !w-8 !rounded-full" />

            {!loading && user ? (
              <>
                <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-slate-100/80 py-1 pl-1.5 pr-3 dark:border-white/10 dark:bg-white/[0.06] sm:flex">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-indigo-600 to-sky-500 font-display text-[10px] font-bold text-white">
                    {getInitials(user.fullName)}
                  </span>
                  <span className="max-w-[100px] truncate text-xs font-medium text-slate-800 dark:text-slate-200">
                    {user.fullName.split(" ")[0]}
                  </span>
                  <span className="rounded-full bg-indigo-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-700 dark:bg-indigo-500/25 dark:text-indigo-200">
                    {user.role}
                  </span>
                </div>
                <Link
                  href="/dashboard"
                  className="btn-modern glass-sweep inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-indigo-600 via-sky-600 to-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-lg shadow-indigo-500/25 hover:brightness-110 dark:from-indigo-500 dark:via-sky-500 dark:to-emerald-500 sm:px-4"
                >
                  <span>Open Portal</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="btn-modern rounded-full border border-slate-200/90 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:border-white/15 dark:bg-white/[0.06] dark:text-slate-200 dark:hover:bg-white/[0.12] dark:hover:text-white"
                >
                  Sign In
                </Link>
                <Link
                  href="/login?demo=student"
                  className="btn-modern glass-sweep inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-indigo-600 via-sky-600 to-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-lg shadow-indigo-500/25 hover:brightness-110 dark:from-indigo-500 dark:via-sky-500 dark:to-emerald-500 dark:shadow-indigo-500/30 sm:px-4"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Enroll Now</span>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* Hero Command Theater (Centered Editorial Layout) */}
        <section className="relative overflow-hidden pb-16 pt-28 sm:pb-24 sm:pt-32">
          {/* Interactive Constellation Particle Background */}
          <ConstellationCanvas className="absolute inset-0 h-full w-full opacity-90" />

          {/* Subtle radial vignette for crisp foreground readability in both themes */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,transparent_28%,rgba(244,247,255,0.68)_78%,#f4f7ff_100%)] dark:bg-[radial-gradient(ellipse_at_top,transparent_25%,rgba(6,9,24,0.72)_78%,#060918_100%)]"
          />

          <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            {/* Centered Editorial Header */}
            <div className="mx-auto max-w-4xl text-center">
              {/* Luminous Eyebrow Badge */}
              <div className="inline-flex items-center gap-2.5 rounded-full border border-indigo-200/90 bg-white/90 px-4 py-1.5 text-xs font-medium text-indigo-800 shadow-[0_8px_28px_-12px_rgba(79,70,229,0.28)] dark:border-indigo-400/25 dark:bg-[#0c1229]/85 dark:text-indigo-100 dark:shadow-[0_8px_28px_-10px_rgba(79,70,229,0.55)]">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75 motion-reduce:hidden" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.85)] dark:bg-emerald-400" />
                </span>
                <span>
                  Fall 2026 Admissions &amp; Course Registration Open
                </span>
              </div>

              {/* Oversized Kinetic Display Headline (100% SSR Visible, GPU Mask Reveal) */}
              <h1
                aria-label="One Unified Campus for Enrollment, Tuition & Academic Excellence."
                className="mt-6 font-display text-4xl font-bold leading-[1.06] tracking-[-0.03em] text-slate-900 dark:text-white sm:text-6xl lg:text-[4.25rem]"
              >
                <span aria-hidden="true" className="kinetic-mask">
                  <span className="kinetic-line">One Unified Campus for</span>
                </span>
                <span aria-hidden="true" className="kinetic-mask mt-1">
                  <span className="kinetic-line-delay-1">
                    Enrollment,{" "}
                    <span className="text-shimmer">
                      Tuition &amp; Academic Excellence.
                    </span>
                  </span>
                </span>
              </h1>

              {/* Authentic University Subtitle */}
              <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg">
                Experience how course registration, online tuition settlement,
                faculty rosters, and official academic records flow together
                seamlessly across every office on campus.
              </p>

              {/* Dual Tactile CTA Buttons */}
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
                <Link
                  href={user ? "/dashboard" : "/login"}
                  className="btn-modern glass-sweep inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-600 via-sky-600 to-emerald-600 px-6 py-3.5 text-sm font-semibold text-white shadow-[0_14px_34px_-10px_rgba(79,70,229,0.55)] hover:brightness-110 dark:from-indigo-500 dark:via-sky-500 dark:to-emerald-500 dark:shadow-[0_14px_34px_-10px_rgba(99,102,241,0.7)]"
                >
                  <span>Access Campus Portal</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#simulator"
                  className="btn-modern inline-flex items-center gap-2 rounded-full border border-slate-200/90 bg-white/85 px-6 py-3.5 text-sm font-semibold text-slate-800 shadow-sm hover:border-indigo-300 hover:bg-white dark:border-white/15 dark:bg-white/[0.06] dark:text-slate-100 dark:hover:border-indigo-400/40 dark:hover:bg-white/[0.11]"
                >
                  <span>Try Live Enrollment</span>
                  <ArrowDown className="h-4 w-4 text-indigo-600 dark:text-sky-300" />
                </a>
              </div>
            </div>

            {/* Interactive Flow Stage Centerpiece */}
            <div
              id="simulator"
              className="mx-auto mt-12 scroll-mt-24 sm:mt-14"
            >
              <InteractiveFlowStage />
            </div>
          </div>
        </section>

        {/* Campus Modules Section */}
        <section
          id="campus"
          className="relative scroll-mt-24 border-t border-slate-200/80 py-20 dark:border-white/[0.06] sm:py-24"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mb-12 flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <div className="max-w-2xl">
                <span className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-sky-50 px-3.5 py-1 text-xs font-semibold text-sky-700 dark:border-sky-400/25 dark:bg-sky-500/10 dark:text-sky-200">
                  <ShieldCheck className="h-3.5 w-3.5 text-sky-600 dark:text-sky-300" />
                  Campus Modules &amp; Safeguards
                </span>
                <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
                  Designed for every office on campus.
                </h2>
              </div>
              <p className="max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Preview role-based campus access, live Fall 2026 course seat
                availability, private student academic records, and our
                connected university offices.
              </p>
            </div>

            <SpotlightBento />
          </div>
        </section>

        {/* Academic Faculties & Services Ribbon (WCAG 2.2.2 Pausable) */}
        <section
          id="faculties"
          aria-label="Academic faculties and campus services"
          className="relative scroll-mt-24 border-y border-slate-200/80 bg-white/60 py-12 dark:border-white/[0.07] dark:bg-[#080d22]/80"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 dark:bg-indigo-400" />
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-slate-600 dark:text-slate-300">
                  Academic Faculties &amp; University Services
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMarqueePaused((prev) => !prev)}
                aria-pressed={marqueePaused}
                aria-label={
                  marqueePaused
                    ? "Resume scrolling faculties ribbon"
                    : "Pause scrolling faculties ribbon"
                }
                className="btn-modern inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/60 hover:text-slate-900 dark:border-white/15 dark:bg-white/[0.06] dark:text-slate-200 dark:hover:border-indigo-400/40 dark:hover:bg-white/[0.12] dark:hover:text-white"
              >
                {marqueePaused ? (
                  <>
                    <Play className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-300" />
                    <span>Play Ribbon</span>
                  </>
                ) : (
                  <>
                    <Pause className="h-3.5 w-3.5 text-indigo-600 dark:text-sky-300" />
                    <span>Pause Ribbon</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="marquee-viewport mx-auto max-w-7xl px-2">
            <div
              className={`marquee-track gap-3 ${
                marqueePaused ? "marquee-paused" : ""
              }`}
            >
              {/* Primary Accessible Group */}
              <div className="flex shrink-0 items-center gap-3 pr-3">
                {FACULTIES_AND_SERVICES.map((badge) => {
                  const Icon = badge.icon;
                  return (
                    <div
                      key={badge.label}
                      className="inline-flex items-center gap-2.5 rounded-full border border-slate-200/90 bg-white/95 px-4 py-2.5 text-xs font-semibold text-slate-800 shadow-sm dark:border-white/12 dark:bg-[#0d1430]/90 dark:text-slate-100 dark:shadow-inner"
                    >
                      <Icon className={`h-4 w-4 shrink-0 ${badge.accent}`} />
                      <span className="whitespace-nowrap">{badge.label}</span>
                    </div>
                  );
                })}
              </div>

              {/* Seamless Loop Clone (Hidden from Screen Readers & Reduced Motion) */}
              <div
                aria-hidden="true"
                className="marquee-duplicate flex shrink-0 items-center gap-3 pr-3"
              >
                {FACULTIES_AND_SERVICES.map((badge) => {
                  const Icon = badge.icon;
                  return (
                    <div
                      key={`dup-${badge.label}`}
                      className="inline-flex items-center gap-2.5 rounded-full border border-slate-200/90 bg-white/95 px-4 py-2.5 text-xs font-semibold text-slate-800 shadow-sm dark:border-white/12 dark:bg-[#0d1430]/90 dark:text-slate-100 dark:shadow-inner"
                    >
                      <Icon className={`h-4 w-4 shrink-0 ${badge.accent}`} />
                      <span className="whitespace-nowrap">{badge.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Campus Portals Quick-Launch Finale */}
        <section id="portals" className="relative scroll-mt-24 py-20 sm:py-28">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="portal-glow rounded-[1.75rem] p-6 sm:p-10 lg:p-12">
              <div className="relative z-10 mx-auto max-w-2xl text-center">
                <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700 dark:border-indigo-400/30 dark:bg-indigo-500/15 dark:text-indigo-200">
                  <Sparkles className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-300" />
                  Sample Portals · Fall 2026
                </span>
                <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
                  Step directly into any campus portal.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
                  Select a Student, Faculty, or Registrar sample portal below to
                  open the sign-in screen with campus credentials ready to
                  explore in one click.
                </p>
              </div>

              {/* 3 Tactile Campus Portal Launch Cards */}
              <div className="relative z-10 mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
                {CAMPUS_PORTALS.map((portal) => {
                  const Icon = portal.icon;
                  return (
                    <Link
                      key={portal.key}
                      href={portal.href}
                      onPointerMove={handleCardPointerMove}
                      className="spotlight-card group flex flex-col justify-between rounded-2xl p-6 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                    >
                      <div className="relative z-10">
                        <div className="flex items-center justify-between gap-3">
                          <div
                            className={`flex h-11 w-11 items-center justify-center rounded-xl border bg-gradient-to-br ${portal.iconBg}`}
                          >
                            <Icon className="h-5 w-5" />
                          </div>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider ${portal.badgeStyle}`}
                          >
                            {portal.roleTag}
                          </span>
                        </div>

                        <h3 className="mt-5 font-display text-lg font-bold text-slate-900 dark:text-white">
                          {portal.title}
                        </h3>
                        <p className="mt-1 font-mono text-xs text-slate-500 dark:text-slate-400">
                          {portal.email}
                        </p>
                        <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                          {portal.summary}
                        </p>

                        <ul className="mt-4 space-y-1.5">
                          {portal.perks.map((perk) => (
                            <li
                              key={perk}
                              className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                              <span>{perk}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div
                        className={`relative z-10 mt-6 inline-flex items-center gap-1.5 border-t border-slate-200/80 pt-4 text-xs font-semibold transition-colors dark:border-white/10 ${portal.ctaAccent}`}
                      >
                        <span>{portal.ctaLabel}</span>
                        <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                      </div>
                    </Link>
                  );
                })}
              </div>

              {/* Secondary Admissions Registration Option */}
              <div className="relative z-10 mt-8 flex flex-wrap items-center justify-center gap-3 text-center text-xs text-slate-600 dark:text-slate-400">
                <span>Incoming student looking to set up a new profile?</span>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1 font-semibold text-indigo-600 transition-colors hover:text-indigo-500 dark:text-sky-300 dark:hover:text-sky-200"
                >
                  <span>Create a student account</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Clean University Footer */}
      <footer className="border-t border-slate-200/80 bg-white/80 dark:border-white/10 dark:bg-[#040714]/90">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-xs text-slate-600 dark:text-slate-400 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-sky-500 text-white">
              <GraduationCap className="h-3.5 w-3.5" />
            </div>
            <span className="font-display font-semibold text-slate-900 dark:text-white">
              ScholarOS
            </span>
            <span className="text-slate-400 dark:text-slate-500">·</span>
            <span>University Student Management System</span>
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
              Admissions
            </Link>
            <Link
              href="/dashboard"
              className="transition-colors hover:text-slate-900 dark:hover:text-white"
            >
              Campus Portal
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
