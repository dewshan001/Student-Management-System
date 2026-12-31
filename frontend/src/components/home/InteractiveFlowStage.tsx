"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, m } from "motion/react";
import {
  ArrowRight,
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
  Zap,
} from "lucide-react";
import {
  EASE_OUT_EXPO,
  SPRING_SNAPPY,
} from "@/components/ui/MotionPrimitives";

interface DemoCourse {
  code: string;
  title: string;
  fee: number;
  credits: number;
  receipt: string;
}

type StageRole = "STUDENT" | "INSTRUCTOR" | "ADMIN";

interface RoleCapability {
  role: StageRole;
  label: string;
  demoParam: "student" | "instructor" | "admin";
  accent: string;
  can: string[];
  cannot: string[];
}

const DEMO_COURSES: DemoCourse[] = [
  {
    code: "CS204",
    title: "Data Structures & Algorithms",
    fee: 320,
    credits: 4,
    receipt: "PAY-2026-9A4F",
  },
  {
    code: "DS210",
    title: "Applied Data Science",
    fee: 280,
    credits: 3,
    receipt: "PAY-2026-7C2E",
  },
  {
    code: "AI405",
    title: "Machine Learning Systems",
    fee: 400,
    credits: 4,
    receipt: "PAY-2026-4D8B",
  },
];

const ROLE_CAPABILITIES: RoleCapability[] = [
  {
    role: "STUDENT",
    label: "Student",
    demoParam: "student",
    accent: "from-emerald-500 to-teal-500",
    can: ["Self-enroll via atomic checkout", "View own GPA, credits & receipts"],
    cannot: ["View /students directory", "Access /users RBAC panel"],
  },
  {
    role: "INSTRUCTOR",
    label: "Instructor",
    demoParam: "instructor",
    accent: "from-amber-500 to-orange-500",
    can: ["View enrolled roster in assigned courses", "Update grades & seat telemetry"],
    cannot: ["See other faculty rosters", "Modify user roles or system fees"],
  },
  {
    role: "ADMIN",
    label: "Admin",
    demoParam: "admin",
    accent: "from-indigo-500 to-violet-500",
    can: ["Audit full tuition ledger & KPIs", "Manage students, courses & RBAC roles"],
    cannot: ["Bypass self-lockout guard", "Alter immutable receipt hashes"],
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
        ? "bg-emerald-300"
        : idx % 3 === 1
          ? "bg-sky-300"
          : "bg-indigo-300",
    size: idx % 2 === 0 ? "h-1.5 w-1.5" : "h-1 w-1",
  };
});

const INITIAL_ROSTER_COUNT = 4;
const INITIAL_REVENUE = 3650;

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

  const [selectedCode, setSelectedCode] = useState<string>(DEMO_COURSES[0].code);
  const [enrolledCodes, setEnrolledCodes] = useState<string[]>([]);
  const [phase, setPhase] = useState<"idle" | "processing" | "success">("idle");
  const [lastReceipt, setLastReceipt] = useState<string>("PAY-2026-SEED02");
  const [lastCourse, setLastCourse] = useState<DemoCourse | null>(null);
  const [burstKey, setBurstKey] = useState<number>(0);
  const [showBurst, setShowBurst] = useState<boolean>(false);
  const [activeRole, setActiveRole] = useState<StageRole>("STUDENT");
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

  const allEnrolled = enrolledCodes.length === DEMO_COURSES.length;
  const selectedCourse =
    DEMO_COURSES.find((c) => c.code === selectedCode) ?? DEMO_COURSES[0];
  const isSelectedAlreadyEnrolled = enrolledCodes.includes(selectedCourse.code);

  const rosterCount = INITIAL_ROSTER_COUNT + enrolledCodes.length;
  const totalRevenue =
    INITIAL_REVENUE +
    enrolledCodes.reduce((sum, code) => {
      const match = DEMO_COURSES.find((c) => c.code === code);
      return sum + (match ? match.fee : 0);
    }, 0);

  const activeRoleData =
    ROLE_CAPABILITIES.find((r) => r.role === activeRole) ?? ROLE_CAPABILITIES[0];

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
        const nextOpen = DEMO_COURSES.find((c) => !next.includes(c.code));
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

  const handleResetDemo = () => {
    if (processTimerRef.current !== null) {
      window.clearTimeout(processTimerRef.current);
      processTimerRef.current = null;
    }
    if (burstTimerRef.current !== null) {
      window.clearTimeout(burstTimerRef.current);
      burstTimerRef.current = null;
    }
    setEnrolledCodes([]);
    setSelectedCode(DEMO_COURSES[0].code);
    setPhase("idle");
    setLastReceipt("PAY-2026-SEED02");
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
      className="relative overflow-hidden rounded-[28px] border border-white/15 bg-slate-950/75 p-5 text-white shadow-[0_28px_80px_-20px_rgba(2,6,23,0.8),inset_0_1px_0_rgba(255,255,255,0.22)] backdrop-blur-md sm:p-6"
    >
      {/* Cursor radial specular highlight (compositor opacity only) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: "var(--spot-opacity)",
          background:
            "radial-gradient(460px circle at var(--sx) var(--sy), rgba(129, 140, 248, 0.22), rgba(56, 189, 248, 0.08) 38%, transparent 70%)",
        }}
      />

      {/* Top Command Stage Header */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500/90 to-sky-500/90 shadow-md shadow-indigo-500/30">
            <Zap className="h-4 w-4 text-white" />
          </div>
          <div>
            <p className="font-display text-xs font-bold uppercase tracking-wider text-indigo-200">
              Academic Command Stage
            </p>
            <p className="text-[11px] text-slate-400">
              Interactive Atomic Pay &amp; Enroll Simulator
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-200">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
            <span>{enrolledCodes.length}/3 Enrolled</span>
          </span>
          {enrolledCodes.length > 0 && (
            <button
              type="button"
              onClick={handleResetDemo}
              className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-slate-200 transition-colors hover:bg-white/15"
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
              <stop offset="0%" stopColor="#818cf8" stopOpacity="0.9" />
              <stop offset="50%" stopColor="#38bdf8" stopOpacity="1" />
              <stop offset="100%" stopColor="#34d399" stopOpacity="0.95" />
            </linearGradient>
          </defs>

          {/* Left -> Center Hub */}
          <path
            id={leftPathId}
            d="M 278 160 C 318 160, 326 160, 366 160"
            fill="none"
            stroke={`url(#${gradBeamId})`}
            strokeWidth={isEnergized ? 3 : 1.75}
            strokeOpacity={isEnergized ? 0.95 : 0.45}
            className="transition-all duration-300"
          />

          {/* Center Hub -> Right Top (Instructor) */}
          <path
            id={topPathId}
            d="M 534 148 C 578 148, 584 82, 628 82"
            fill="none"
            stroke={`url(#${gradBeamId})`}
            strokeWidth={isEnergized ? 3 : 1.75}
            strokeOpacity={isEnergized ? 0.95 : 0.45}
            className="transition-all duration-300"
          />

          {/* Center Hub -> Right Bottom (Admin Ledger) */}
          <path
            id={bottomPathId}
            d="M 534 172 C 578 172, 584 238, 628 238"
            fill="none"
            stroke={`url(#${gradBeamId})`}
            strokeWidth={isEnergized ? 3 : 1.75}
            strokeOpacity={isEnergized ? 0.95 : 0.45}
            className="transition-all duration-300"
          />

          {/* Traveling Light Pulses (gated off under prefers-reduced-motion) */}
          {!reducedMotion && (
            <>
              <circle r={isEnergized ? 4.5 : 3} fill="#38bdf8">
                <animateMotion
                  dur={isEnergized ? "0.7s" : "2.4s"}
                  repeatCount="indefinite"
                >
                  <mpath href={`#${leftPathId}`} />
                </animateMotion>
              </circle>
              <circle r={isEnergized ? 4.5 : 3} fill="#34d399">
                <animateMotion
                  dur={isEnergized ? "0.75s" : "2.6s"}
                  begin="0.4s"
                  repeatCount="indefinite"
                >
                  <mpath href={`#${topPathId}`} />
                </animateMotion>
              </circle>
              <circle r={isEnergized ? 4.5 : 3} fill="#a5b4fc">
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
          {/* LEFT NODE — Student (Amal Silva) */}
          <div className="relative rounded-2xl border border-white/12 bg-white/[0.04] p-4 lg:col-span-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
                  <GraduationCap className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-display text-xs font-bold text-white">
                    Amal Silva
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Student · STU-2026-001
                  </p>
                </div>
              </div>
              <span className="rounded-md border border-emerald-400/25 bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-200">
                STUDENT
              </span>
            </div>

            <div className="mt-3.5 space-y-2">
              {DEMO_COURSES.map((course) => {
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
                        ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-100"
                        : isSelected
                          ? "border-sky-400/60 bg-indigo-500/20 text-white shadow-[0_0_0_1px_rgba(56,189,248,0.25)]"
                          : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/20 hover:bg-white/[0.07]"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[11px] font-bold text-sky-300">
                          {course.code}
                        </span>
                        <span className="truncate text-[11px] font-medium">
                          {course.title}
                        </span>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <span className="font-mono text-xs font-bold text-white">
                        ${course.fee}
                      </span>
                      {isEnrolled && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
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
                  onClick={handleResetDemo}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-400/40 bg-indigo-500/20 px-3.5 py-2.5 text-xs font-semibold text-indigo-100 transition-colors hover:bg-indigo-500/30"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>All 3 Enrolled · Reset Demo</span>
                </m.button>
              ) : (
                <m.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  disabled={phase === "processing" || isSelectedAlreadyEnrolled}
                  onClick={handlePayAndEnroll}
                  className="glass-sweep flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 via-sky-500 to-emerald-500 px-3.5 py-2.5 text-xs font-bold text-white shadow-lg shadow-indigo-500/30 transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-65"
                >
                  {phase === "processing" ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Authorizing ${selectedCourse.fee}...</span>
                    </>
                  ) : (
                    <>
                      <CreditCard className="h-3.5 w-3.5" />
                      <span>
                        Pay &amp; Enroll Now · ${selectedCourse.fee}
                      </span>
                    </>
                  )}
                </m.button>
              )}
            </div>
          </div>

          {/* CENTER HUB — Atomic Checkout & JWT Engine */}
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
                  ? "border-sky-400/70 bg-sky-500/15 shadow-[0_0_32px_rgba(56,189,248,0.35)]"
                  : phase === "success"
                    ? "border-emerald-400/50 bg-emerald-500/10 shadow-[0_0_28px_rgba(52,211,153,0.22)]"
                    : "border-indigo-400/35 bg-indigo-950/60"
              }`}
            >
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-sky-500 text-white shadow-lg shadow-indigo-500/30">
                {phase === "processing" ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : phase === "success" ? (
                  <Sparkles className="h-5 w-5" />
                ) : (
                  <ShieldCheck className="h-5 w-5" />
                )}
              </div>

              <p className="mt-2.5 font-display text-xs font-bold text-white">
                Atomic Checkout &amp; JWT Engine
              </p>
              <p className="mt-0.5 text-[11px] text-slate-300">
                Single PostgreSQL TX · Seat Lock
              </p>

              <div className="mt-3 rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2">
                <div className="flex items-center justify-between text-[10px] font-medium">
                  <span className="text-slate-400">Status</span>
                  <span
                    className={`font-mono font-semibold ${
                      phase === "processing"
                        ? "text-sky-300"
                        : phase === "success"
                          ? "text-emerald-300"
                          : "text-indigo-200"
                    }`}
                  >
                    {phase === "processing"
                      ? "TX · COMMITTING"
                      : phase === "success"
                        ? "201 Created · Atomic TX"
                        : "Ready · HS256 JWT"}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[10px]">
                  <span className="text-slate-400">Receipt</span>
                  <span className="font-mono font-bold text-white">
                    {lastReceipt}
                  </span>
                </div>
              </div>
            </m.div>
          </div>

          {/* RIGHT COLUMN — Instructor Top + Admin Ledger Bottom */}
          <div className="space-y-3.5 lg:col-span-4">
            {/* RIGHT TOP NODE — Instructor */}
            <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300">
                    <UserCheck className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="font-display text-xs font-bold text-white">
                      Dr. Nimal Fernando
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Instructor · My Students
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-slate-400">Enrolled</p>
                  <p className="font-display text-lg font-bold leading-none text-amber-300">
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
                      className="flex items-center justify-between gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1.5 text-[11px]"
                    >
                      <span className="truncate font-medium text-emerald-100">
                        + Amal Silva · {lastCourse.code}
                      </span>
                      <span className="shrink-0 rounded bg-emerald-400/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-200">
                        SYNCED
                      </span>
                    </m.div>
                  ) : (
                    <div
                      key="idle-roster"
                      className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-[11px] text-slate-400"
                    >
                      <span>Waiting for student checkout...</span>
                      <span className="font-mono text-[10px] text-slate-500">
                        LIVE
                      </span>
                    </div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* RIGHT BOTTOM NODE — Admin Ledger */}
            <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300">
                    <Landmark className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="font-display text-xs font-bold text-white">
                      Admin Ledger
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Total Tuition Revenue
                    </p>
                  </div>
                </div>
                <p className="font-display text-lg font-bold text-emerald-300">
                  ${totalRevenue.toLocaleString()}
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
                      className="flex items-center justify-between gap-2 rounded-xl border border-indigo-400/30 bg-indigo-500/15 px-2.5 py-1.5 text-[11px]"
                    >
                      <span className="flex items-center gap-1.5 font-mono text-indigo-100">
                        <Receipt className="h-3 w-3 text-sky-300" />
                        {lastCourse.receipt}
                      </span>
                      <span className="font-mono font-bold text-emerald-300">
                        +${lastCourse.fee}
                      </span>
                    </m.div>
                  ) : (
                    <div
                      key="idle-ledger"
                      className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-[11px] text-slate-400"
                    >
                      <span>Last settled: PAY-2026-SEED02</span>
                      <span className="font-mono text-[10px] text-emerald-300">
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

      {/* Bottom Interactive Role Switcher Pills + Direct Demo Links */}
      <div className="relative z-10 mt-5 border-t border-white/10 pt-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="tablist"
            aria-label="Inspect role permissions"
            className="inline-flex rounded-xl border border-white/10 bg-slate-900/80 p-1"
          >
            {ROLE_CAPABILITIES.map((item) => {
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
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {selected && (
                    <m.span
                      layoutId="stageRolePill"
                      transition={SPRING_SNAPPY}
                      className={`absolute inset-0 rounded-lg bg-gradient-to-r shadow-sm ${item.accent}`}
                    />
                  )}
                  <span className="relative z-10">{item.role}</span>
                </button>
              );
            })}
          </div>

          <Link
            href={`/login?demo=${activeRoleData.demoParam}`}
            className="btn-modern inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20"
          >
            <span>Try {activeRoleData.label} Demo</span>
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
            <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/[0.07] px-3 py-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                Allowed Scope
              </p>
              <ul className="mt-1 space-y-1">
                {activeRoleData.can.map((line) => (
                  <li
                    key={line}
                    className="flex items-center gap-1.5 text-[11px] text-slate-200"
                  >
                    <Check className="h-3 w-3 shrink-0 text-emerald-400" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-rose-400/20 bg-rose-500/[0.07] px-3 py-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-rose-300">
                Blocked by RBAC
              </p>
              <ul className="mt-1 space-y-1">
                {activeRoleData.cannot.map((line) => (
                  <li
                    key={line}
                    className="flex items-center gap-1.5 text-[11px] text-slate-300"
                  >
                    <Lock className="h-3 w-3 shrink-0 text-rose-400" />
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
