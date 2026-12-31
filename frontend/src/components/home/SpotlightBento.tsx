"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import {
  Activity,
  CheckCircle2,
  Database,
  Gauge,
  KeyRound,
  Lock,
  Shield,
  ShieldCheck,
  Table2,
  XCircle,
} from "lucide-react";
import {
  EASE_OUT_EXPO,
  SPRING_SNAPPY,
} from "@/components/ui/MotionPrimitives";

type TokenRole = "STUDENT" | "INSTRUCTOR" | "ADMIN";

interface JwtProfile {
  role: TokenRole;
  sub: string;
  exp: string;
  badgeClass: string;
  endpoints: {
    path: string;
    method: "GET" | "POST";
    allowed: boolean;
    note: string;
  }[];
}

const JWT_PROFILES: Record<TokenRole, JwtProfile> = {
  STUDENT: {
    role: "STUDENT",
    sub: "student@sms.edu",
    exp: "1778294400",
    badgeClass: "from-emerald-500 to-teal-500",
    endpoints: [
      {
        path: "/api/dashboard/student",
        method: "GET",
        allowed: true,
        note: "Own KPIs",
      },
      {
        path: "/api/students",
        method: "GET",
        allowed: false,
        note: "Privacy Lock",
      },
      {
        path: "/api/payments/pay-and-enroll",
        method: "POST",
        allowed: true,
        note: "Self Checkout",
      },
      {
        path: "/api/users",
        method: "GET",
        allowed: false,
        note: "Admin Only",
      },
    ],
  },
  INSTRUCTOR: {
    role: "INSTRUCTOR",
    sub: "instructor@sms.edu",
    exp: "1778294400",
    badgeClass: "from-amber-500 to-orange-500",
    endpoints: [
      {
        path: "/api/dashboard/student",
        method: "GET",
        allowed: false,
        note: "Student Only",
      },
      {
        path: "/api/students",
        method: "GET",
        allowed: true,
        note: "My Courses",
      },
      {
        path: "/api/payments/pay-and-enroll",
        method: "POST",
        allowed: false,
        note: "Student Only",
      },
      {
        path: "/api/users",
        method: "GET",
        allowed: false,
        note: "Admin Only",
      },
    ],
  },
  ADMIN: {
    role: "ADMIN",
    sub: "admin@sms.edu",
    exp: "1778294400",
    badgeClass: "from-indigo-500 to-violet-500",
    endpoints: [
      {
        path: "/api/dashboard/student",
        method: "GET",
        allowed: false,
        note: "Student Only",
      },
      {
        path: "/api/students",
        method: "GET",
        allowed: true,
        note: "All Students",
      },
      {
        path: "/api/payments/pay-and-enroll",
        method: "POST",
        allowed: false,
        note: "Student Only",
      },
      {
        path: "/api/users",
        method: "GET",
        allowed: true,
        note: "RBAC Control",
      },
    ],
  },
};

interface CapacityCourse {
  code: string;
  title: string;
  enrolled: number;
  capacity: number;
  fee: number;
  instructor: string;
  strokeFrom: string;
  strokeTo: string;
}

const CAPACITY_COURSES: CapacityCourse[] = [
  {
    code: "CS101",
    title: "Intro to Computer Science",
    enrolled: 24,
    capacity: 30,
    fee: 250,
    instructor: "Dr. Nimal Fernando",
    strokeFrom: "#818cf8",
    strokeTo: "#38bdf8",
  },
  {
    code: "SE301",
    title: "Enterprise Web Engineering",
    enrolled: 19,
    capacity: 25,
    fee: 350,
    instructor: "Dr. Nimal Fernando",
    strokeFrom: "#38bdf8",
    strokeTo: "#34d399",
  },
  {
    code: "AI405",
    title: "Machine Learning Systems",
    enrolled: 17,
    capacity: 20,
    fee: 400,
    instructor: "Dr. Kavindi Perera",
    strokeFrom: "#a78bfa",
    strokeTo: "#f472b6",
  },
];

type SchemaTableId =
  | "users"
  | "students"
  | "enrollments"
  | "courses"
  | "payments";

interface SchemaTableNode {
  id: SchemaTableId;
  label: string;
  pk: string;
  fk: string;
  accent: string;
  neighbors: SchemaTableId[];
}

const SCHEMA_TABLES: SchemaTableNode[] = [
  {
    id: "users",
    label: "users",
    pk: "id · role",
    fk: "email (UQ)",
    accent: "text-indigo-300 border-indigo-400/35 bg-indigo-500/15",
    neighbors: ["students"],
  },
  {
    id: "students",
    label: "students",
    pk: "id · gpa",
    fk: "user_id -> users",
    accent: "text-sky-300 border-sky-400/35 bg-sky-500/15",
    neighbors: ["users", "enrollments", "payments"],
  },
  {
    id: "enrollments",
    label: "enrollments",
    pk: "id · grade",
    fk: "student_id · course_id",
    accent: "text-emerald-300 border-emerald-400/35 bg-emerald-500/15",
    neighbors: ["students", "courses", "payments"],
  },
  {
    id: "courses",
    label: "courses",
    pk: "id · fee",
    fk: "instructor_id",
    accent: "text-violet-300 border-violet-400/35 bg-violet-500/15",
    neighbors: ["enrollments"],
  },
  {
    id: "payments",
    label: "payments",
    pk: "id · ref",
    fk: "student_id · course_id",
    accent: "text-amber-300 border-amber-400/35 bg-amber-500/15",
    neighbors: ["students", "enrollments"],
  },
];

function SpotlightCard({
  className = "",
  spotlightColor = "rgba(99, 102, 241, 0.22)",
  children,
}: {
  className?: string;
  spotlightColor?: string;
  children: React.ReactNode;
}) {
  const cardRef = useRef<HTMLDivElement | null>(null);

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "touch") return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${(event.clientX - rect.left).toFixed(1)}px`);
    el.style.setProperty("--my", `${(event.clientY - rect.top).toFixed(1)}px`);
  };

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      style={
        {
          "--mx": "50%",
          "--my": "25%",
        } as React.CSSProperties
      }
      className={`group relative overflow-hidden rounded-3xl border border-white/12 bg-slate-950/80 p-6 text-white shadow-[0_24px_64px_-22px_rgba(2,6,23,0.75),inset_0_1px_0_rgba(255,255,255,0.18)] backdrop-blur-md transition-colors duration-200 hover:border-white/25 ${className}`.trim()}
    >
      {/* 60fps Compositor-Only Mouse Spotlight Overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background: `radial-gradient(380px circle at var(--mx) var(--my), ${spotlightColor}, transparent 72%)`,
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}

export function SpotlightBento() {
  const rawUid = useId().replace(/:/g, "");
  const ringGradId = `cap-ring-${rawUid}`;
  const schemaPath1 = `schema-p1-${rawUid}`;
  const schemaPath2 = `schema-p2-${rawUid}`;
  const schemaPath3 = `schema-p3-${rawUid}`;
  const schemaPath4 = `schema-p4-${rawUid}`;

  const [jwtRole, setJwtRole] = useState<TokenRole>("STUDENT");
  const [courseIdx, setCourseIdx] = useState<number>(0);
  const [cyclePaused, setCyclePaused] = useState<boolean>(false);
  const [activeTable, setActiveTable] = useState<SchemaTableId | null>(null);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (reducedMotion || cyclePaused) return;
    const interval = window.setInterval(() => {
      setCourseIdx((prev) => (prev + 1) % CAPACITY_COURSES.length);
    }, 3600);
    return () => window.clearInterval(interval);
  }, [reducedMotion, cyclePaused]);

  const currentJwt = JWT_PROFILES[jwtRole];
  const currentCourse = CAPACITY_COURSES[courseIdx];

  const ringRadius = 56;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const fillPct = Math.round(
    (currentCourse.enrolled / currentCourse.capacity) * 100
  );
  const dashOffset = ringCircumference * (1 - fillPct / 100);
  const seatsLeft = currentCourse.capacity - currentCourse.enrolled;

  const isTableHighlighted = (id: SchemaTableId): boolean => {
    if (!activeTable) return true;
    if (activeTable === id) return true;
    const node = SCHEMA_TABLES.find((t) => t.id === activeTable);
    return node ? node.neighbors.includes(id) : false;
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* CARD 1 (7 cols) — Interactive Live JWT & RBAC Packet Inspector */}
      <SpotlightCard
        className="lg:col-span-7"
        spotlightColor="rgba(99, 102, 241, 0.24)"
      >
        <div className="flex h-full flex-col justify-between gap-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-200">
                <KeyRound className="h-3 w-3" />
                <span>HS256 Stateless Auth</span>
              </div>
              <h3 className="mt-2.5 font-display text-lg font-bold text-white">
                Live JWT &amp; RBAC Packet Inspector
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Inspect decoded token claims and watch Spring Security evaluate
                endpoint access in real time.
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Select JWT role token"
              className="inline-flex rounded-xl border border-white/10 bg-slate-900/90 p-1"
            >
              {(["STUDENT", "INSTRUCTOR", "ADMIN"] as TokenRole[]).map(
                (role) => {
                  const selected = jwtRole === role;
                  return (
                    <button
                      key={role}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setJwtRole(role)}
                      className={`relative rounded-lg px-2.5 py-1 text-[10px] font-bold tracking-wider transition-colors ${
                        selected
                          ? "text-white"
                          : "text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {selected && (
                        <m.span
                          layoutId="jwtInspectorRole"
                          transition={SPRING_SNAPPY}
                          className={`absolute inset-0 rounded-lg bg-gradient-to-r ${JWT_PROFILES[role].badgeClass}`}
                        />
                      )}
                      <span className="relative z-10">{role}</span>
                    </button>
                  );
                }
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
            {/* Decoded JWT Payload Block */}
            <div className="rounded-2xl border border-white/10 bg-slate-900/90 p-4 font-mono text-xs md:col-span-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-2 text-[10px] text-slate-400">
                <span>PAYLOAD · DECODED</span>
                <span className="text-emerald-300">VERIFIED</span>
              </div>
              <AnimatePresence mode="wait" initial={false}>
                <m.pre
                  key={currentJwt.role}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                  className="mt-3 space-y-1.5 overflow-x-auto text-[11px] leading-relaxed"
                >
                  <div className="text-slate-500">{"{"}</div>
                  <div className="pl-3">
                    <span className="text-sky-300">&quot;sub&quot;</span>
                    <span className="text-slate-400">: </span>
                    <span className="text-amber-200">
                      &quot;{currentJwt.sub}&quot;
                    </span>
                    <span className="text-slate-500">,</span>
                  </div>
                  <div className="pl-3">
                    <span className="text-sky-300">&quot;role&quot;</span>
                    <span className="text-slate-400">: </span>
                    <span className="text-emerald-300">
                      &quot;{currentJwt.role}&quot;
                    </span>
                    <span className="text-slate-500">,</span>
                  </div>
                  <div className="pl-3">
                    <span className="text-sky-300">&quot;exp&quot;</span>
                    <span className="text-slate-400">: </span>
                    <span className="text-indigo-300">{currentJwt.exp}</span>
                  </div>
                  <div className="text-slate-500">{"}"}</div>
                </m.pre>
              </AnimatePresence>
            </div>

            {/* Live Endpoint Access Pills */}
            <div className="space-y-2 md:col-span-7">
              {currentJwt.endpoints.map((ep) => (
                <div
                  key={ep.path}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 transition-colors duration-200 ${
                    ep.allowed
                      ? "border-emerald-400/25 bg-emerald-500/[0.08]"
                      : "border-rose-400/20 bg-rose-500/[0.06]"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[9px] font-bold text-slate-200">
                        {ep.method}
                      </span>
                      <code className="truncate font-mono text-[11px] text-slate-100">
                        {ep.path}
                      </code>
                    </div>
                  </div>
                  <AnimatePresence mode="wait" initial={false}>
                    <m.span
                      key={`${currentJwt.role}-${ep.path}`}
                      initial={{ opacity: 0, scale: 0.92 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.92 }}
                      transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                        ep.allowed
                          ? "bg-emerald-500/20 text-emerald-200"
                          : "bg-rose-500/20 text-rose-200"
                      }`}
                    >
                      {ep.allowed ? (
                        <CheckCircle2 className="h-3 w-3 text-emerald-300" />
                      ) : (
                        <XCircle className="h-3 w-3 text-rose-300" />
                      )}
                      <span>{ep.allowed ? "200 OK" : "403 Forbidden"}</span>
                    </m.span>
                  </AnimatePresence>
                </div>
              ))}
            </div>
          </div>
        </div>
      </SpotlightCard>

      {/* CARD 2 (5 cols) — Animated SVG Course Capacity Ring */}
      <SpotlightCard
        className="lg:col-span-5"
        spotlightColor="rgba(56, 189, 248, 0.24)"
      >
        <div
          className="flex h-full flex-col justify-between gap-4"
          onMouseEnter={() => setCyclePaused(true)}
          onMouseLeave={() => setCyclePaused(false)}
          onFocus={() => setCyclePaused(true)}
          onBlur={() => setCyclePaused(false)}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-sky-200">
                <Gauge className="h-3 w-3" />
                <span>Live Seat Telemetry</span>
              </div>
              <h3 className="mt-2.5 font-display text-lg font-bold text-white">
                Course Capacity Ring
              </h3>
            </div>
            <div className="flex gap-1">
              {CAPACITY_COURSES.map((course, idx) => (
                <button
                  key={course.code}
                  type="button"
                  onClick={() => {
                    setCourseIdx(idx);
                    setCyclePaused(true);
                  }}
                  className={`rounded-lg border px-2 py-1 font-mono text-[10px] font-bold transition-colors ${
                    idx === courseIdx
                      ? "border-sky-400/60 bg-sky-500/20 text-white"
                      : "border-white/10 bg-white/[0.04] text-slate-400 hover:text-white"
                  }`}
                >
                  {course.code}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-center gap-5 py-1">
            {/* Circular SVG Gauge */}
            <div className="relative flex h-36 w-36 shrink-0 items-center justify-center">
              <svg
                viewBox="0 0 140 140"
                className="h-full w-full -rotate-90"
                role="img"
                aria-label={`${currentCourse.code} seat utilization ${fillPct}%`}
              >
                <defs>
                  <linearGradient
                    id={ringGradId}
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="100%"
                  >
                    <stop offset="0%" stopColor={currentCourse.strokeFrom} />
                    <stop offset="100%" stopColor={currentCourse.strokeTo} />
                  </linearGradient>
                </defs>
                <circle
                  cx="70"
                  cy="70"
                  r={ringRadius}
                  fill="none"
                  stroke="rgba(255,255,255,0.1)"
                  strokeWidth="10"
                />
                <circle
                  cx="70"
                  cy="70"
                  r={ringRadius}
                  fill="none"
                  stroke={`url(#${ringGradId})`}
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={dashOffset}
                  style={{
                    transition: reducedMotion
                      ? "none"
                      : "stroke-dashoffset 650ms cubic-bezier(0.16, 1, 0.3, 1)",
                  }}
                />
              </svg>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-display text-2xl font-bold text-white">
                  {fillPct}%
                </span>
                <span className="font-mono text-[10px] text-slate-400">
                  {currentCourse.enrolled}/{currentCourse.capacity} seats
                </span>
              </div>
            </div>

            {/* Course Details */}
            <div className="min-w-0 flex-1 space-y-2">
              <p className="font-display text-sm font-bold text-white">
                {currentCourse.title}
              </p>
              <p className="text-[11px] text-slate-400">
                {currentCourse.instructor}
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="rounded-lg border border-emerald-400/30 bg-emerald-500/15 px-2 py-1 font-mono text-xs font-bold text-emerald-200">
                  ${currentCourse.fee}
                </span>
                <span className="rounded-lg border border-white/10 bg-white/[0.05] px-2 py-1 text-[11px] font-medium text-slate-200">
                  {seatsLeft} open
                </span>
              </div>
            </div>
          </div>
        </div>
      </SpotlightCard>

      {/* CARD 3 (5 cols) — Student Privacy Shield */}
      <SpotlightCard
        className="lg:col-span-5"
        spotlightColor="rgba(52, 211, 153, 0.22)"
      >
        <div className="flex h-full flex-col justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
              <ShieldCheck className="h-3 w-3" />
              <span>Row-Level Isolation</span>
            </div>
            <h3 className="mt-2.5 font-display text-lg font-bold text-white">
              Student Privacy Shield
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Every student request resolves strictly to the authenticated JWT
              subject — zero peer leakage.
            </p>
          </div>

          <div className="space-y-3">
            {/* Allowed Personal Scope */}
            <div className="rounded-2xl border border-emerald-400/25 bg-emerald-500/[0.07] p-3.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="flex items-center gap-1.5 font-semibold text-emerald-200">
                  <Shield className="h-3.5 w-3.5 text-emerald-400" />
                  Visible to Authenticated Student
                </span>
                <span className="font-mono text-[10px] text-emerald-300">
                  SCOPED
                </span>
              </div>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                {[
                  { label: "Own GPA", value: "3.78" },
                  { label: "Credits", value: "7 cr" },
                  { label: "Enrolled", value: "2 courses" },
                  { label: "Receipts", value: "PAY-2026" },
                ].map((metric) => (
                  <div
                    key={metric.label}
                    className="rounded-xl border border-white/10 bg-slate-950/60 px-2.5 py-2"
                  >
                    <p className="text-[10px] text-slate-400">{metric.label}</p>
                    <p className="mt-0.5 font-mono text-xs font-bold text-white">
                      {metric.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Locked Routes */}
            <div className="grid grid-cols-2 gap-2">
              {[
                { route: "/students", reason: "Peer records hidden" },
                { route: "/users", reason: "RBAC admin only" },
              ].map((locked) => (
                <div
                  key={locked.route}
                  className="flex items-center gap-2 rounded-xl border border-rose-400/25 bg-rose-500/[0.08] px-3 py-2"
                >
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-rose-500/20 text-rose-300">
                    <Lock className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-mono text-[11px] font-bold text-rose-200">
                      {locked.route}
                    </p>
                    <p className="truncate text-[10px] text-slate-400">
                      {locked.reason}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </SpotlightCard>

      {/* CARD 4 (7 cols) — 5-Table Supabase Relational Pulse */}
      <SpotlightCard
        className="lg:col-span-7"
        spotlightColor="rgba(167, 139, 250, 0.24)"
      >
        <div className="flex h-full flex-col justify-between gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/30 bg-violet-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-violet-200">
                <Database className="h-3 w-3" />
                <span>Supabase PostgreSQL Core</span>
              </div>
              <h3 className="mt-2.5 font-display text-lg font-bold text-white">
                5-Table Relational Pulse
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Normalized foreign-key integrity with single-query DTO
                projections and hoverable table relations.
              </p>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 font-mono text-[11px] font-bold text-emerald-200">
              <Activity className="h-3.5 w-3.5 text-emerald-300" />
              <span>-71% SQL round-trips · GZIP</span>
            </span>
          </div>

          {/* Interactive 5-Table Schema Diagram with Animated SVG Connector Pulses */}
          <div className="relative rounded-2xl border border-white/10 bg-slate-900/80 p-4">
            {/* Desktop SVG Relational Connector Lines */}
            <svg
              aria-hidden="true"
              viewBox="0 0 640 164"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 hidden h-full w-full sm:block"
            >
              {/* users <-> students */}
              <path
                id={schemaPath1}
                d="M 142 48 L 180 48"
                fill="none"
                stroke="#818cf8"
                strokeOpacity="0.55"
                strokeWidth="2"
              />
              {/* students <-> enrollments */}
              <path
                id={schemaPath2}
                d="M 304 48 L 340 48"
                fill="none"
                stroke="#38bdf8"
                strokeOpacity="0.55"
                strokeWidth="2"
              />
              {/* enrollments <-> courses */}
              <path
                id={schemaPath3}
                d="M 464 48 L 500 48"
                fill="none"
                stroke="#34d399"
                strokeOpacity="0.55"
                strokeWidth="2"
              />
              {/* students -> payments -> enrollments */}
              <path
                id={schemaPath4}
                d="M 242 84 C 242 126, 268 126, 322 126 C 378 126, 404 126, 404 84"
                fill="none"
                stroke="#fbbf24"
                strokeOpacity="0.5"
                strokeWidth="2"
                strokeDasharray="4 4"
              />

              {!reducedMotion && (
                <>
                  <circle r="3" fill="#a5b4fc">
                    <animateMotion dur="2s" repeatCount="indefinite">
                      <mpath href={`#${schemaPath1}`} />
                    </animateMotion>
                  </circle>
                  <circle r="3" fill="#38bdf8">
                    <animateMotion
                      dur="2.2s"
                      begin="0.4s"
                      repeatCount="indefinite"
                    >
                      <mpath href={`#${schemaPath2}`} />
                    </animateMotion>
                  </circle>
                  <circle r="3" fill="#34d399">
                    <animateMotion
                      dur="2.2s"
                      begin="0.8s"
                      repeatCount="indefinite"
                    >
                      <mpath href={`#${schemaPath3}`} />
                    </animateMotion>
                  </circle>
                  <circle r="2.8" fill="#fbbf24">
                    <animateMotion
                      dur="2.8s"
                      begin="0.2s"
                      repeatCount="indefinite"
                    >
                      <mpath href={`#${schemaPath4}`} />
                    </animateMotion>
                  </circle>
                </>
              )}
            </svg>

            {/* Top Row: users <-> students <-> enrollments <-> courses */}
            <div className="relative z-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {SCHEMA_TABLES.slice(0, 4).map((tbl) => {
                const highlighted = isTableHighlighted(tbl.id);
                return (
                  <button
                    key={tbl.id}
                    type="button"
                    onMouseEnter={() => setActiveTable(tbl.id)}
                    onMouseLeave={() => setActiveTable(null)}
                    onFocus={() => setActiveTable(tbl.id)}
                    onBlur={() => setActiveTable(null)}
                    className={`rounded-xl border p-2.5 text-left transition-all duration-200 ${tbl.accent} ${
                      highlighted ? "opacity-100 scale-100" : "opacity-40"
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <Table2 className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate font-mono text-xs font-bold text-white">
                        {tbl.label}
                      </span>
                    </div>
                    <p className="mt-1 truncate font-mono text-[10px] text-slate-300">
                      {tbl.pk}
                    </p>
                    <p className="truncate font-mono text-[9px] text-slate-400">
                      {tbl.fk}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Bottom Row: payments linked to students & enrollments */}
            <div className="relative z-10 mt-3 flex justify-center">
              {(() => {
                const paymentsNode = SCHEMA_TABLES[4];
                const highlighted = isTableHighlighted("payments");
                return (
                  <button
                    type="button"
                    onMouseEnter={() => setActiveTable("payments")}
                    onMouseLeave={() => setActiveTable(null)}
                    onFocus={() => setActiveTable("payments")}
                    onBlur={() => setActiveTable(null)}
                    className={`flex w-full max-w-xs items-center justify-between gap-3 rounded-xl border px-3.5 py-2 text-left transition-all duration-200 ${paymentsNode.accent} ${
                      highlighted ? "opacity-100" : "opacity-40"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-1.5">
                        <Table2 className="h-3.5 w-3.5 shrink-0" />
                        <span className="font-mono text-xs font-bold text-white">
                          payments
                        </span>
                      </div>
                      <p className="mt-0.5 font-mono text-[10px] text-slate-300">
                        {paymentsNode.fk}
                      </p>
                    </div>
                    <span className="rounded-md bg-slate-950/60 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-200">
                      PCI Last-4
                    </span>
                  </button>
                );
              })()}
            </div>
          </div>
        </div>
      </SpotlightCard>
    </div>
  );
}
