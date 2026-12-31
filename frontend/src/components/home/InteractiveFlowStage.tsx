"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, m } from "motion/react";
import {
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  CreditCard,
  GraduationCap,
  Landmark,
  Loader2,
  Lock,
  Receipt,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import {
  EASE_OUT_EXPO,
  SPRING_SNAPPY,
} from "@/components/ui/MotionPrimitives";

interface SemesterCourse {
  code: string;
  title: string;
  fee: number;
  credits: number;
  receipt: string;
}

type CampusRole = "STUDENT" | "FACULTY" | "REGISTRAR";

interface CampusRoleOverview {
  role: CampusRole;
  label: string;
  shortLabel: string;
  href: string;
  ctaLabel: string;
  accent: string;
  can: string[];
  protectedNotes: string[];
}

const FALL_COURSES: SemesterCourse[] = [
  {
    code: "CS204",
    title: "Data Structures & Algorithms",
    fee: 320,
    credits: 4,
    receipt: "REC-2026-9A4F",
  },
  {
    code: "DS210",
    title: "Database Systems",
    fee: 280,
    credits: 3,
    receipt: "REC-2026-7C2E",
  },
  {
    code: "AI405",
    title: "Applied Machine Learning",
    fee: 400,
    credits: 4,
    receipt: "REC-2026-4D8B",
  },
];

const CAMPUS_ROLES: CampusRoleOverview[] = [
  {
    role: "STUDENT",
    label: "Student Portal",
    shortLabel: "Student Portal",
    href: "/login?demo=student",
    ctaLabel: "Open Student Portal",
    accent: "from-emerald-500 to-teal-500",
    can: [
      "Enroll in open Fall 2026 courses and settle tuition online",
      "View personal class schedule, GPA, credits & official receipts",
    ],
    protectedNotes: [
      "Classmate academic profiles and grades stay strictly private",
      "Course fee schedules and campus directory remain restricted",
    ],
  },
  {
    role: "FACULTY",
    label: "Faculty Workspace",
    shortLabel: "Faculty Workspace",
    href: "/login?demo=instructor",
    ctaLabel: "Open Faculty Workspace",
    accent: "from-amber-500 to-orange-500",
    can: [
      "Review confirmed student rosters for assigned courses",
      "Record semester grades and monitor classroom seat availability",
    ],
    protectedNotes: [
      "Access is scoped strictly to students enrolled in your classes",
      "University tuition billing and campus account controls stay protected",
    ],
  },
  {
    role: "REGISTRAR",
    label: "Registrar & Admin",
    shortLabel: "Registrar & Admin",
    href: "/login?demo=admin",
    ctaLabel: "Open Registrar & Admin",
    accent: "from-indigo-500 to-violet-500",
    can: [
      "Publish course offerings, seat capacities & semester tuition fees",
      "Audit bursar receipts and oversee the university member directory",
    ],
    protectedNotes: [
      "Issued tuition receipts are preserved in permanent campus records",
      "Account safeguards prevent accidental administrative lockout",
    ],
  },
];

const SPARK_ANGLES = Array.from({ length: 12 }, (_, idx) => {
  const angle = (idx / 12) * Math.PI * 2;
  const distance = idx % 2 === 0 ? 54 : 38;
  return {
    id: idx,
    x: Math.round(Math.cos(angle) * distance),
    y: Math.round(Math.sin(angle) * distance),
    color:
      idx % 3 === 0
        ? "bg-emerald-400 dark:bg-emerald-300"
        : idx % 3 === 1
          ? "bg-sky-400 dark:bg-sky-300"
          : "bg-indigo-400 dark:bg-indigo-300",
    size: idx % 2 === 0 ? "h-1.5 w-1.5" : "h-1 w-1",
  };
});

const INITIAL_ROSTER_COUNT = 4;
const INITIAL_TUITION_COLLECTED = 3650;
const INITIAL_RECEIPT = "REC-2026-0148";

export function InteractiveFlowStage() {
  const rawUid = useId().replace(/:/g, "");
  const leftPathId = `flow-left-${rawUid}`;
  const topPathId = `flow-top-${rawUid}`;
  const bottomPathId = `flow-bottom-${rawUid}`;
  const gradBeamId = `flow-beam-${rawUid}`;

  const deckRef = useRef<HTMLDivElement | null>(null);
  const processTimerRef = useRef<number | null>(null);
  const burstTimerRef = useRef<number | null>(null);
  const rafTiltRef = useRef<number | null>(null);

  const [selectedCode, setSelectedCode] = useState<string>(FALL_COURSES[0].code);
  const [enrolledCodes, setEnrolledCodes] = useState<string[]>([]);
  const [phase, setPhase] = useState<"idle" | "processing" | "success">("idle");
  const [lastReceipt, setLastReceipt] = useState<string>(INITIAL_RECEIPT);
  const [lastCourse, setLastCourse] = useState<SemesterCourse | null>(null);
  const [burstKey, setBurstKey] = useState<number>(0);
  const [showBurst, setShowBurst] = useState<boolean>(false);
  const [activeRole, setActiveRole] = useState<CampusRole>("STUDENT");
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);
  const [coarsePointer, setCoarsePointer] = useState<boolean>(false);

  useEffect(() => {
    const motionMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pointerMq = window.matchMedia("(hover: none), (pointer: coarse)");

    const sync = () => {
      setReducedMotion(motionMq.matches);
      setCoarsePointer(pointerMq.matches);
    };
    sync();

    motionMq.addEventListener("change", sync);
    pointerMq.addEventListener("change", sync);

    return () => {
      motionMq.removeEventListener("change", sync);
      pointerMq.removeEventListener("change", sync);
      if (processTimerRef.current !== null) {
        window.clearTimeout(processTimerRef.current);
      }
      if (burstTimerRef.current !== null) {
        window.clearTimeout(burstTimerRef.current);
      }
      if (rafTiltRef.current !== null) {
        window.cancelAnimationFrame(rafTiltRef.current);
      }
    };
  }, []);

  const allEnrolled = enrolledCodes.length === FALL_COURSES.length;
  const selectedCourse =
    FALL_COURSES.find((c) => c.code === selectedCode) ?? FALL_COURSES[0];
  const isSelectedAlreadyEnrolled = enrolledCodes.includes(selectedCourse.code);

  const rosterCount = INITIAL_ROSTER_COUNT + enrolledCodes.length;
  const totalTuition =
    INITIAL_TUITION_COLLECTED +
    enrolledCodes.reduce((sum, code) => {
      const match = FALL_COURSES.find((c) => c.code === code);
      return sum + (match ? match.fee : 0);
    }, 0);

  const activeRoleData =
    CAMPUS_ROLES.find((r) => r.role === activeRole) ?? CAMPUS_ROLES[0];

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || coarsePointer || event.pointerType === "touch") return;
    const el = deckRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const px = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
    const rotateY = (px - 0.5) * 7; // ±3.5deg
    const rotateX = (0.5 - py) * 7; // ±3.5deg

    if (rafTiltRef.current !== null) {
      window.cancelAnimationFrame(rafTiltRef.current);
    }
    rafTiltRef.current = window.requestAnimationFrame(() => {
      el.style.setProperty("--sx", `${(px * 100).toFixed(1)}%`);
      el.style.setProperty("--sy", `${(py * 100).toFixed(1)}%`);
      el.style.setProperty("--spot-opacity", "1");
      el.style.transform = `perspective(1100px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
    });
  };

  const handlePointerLeave = () => {
    const el = deckRef.current;
    if (!el) return;
    if (rafTiltRef.current !== null) {
      window.cancelAnimationFrame(rafTiltRef.current);
      rafTiltRef.current = null;
    }
    el.style.setProperty("--spot-opacity", "0");
    el.style.transform = "perspective(1100px) rotateX(0deg) rotateY(0deg)";
  };

  const handlePayAndEnroll = () => {
    if (phase === "processing" || isSelectedAlreadyEnrolled) return;
    const targetCourse = selectedCourse;
    setPhase("processing");

    if (processTimerRef.current !== null) {
      window.clearTimeout(processTimerRef.current);
    }
    if (burstTimerRef.current !== null) {
      window.clearTimeout(burstTimerRef.current);
    }

    processTimerRef.current = window.setTimeout(() => {
      setEnrolledCodes((prev) => {
        const next = prev.includes(targetCourse.code)
          ? prev
          : [...prev, targetCourse.code];
        const nextOpen = FALL_COURSES.find((c) => !next.includes(c.code));
        if (nextOpen) {
          setSelectedCode(nextOpen.code);
        }
        return next;
      });
      setLastReceipt(targetCourse.receipt);
      setLastCourse(targetCourse);
      setPhase("success");

      if (!reducedMotion) {
        setBurstKey((k) => k + 1);
        setShowBurst(true);
        burstTimerRef.current = window.setTimeout(() => {
          setShowBurst(false);
        }, 720);
      }
    }, 450);
  };

  const handleResetPreview = () => {
    if (processTimerRef.current !== null) {
      window.clearTimeout(processTimerRef.current);
      processTimerRef.current = null;
    }
    if (burstTimerRef.current !== null) {
      window.clearTimeout(burstTimerRef.current);
      burstTimerRef.current = null;
    }
    setEnrolledCodes([]);
    setSelectedCode(FALL_COURSES[0].code);
    setPhase("idle");
    setLastReceipt(INITIAL_RECEIPT);
    setLastCourse(null);
    setShowBurst(false);
  };

  const isEnergized = phase === "processing" || showBurst;

  return (
    <div
      ref={deckRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={
        {
          "--sx": "50%",
          "--sy": "30%",
          "--spot-opacity": "0",
          transition: reducedMotion
            ? "none"
            : "transform 220ms cubic-bezier(0.16, 1, 0.3, 1)",
        } as React.CSSProperties
      }
      className="relative overflow-hidden rounded-[28px] border border-slate-200/90 bg-white/85 p-5 text-slate-900 shadow-[0_28px_72px_-24px_rgba(15,23,42,0.16),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-md transition-colors duration-300 [@media(prefers-reduced-transparency:reduce)]:bg-white [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none dark:border-white/15 dark:bg-slate-950/75 dark:text-white dark:shadow-[0_28px_80px_-20px_rgba(2,6,23,0.8),inset_0_1px_0_rgba(255,255,255,0.22)] dark:[@media(prefers-reduced-transparency:reduce)]:bg-slate-950 sm:p-6"
    >
      {/* Cursor radial specular highlight (compositor opacity only) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: "var(--spot-opacity)",
          background:
            "radial-gradient(460px circle at var(--sx) var(--sy), rgba(99, 102, 241, 0.16), rgba(56, 189, 248, 0.08) 38%, transparent 70%)",
        }}
      />

      {/* Top Live Registration Header */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4 dark:border-white/10">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-sky-500 shadow-md shadow-indigo-500/25 dark:from-indigo-500 dark:to-sky-500">
            <Building2 className="h-4 w-4 text-white" />
          </div>
          <div>
            <p className="font-display text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-200">
              LIVE REGISTRATION PREVIEW · FALL 2026 SEMESTER
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Select a course below to watch student enrollment update faculty rosters &amp; university tuition live
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-200">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.85)] dark:bg-emerald-400" />
            <span>{enrolledCodes.length}/3 Enrolled</span>
          </span>
          {enrolledCodes.length > 0 && (
            <button
              type="button"
              onClick={handleResetPreview}
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100/90 px-2.5 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:bg-slate-200/80 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/15"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Main 3-Column Connected Flow Graph */}
      <div className="relative z-10 mt-5">
        {/* Desktop SVG Curved Glowing Paths & Traveling Light Pulses */}
        <svg
          aria-hidden="true"
          viewBox="0 0 900 320"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 hidden h-full w-full lg:block"
        >
          <defs>
            <linearGradient id={gradBeamId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#6366f1" stopOpacity="0.9" />
              <stop offset="50%" stopColor="#0ea5e9" stopOpacity="1" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.95" />
            </linearGradient>
          </defs>

          {/* Left -> Center Hub */}
          <path
            id={leftPathId}
            d="M 278 160 C 318 160, 326 160, 366 160"
            fill="none"
            stroke={`url(#${gradBeamId})`}
            strokeWidth={isEnergized ? 3 : 1.75}
            strokeOpacity={isEnergized ? 0.95 : 0.48}
            className="transition-all duration-300"
          />

          {/* Center Hub -> Right Top (Faculty Roster) */}
          <path
            id={topPathId}
            d="M 534 148 C 578 148, 584 82, 628 82"
            fill="none"
            stroke={`url(#${gradBeamId})`}
            strokeWidth={isEnergized ? 3 : 1.75}
            strokeOpacity={isEnergized ? 0.95 : 0.48}
            className="transition-all duration-300"
          />

          {/* Center Hub -> Right Bottom (University Bursar) */}
          <path
            id={bottomPathId}
            d="M 534 172 C 578 172, 584 238, 628 238"
            fill="none"
            stroke={`url(#${gradBeamId})`}
            strokeWidth={isEnergized ? 3 : 1.75}
            strokeOpacity={isEnergized ? 0.95 : 0.48}
            className="transition-all duration-300"
          />

          {/* Traveling Light Pulses (gated off under prefers-reduced-motion) */}
          {!reducedMotion && (
            <>
              <circle r={isEnergized ? 4.5 : 3} fill="#0ea5e9">
                <animateMotion
                  dur={isEnergized ? "0.7s" : "2.4s"}
                  repeatCount="indefinite"
                >
                  <mpath href={`#${leftPathId}`} />
                </animateMotion>
              </circle>
              <circle r={isEnergized ? 4.5 : 3} fill="#10b981">
                <animateMotion
                  dur={isEnergized ? "0.75s" : "2.6s"}
                  begin="0.4s"
                  repeatCount="indefinite"
                >
                  <mpath href={`#${topPathId}`} />
                </animateMotion>
              </circle>
              <circle r={isEnergized ? 4.5 : 3} fill="#6366f1">
                <animateMotion
                  dur={isEnergized ? "0.75s" : "2.8s"}
                  begin="0.8s"
                  repeatCount="indefinite"
                >
                  <mpath href={`#${bottomPathId}`} />
                </animateMotion>
              </circle>
            </>
          )}
        </svg>

        <div className="grid grid-cols-1 items-center gap-4 lg:grid-cols-12 lg:gap-5">
          {/* LEFT NODE — Student Portal (Amal Silva) */}
          <div className="relative rounded-2xl border border-slate-200/90 bg-slate-50/85 p-4 dark:border-white/12 dark:bg-white/[0.04] lg:col-span-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                  <GraduationCap className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-display text-xs font-bold text-slate-900 dark:text-white">
                    Amal Silva
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Student Portal · ID STU-2026-001
                  </p>
                </div>
              </div>
              <span className="rounded-md border border-emerald-500/25 bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:border-emerald-400/25 dark:bg-emerald-500/15 dark:text-emerald-200">
                STUDENT
              </span>
            </div>

            <div className="mt-3.5 space-y-2">
              {FALL_COURSES.map((course) => {
                const isEnrolled = enrolledCodes.includes(course.code);
                const isSelected = selectedCourse.code === course.code && !allEnrolled;
                return (
                  <button
                    key={course.code}
                    type="button"
                    disabled={isEnrolled || phase === "processing"}
                    onClick={() => setSelectedCode(course.code)}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors ${
                      isEnrolled
                        ? "border-emerald-300 bg-emerald-50/90 text-emerald-900 dark:border-emerald-400/30 dark:bg-emerald-500/10 dark:text-emerald-100"
                        : isSelected
                          ? "border-indigo-500/70 bg-indigo-50/90 text-slate-900 shadow-[0_0_0_1px_rgba(99,102,241,0.22)] dark:border-sky-400/60 dark:bg-indigo-500/20 dark:text-white dark:shadow-[0_0_0_1px_rgba(56,189,248,0.25)]"
                          : "border-slate-200/85 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/40 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-300 dark:hover:border-white/20 dark:hover:bg-white/[0.07]"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[11px] font-bold text-indigo-700 dark:text-sky-300">
                          {course.code}
                        </span>
                        <span className="truncate text-[11px] font-semibold">
                          {course.title}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                        {course.credits} Credits · ${course.fee} Tuition
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                        ${course.fee}
                      </span>
                      {isEnrolled && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-3.5">
              {allEnrolled ? (
                <m.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={handleResetPreview}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-300 bg-indigo-50 px-3.5 py-2.5 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-100 dark:hover:bg-indigo-500/30"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>All 3 Enrolled · Reset Preview</span>
                </m.button>
              ) : (
                <m.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  disabled={phase === "processing" || isSelectedAlreadyEnrolled}
                  onClick={handlePayAndEnroll}
                  className="glass-sweep flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 via-sky-600 to-emerald-600 px-3.5 py-2.5 text-xs font-bold text-white shadow-lg shadow-indigo-500/25 transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-65 dark:from-indigo-500 dark:via-sky-500 dark:to-emerald-500 dark:shadow-indigo-500/30"
                >
                  {phase === "processing" ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Confirming Tuition (${selectedCourse.fee})...</span>
                    </>
                  ) : (
                    <>
                      <CreditCard className="h-3.5 w-3.5" />
                      <span>
                        Pay Tuition &amp; Enroll · ${selectedCourse.fee}
                      </span>
                    </>
                  )}
                </m.button>
              )}
            </div>
          </div>

          {/* CENTER HUB — Registrar & Tuition Office */}
          <div className="relative flex flex-col items-center justify-center lg:col-span-4">
            {/* Localized Celebratory Spark Burst (GPU transform + opacity only) */}
            <AnimatePresence initial={false}>
              {showBurst && (
                <div
                  key={burstKey}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 flex items-center justify-center"
                >
                  {SPARK_ANGLES.map((spark) => (
                    <m.span
                      key={spark.id}
                      initial={{ opacity: 1, scale: 0.4, x: 0, y: 0 }}
                      animate={{
                        opacity: 0,
                        scale: 1.25,
                        x: spark.x,
                        y: spark.y,
                      }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.65, ease: EASE_OUT_EXPO }}
                      className={`absolute rounded-full ${spark.size} ${spark.color} shadow-[0_0_8px_currentColor]`}
                    />
                  ))}
                </div>
              )}
            </AnimatePresence>

            <m.div
              animate={
                phase === "processing"
                  ? { scale: 1.04 }
                  : showBurst
                    ? { scale: 1.02 }
                    : { scale: 1 }
              }
              transition={SPRING_SNAPPY}
              className={`relative w-full rounded-2xl border p-4 text-center transition-colors duration-300 ${
                phase === "processing"
                  ? "border-sky-400 bg-sky-50/90 shadow-[0_0_30px_rgba(14,165,233,0.22)] dark:border-sky-400/70 dark:bg-sky-500/15 dark:shadow-[0_0_32px_rgba(56,189,248,0.35)]"
                  : phase === "success"
                    ? "border-emerald-400/80 bg-emerald-50/90 shadow-[0_0_26px_rgba(16,185,129,0.18)] dark:border-emerald-400/50 dark:bg-emerald-500/10 dark:shadow-[0_0_28px_rgba(52,211,153,0.22)]"
                    : "border-indigo-200/90 bg-indigo-50/70 dark:border-indigo-400/35 dark:bg-indigo-950/60"
              }`}
            >
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-sky-500 text-white shadow-lg shadow-indigo-500/25 dark:from-indigo-500 dark:to-sky-500">
                {phase === "processing" ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : phase === "success" ? (
                  <Sparkles className="h-5 w-5" />
                ) : (
                  <ShieldCheck className="h-5 w-5" />
                )}
              </div>

              <p className="mt-2.5 font-display text-xs font-bold text-slate-900 dark:text-white">
                Registrar &amp; Tuition Office
              </p>
              <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                Seat Verification · Tuition Settlement · Receipt
              </p>

              <div className="mt-3 rounded-xl border border-slate-200/80 bg-white/90 px-3 py-2 dark:border-white/10 dark:bg-slate-950/70">
                <div className="flex items-center justify-between text-[10px] font-medium">
                  <span className="text-slate-500 dark:text-slate-400">
                    Status
                  </span>
                  <span
                    className={`font-semibold ${
                      phase === "processing"
                        ? "text-sky-600 dark:text-sky-300"
                        : phase === "success"
                          ? "text-emerald-700 dark:text-emerald-300"
                          : "text-indigo-700 dark:text-indigo-200"
                    }`}
                  >
                    {phase === "processing"
                      ? "Verifying Seat & Payment..."
                      : phase === "success"
                        ? "Seat Confirmed · Paid"
                        : "Open · Fall 2026"}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[10px]">
                  <span className="text-slate-500 dark:text-slate-400">
                    Official Receipt
                  </span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {lastReceipt}
                  </span>
                </div>
              </div>
            </m.div>
          </div>

          {/* RIGHT COLUMN — Faculty Roster Top + University Bursar Bottom */}
          <div className="space-y-3.5 lg:col-span-4">
            {/* RIGHT TOP NODE — Faculty Roster */}
            <div className="rounded-2xl border border-slate-200/90 bg-slate-50/85 p-4 dark:border-white/12 dark:bg-white/[0.04]">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
                    <UserCheck className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="font-display text-xs font-bold text-slate-900 dark:text-white">
                      Dr. Nimal Fernando
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Faculty Roster · Fall 2026
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    Enrolled
                  </p>
                  <p className="font-display text-lg font-bold leading-none text-amber-600 dark:text-amber-300">
                    {rosterCount}
                  </p>
                </div>
              </div>

              <div className="mt-3 min-h-[34px]">
                <AnimatePresence mode="wait" initial={false}>
                  {lastCourse ? (
                    <m.div
                      key={lastCourse.code}
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -8 }}
                      transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                      className="flex items-center justify-between gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-[11px] dark:border-emerald-400/30 dark:bg-emerald-500/15"
                    >
                      <span className="truncate font-medium text-emerald-900 dark:text-emerald-100">
                        + Amal Silva · {lastCourse.code}
                      </span>
                      <span className="shrink-0 rounded bg-emerald-600/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:bg-emerald-400/20 dark:text-emerald-200">
                        PAID
                      </span>
                    </m.div>
                  ) : (
                    <div
                      key="idle-roster"
                      className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-white px-2.5 py-1.5 text-[11px] text-slate-500 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-400"
                    >
                      <span>Awaiting next student registration...</span>
                      <span className="font-mono text-[10px] text-slate-400 dark:text-slate-500">
                        LIVE
                      </span>
                    </div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* RIGHT BOTTOM NODE — University Bursar & Ledger */}
            <div className="rounded-2xl border border-slate-200/90 bg-slate-50/85 p-4 dark:border-white/12 dark:bg-white/[0.04]">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                    <Landmark className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="font-display text-xs font-bold text-slate-900 dark:text-white">
                      University Bursar &amp; Ledger
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Semester Tuition Collected
                    </p>
                  </div>
                </div>
                <p className="font-display text-lg font-bold text-emerald-600 dark:text-emerald-300">
                  ${totalTuition.toLocaleString()}
                </p>
              </div>

              <div className="mt-3 min-h-[34px]">
                <AnimatePresence mode="wait" initial={false}>
                  {lastCourse ? (
                    <m.div
                      key={lastCourse.receipt}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                      className="flex items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-[11px] dark:border-indigo-400/30 dark:bg-indigo-500/15"
                    >
                      <span className="flex items-center gap-1.5 font-mono text-indigo-800 dark:text-indigo-100">
                        <Receipt className="h-3 w-3 text-indigo-600 dark:text-sky-300" />
                        {lastCourse.receipt}
                      </span>
                      <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
                        +${lastCourse.fee}
                      </span>
                    </m.div>
                  ) : (
                    <div
                      key="idle-ledger"
                      className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-white px-2.5 py-1.5 text-[11px] text-slate-500 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-400"
                    >
                      <span>Verified receipt: {INITIAL_RECEIPT}</span>
                      <span className="font-mono text-[10px] font-semibold text-emerald-600 dark:text-emerald-300">
                        PAID
                      </span>
                    </div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Interactive Role Switcher Pills + Direct Campus Portal Links */}
      <div className="relative z-10 mt-5 border-t border-slate-200/80 pt-4 dark:border-white/10">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="tablist"
            aria-label="Explore campus portals by role"
            className="inline-flex flex-wrap rounded-xl border border-slate-200/90 bg-slate-100/90 p-1 dark:border-white/10 dark:bg-slate-900/80"
          >
            {CAMPUS_ROLES.map((item) => {
              const selected = item.role === activeRole;
              return (
                <button
                  key={item.role}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveRole(item.role)}
                  className={`relative rounded-lg px-3 py-1.5 text-[11px] font-bold tracking-wide transition-colors ${
                    selected
                      ? "text-white"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
                  }`}
                >
                  {selected && (
                    <m.span
                      layoutId="stageRolePill"
                      transition={SPRING_SNAPPY}
                      className={`absolute inset-0 rounded-lg bg-gradient-to-r shadow-sm ${item.accent}`}
                    />
                  )}
                  <span className="relative z-10">{item.shortLabel}</span>
                </button>
              );
            })}
          </div>

          <Link
            href={activeRoleData.href}
            className="btn-modern inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-600 dark:border-white/15 dark:bg-white/10 dark:text-white dark:hover:bg-white/20"
          >
            <span>{activeRoleData.ctaLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <m.div
            key={activeRoleData.role}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
            className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2"
          >
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/75 px-3 py-2 dark:border-emerald-400/20 dark:bg-emerald-500/[0.07]">
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                Portal Capabilities
              </p>
              <ul className="mt-1 space-y-1">
                {activeRoleData.can.map((line) => (
                  <li
                    key={line}
                    className="flex items-center gap-1.5 text-[11px] text-slate-700 dark:text-slate-200"
                  >
                    <Check className="h-3 w-3 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-100/75 px-3 py-2 dark:border-rose-400/20 dark:bg-rose-500/[0.07]">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-rose-300">
                Campus Privacy &amp; Safeguards
              </p>
              <ul className="mt-1 space-y-1">
                {activeRoleData.protectedNotes.map((line) => (
                  <li
                    key={line}
                    className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300"
                  >
                    <Lock className="h-3 w-3 shrink-0 text-slate-500 dark:text-rose-400" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          </m.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
