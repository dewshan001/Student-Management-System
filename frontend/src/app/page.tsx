"use client";

import React, { useCallback, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Cpu,
  CreditCard,
  Database,
  FileCode2,
  FlaskConical,
  GraduationCap,
  Layers,
  Lock,
  Pause,
  Play,
  ShieldCheck,
  Sparkles,
  Terminal,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ConstellationCanvas } from "@/components/home/ConstellationCanvas";
import { InteractiveFlowStage } from "@/components/home/InteractiveFlowStage";
import { SpotlightBento } from "@/components/home/SpotlightBento";

interface StackBadge {
  label: string;
  accent: string;
  icon: React.ComponentType<{ className?: string }>;
}

const STACK_BADGES: StackBadge[] = [
  { label: "Next.js 15 App Router", accent: "text-sky-300", icon: Layers },
  { label: "Spring Boot 3.4", accent: "text-emerald-300", icon: Cpu },
  { label: "Supabase PostgreSQL", accent: "text-teal-300", icon: Database },
  { label: "HS256 JWT", accent: "text-indigo-300", icon: Lock },
  { label: "3-Role RBAC", accent: "text-violet-300", icon: ShieldCheck },
  { label: "Atomic Pay & Enroll", accent: "text-amber-300", icon: CreditCard },
  { label: "Swagger OpenAPI", accent: "text-cyan-300", icon: FileCode2 },
  { label: "15 JUnit Tests", accent: "text-emerald-300", icon: FlaskConical },
  { label: "42 Postman Checks", accent: "text-rose-300", icon: Terminal },
];

interface RolePortalCard {
  key: "student" | "instructor" | "admin";
  title: string;
  roleTag: string;
  email: string;
  href: string;
  summary: string;
  perks: string[];
  icon: React.ComponentType<{ className?: string }>;
  iconBg: string;
  badgeStyle: string;
  ctaAccent: string;
}

const ROLE_PORTALS: RolePortalCard[] = [
  {
    key: "student",
    title: "Student Portal",
    roleTag: "STUDENT",
    email: "student@sms.edu",
    href: "/login?demo=student",
    summary:
      "Pay tuition, unlock verified receipts, and monitor credits & GPA with zero admin clutter.",
    perks: ["Atomic Pay & Enroll", "Private GPA & Receipts"],
    icon: GraduationCap,
    iconBg: "from-emerald-500/25 to-teal-500/20 text-emerald-300 border-emerald-400/30",
    badgeStyle: "border-emerald-400/30 bg-emerald-500/15 text-emerald-200",
    ctaAccent: "text-emerald-300 group-hover:text-emerald-200",
  },
  {
    key: "instructor",
    title: "Instructor Workspace",
    roleTag: "INSTRUCTOR",
    email: "instructor@sms.edu",
    href: "/login?demo=instructor",
    summary:
      "View only students enrolled in your assigned courses, manage rosters, and post grades live.",
    perks: ["Scoped My Students", "Live Course Grading"],
    icon: BookOpen,
    iconBg: "from-amber-500/25 to-orange-500/20 text-amber-300 border-amber-400/30",
    badgeStyle: "border-amber-400/30 bg-amber-500/15 text-amber-200",
    ctaAccent: "text-amber-300 group-hover:text-amber-200",
  },
  {
    key: "admin",
    title: "Admin Control Plane",
    roleTag: "ADMIN",
    email: "admin@sms.edu",
    href: "/login?demo=admin",
    summary:
      "Publish courses with tuition fees, audit every payment transaction, and govern RBAC access.",
    perks: ["System Revenue Ledger", "Full RBAC Governance"],
    icon: ShieldCheck,
    iconBg: "from-indigo-500/25 to-violet-500/20 text-indigo-300 border-indigo-400/30",
    badgeStyle: "border-indigo-400/30 bg-indigo-500/15 text-indigo-200",
    ctaAccent: "text-indigo-300 group-hover:text-indigo-200",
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
    <div className="home-obsidian min-h-screen bg-[#060918] text-white selection:bg-indigo-500/30 selection:text-indigo-100">
      {/* Floating Glass Capsule Navbar */}
      <header className="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-3 sm:px-6">
        <div className="capsule-nav pointer-events-auto flex w-full max-w-4xl items-center justify-between gap-3 rounded-full px-3 py-2 sm:px-4">
          {/* Glowing ScholarOS Mark */}
          <Link
            href="/"
            className="group flex shrink-0 items-center gap-2.5 rounded-full pr-2"
          >
            <div className="relative flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 via-sky-500 to-emerald-400 text-white shadow-[0_0_20px_rgba(99,102,241,0.55)] transition-transform duration-200 group-hover:scale-105">
              <GraduationCap className="h-4 w-4" />
            </div>
            <span className="font-display text-sm font-bold tracking-tight text-white">
              ScholarOS
            </span>
          </Link>

          {/* Compact Center Nav Links */}
          <nav
            aria-label="Homepage navigation"
            className="hidden items-center gap-1 text-xs font-medium text-slate-300 md:flex"
          >
            <a
              href="#simulator"
              className="rounded-full px-3 py-1.5 transition-colors hover:bg-white/[0.08] hover:text-white"
            >
              Live Simulator
            </a>
            <a
              href="#architecture"
              className="rounded-full px-3 py-1.5 transition-colors hover:bg-white/[0.08] hover:text-white"
            >
              Architecture
            </a>
            <a
              href="#stack"
              className="rounded-full px-3 py-1.5 transition-colors hover:bg-white/[0.08] hover:text-white"
            >
              Stack
            </a>
          </nav>

          {/* Smart Auth Actions */}
          <div className="flex shrink-0 items-center gap-2">
            {!loading && user ? (
              <>
                <div className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] py-1 pl-1.5 pr-3 sm:flex">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-sky-400 font-display text-[10px] font-bold text-white">
                    {getInitials(user.fullName)}
                  </span>
                  <span className="max-w-[110px] truncate text-xs font-medium text-slate-200">
                    {user.fullName.split(" ")[0]}
                  </span>
                  <span className="rounded-full bg-indigo-500/25 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-200">
                    {user.role}
                  </span>
                </div>
                <Link
                  href="/dashboard"
                  className="btn-modern glass-sweep inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-indigo-500 via-sky-500 to-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-white shadow-lg shadow-indigo-500/25 hover:brightness-110 sm:px-4"
                >
                  <span>Open Workspace</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="btn-modern rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/[0.12] hover:text-white"
                >
                  Sign In
                </Link>
                <Link
                  href="/login?demo=student"
                  className="btn-modern glass-sweep inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-indigo-500 via-sky-500 to-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-white shadow-lg shadow-indigo-500/30 hover:brightness-110 sm:px-4"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Launch Demo</span>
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

          {/* Subtle radial obsidian vignette for razor-sharp foreground contrast */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,transparent_25%,rgba(6,9,24,0.72)_78%,#060918_100%)]"
          />

          <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            {/* Centered Editorial Header */}
            <div className="mx-auto max-w-4xl text-center">
              {/* Luminous Eyebrow Badge */}
              <div className="inline-flex items-center gap-2.5 rounded-full border border-indigo-400/25 bg-[#0c1229]/85 px-4 py-1.5 text-xs font-medium text-indigo-100 shadow-[0_8px_28px_-10px_rgba(79,70,229,0.55)]">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75 motion-reduce:hidden" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.95)]" />
                </span>
                <span>
                  Live Full-Stack Academic OS · Spring Boot 3.4 + Supabase + Next.js 15
                </span>
              </div>

              {/* Oversized Kinetic Display Headline (100% SSR Visible, GPU Mask Reveal) */}
              <h1
                aria-label="One Living System for Enrollment, Payments & Clarity."
                className="mt-6 font-display text-4xl font-bold leading-[1.06] tracking-[-0.03em] text-white sm:text-6xl lg:text-[4.25rem]"
              >
                <span aria-hidden="true" className="kinetic-mask">
                  <span className="kinetic-line">One Living System for</span>
                </span>
                <span aria-hidden="true" className="kinetic-mask mt-1">
                  <span className="kinetic-line-delay-1">
                    Enrollment,{" "}
                    <span className="text-shimmer">
                      Payments &amp; Clarity.
                    </span>
                  </span>
                </span>
              </h1>

              {/* Concise Centered Subtitle */}
              <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
                Watch a single paid enrollment ripple across every role in real
                time — students unlock verified receipts, instructors receive
                scoped rosters instantly, and admins track live tuition revenue.
              </p>

              {/* Dual Tactile CTA Buttons */}
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
                <Link
                  href={user ? "/dashboard" : "/login"}
                  className="btn-modern glass-sweep inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-500 via-sky-500 to-emerald-500 px-6 py-3.5 text-sm font-semibold text-white shadow-[0_14px_34px_-10px_rgba(99,102,241,0.7)] hover:brightness-110"
                >
                  <span>Enter Live Workspace</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#simulator"
                  className="btn-modern inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-6 py-3.5 text-sm font-semibold text-slate-100 hover:border-indigo-400/40 hover:bg-white/[0.11]"
                >
                  <span>Watch Flow Below</span>
                  <ArrowDown className="h-4 w-4 text-sky-300" />
                </a>
              </div>
            </div>

            {/* Interactive Flow Stage Centerpiece (Above/Crossing the Fold) */}
            <div
              id="simulator"
              className="mx-auto mt-12 scroll-mt-24 sm:mt-14"
            >
              <InteractiveFlowStage />
            </div>
          </div>
        </section>

        {/* Asymmetric Spotlight Bento Section */}
        <section
          id="architecture"
          className="relative scroll-mt-24 border-t border-white/[0.06] py-20 sm:py-24"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mb-12 flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <div className="max-w-2xl">
                <span className="inline-flex items-center gap-2 rounded-full border border-sky-400/25 bg-sky-500/10 px-3.5 py-1 text-xs font-semibold text-sky-200">
                  <ShieldCheck className="h-3.5 w-3.5 text-sky-300" />
                  Live Architecture Telemetry
                </span>
                <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                  Engineered for strict role isolation &amp; atomic truth.
                </h2>
              </div>
              <p className="max-w-md text-sm leading-relaxed text-slate-400">
                Inspect signed HS256 JWT claims, server-verified seat gauges,
                zero-leak student privacy boundaries, and our 5-table Supabase
                PostgreSQL core.
              </p>
            </div>

            <SpotlightBento />
          </div>
        </section>

        {/* Pausable Tech & Capabilities Ribbon (WCAG 2.2.2) */}
        <section
          id="stack"
          aria-label="Technology stack and verification capabilities"
          className="relative scroll-mt-24 border-y border-white/[0.07] bg-[#080d22]/80 py-12"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-400" />
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-slate-300">
                  Production Stack &amp; Automated Verification
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMarqueePaused((prev) => !prev)}
                aria-pressed={marqueePaused}
                aria-label={
                  marqueePaused
                    ? "Resume scrolling stack ribbon"
                    : "Pause scrolling stack ribbon"
                }
                className="btn-modern inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-indigo-400/40 hover:bg-white/[0.12] hover:text-white"
              >
                {marqueePaused ? (
                  <>
                    <Play className="h-3.5 w-3.5 text-emerald-300" />
                    <span>Play Ribbon</span>
                  </>
                ) : (
                  <>
                    <Pause className="h-3.5 w-3.5 text-sky-300" />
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
                {STACK_BADGES.map((badge) => {
                  const Icon = badge.icon;
                  return (
                    <div
                      key={badge.label}
                      className="inline-flex items-center gap-2.5 rounded-full border border-white/12 bg-[#0d1430]/90 px-4 py-2.5 text-xs font-semibold text-slate-100 shadow-inner"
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
                {STACK_BADGES.map((badge) => {
                  const Icon = badge.icon;
                  return (
                    <div
                      key={`dup-${badge.label}`}
                      className="inline-flex items-center gap-2.5 rounded-full border border-white/12 bg-[#0d1430]/90 px-4 py-2.5 text-xs font-semibold text-slate-100 shadow-inner"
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

        {/* Role Quick-Launch Portal Finale */}
        <section className="relative py-20 sm:py-28">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="portal-glow rounded-[1.75rem] p-6 sm:p-10 lg:p-12">
              <div className="relative z-10 mx-auto max-w-2xl text-center">
                <span className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3.5 py-1 text-xs font-semibold text-indigo-200">
                  <Sparkles className="h-3.5 w-3.5 text-indigo-300" />
                  One-Click Role Sandbox
                </span>
                <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                  Step directly into any portal.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
                  Pick a role below to open the login screen with verified demo
                  credentials pre-filled — ready to explore in one click.
                </p>
              </div>

              {/* 3 Tactile Role Launch Cards */}
              <div className="relative z-10 mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
                {ROLE_PORTALS.map((portal) => {
                  const Icon = portal.icon;
                  return (
                    <Link
                      key={portal.key}
                      href={portal.href}
                      onPointerMove={handleCardPointerMove}
                      className="spotlight-card group flex flex-col justify-between rounded-2xl p-6 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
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

                        <h3 className="mt-5 font-display text-lg font-bold text-white">
                          {portal.title}
                        </h3>
                        <p className="mt-1 font-mono text-xs text-slate-400">
                          {portal.email}
                        </p>
                        <p className="mt-3 text-xs leading-relaxed text-slate-300">
                          {portal.summary}
                        </p>

                        <ul className="mt-4 space-y-1.5">
                          {portal.perks.map((perk) => (
                            <li
                              key={perk}
                              className="flex items-center gap-2 text-xs text-slate-300"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                              <span>{perk}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div
                        className={`relative z-10 mt-6 inline-flex items-center gap-1.5 border-t border-white/10 pt-4 text-xs font-semibold transition-colors ${portal.ctaAccent}`}
                      >
                        <span>Launch with pre-filled demo</span>
                        <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                      </div>
                    </Link>
                  );
                })}
              </div>

              {/* Secondary Registration Option */}
              <div className="relative z-10 mt-8 flex flex-wrap items-center justify-center gap-3 text-center text-xs text-slate-400">
                <span>Want a fresh student profile instead?</span>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1 font-semibold text-sky-300 transition-colors hover:text-sky-200"
                >
                  <span>Create a free account</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Minimal Dark-Glass Footer */}
      <footer className="border-t border-white/10 bg-[#040714]/90">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-xs text-slate-400 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-sky-500 text-white">
              <GraduationCap className="h-3.5 w-3.5" />
            </div>
            <span className="font-display font-semibold text-white">
              ScholarOS
            </span>
            <span className="text-slate-500">·</span>
            <span>Full-Stack Student Enrollment &amp; Management System</span>
          </div>

          <div className="flex items-center gap-5">
            <Link
              href="/login"
              className="transition-colors hover:text-white"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="transition-colors hover:text-white"
            >
              Register
            </Link>
            <Link
              href="/dashboard"
              className="transition-colors hover:text-white"
            >
              Workspace
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
