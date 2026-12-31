"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import {
  Activity,
  Award,
  BookOpen,
  Building2,
  CheckCircle2,
  CreditCard,
  FileText,
  Gauge,
  GraduationCap,
  IdCard,
  Lock,
  Shield,
  ShieldCheck,
  Users,
  XCircle,
} from "lucide-react";
import {
  EASE_OUT_EXPO,
  SPRING_SNAPPY,
} from "@/components/ui/MotionPrimitives";

type CampusAccessRole = "STUDENT" | "FACULTY" | "REGISTRAR";

interface CampusRoleProfile {
  role: CampusAccessRole;
  tabLabel: string;
  name: string;
  subtitle: string;
  campusId: string;
  department: string;
  badgeText: string;
  badgeClass: string;
  avatarBg: string;
  permissions: {
    feature: string;
    granted: boolean;
  }[];
}

const CAMPUS_ACCESS_PROFILES: Record<CampusAccessRole, CampusRoleProfile> = {
  STUDENT: {
    role: "STUDENT",
    tabLabel: "Student",
    name: "Amal Silva",
    subtitle: "B.Sc. Computer Science",
    campusId: "STU-2026-001",
    department: "Undergraduate · Fall 2026",
    badgeText: "STUDENT ID",
    badgeClass: "from-emerald-500 to-teal-500",
    avatarBg:
      "from-emerald-500 to-teal-500 text-white shadow-emerald-500/25",
    permissions: [
      { feature: "My Schedule & GPA", granted: true },
      { feature: "Online Tuition Checkout", granted: true },
      { feature: "Class Roster & Grading", granted: false },
      { feature: "Course Catalog & Fees", granted: false },
      { feature: "University User Directory", granted: false },
    ],
  },
  FACULTY: {
    role: "FACULTY",
    tabLabel: "Faculty",
    name: "Dr. Nimal Fernando",
    subtitle: "Senior Lecturer",
    campusId: "FAC-2019-042",
    department: "Dept. of Computer Science",
    badgeText: "FACULTY ID",
    badgeClass: "from-amber-500 to-orange-500",
    avatarBg: "from-amber-500 to-orange-500 text-white shadow-amber-500/25",
    permissions: [
      { feature: "My Schedule & GPA", granted: false },
      { feature: "Online Tuition Checkout", granted: false },
      { feature: "Class Roster & Grading", granted: true },
      { feature: "Course Catalog & Fees", granted: false },
      { feature: "University User Directory", granted: false },
    ],
  },
  REGISTRAR: {
    role: "REGISTRAR",
    tabLabel: "Registrar / Admin",
    name: "Office of the Registrar",
    subtitle: "University Admin",
    campusId: "REG-CAMPUS-01",
    department: "Academic Administration",
    badgeText: "REGISTRAR",
    badgeClass: "from-indigo-500 to-violet-500",
    avatarBg:
      "from-indigo-600 to-violet-600 text-white shadow-indigo-500/25",
    permissions: [
      { feature: "My Schedule & GPA", granted: false },
      { feature: "Online Tuition Checkout", granted: false },
      { feature: "Class Roster & Grading", granted: true },
      { feature: "Course Catalog & Fees", granted: true },
      { feature: "University User Directory", granted: true },
    ],
  },
};

interface CourseSeatOffering {
  code: string;
  title: string;
  enrolled: number;
  capacity: number;
  credits: number;
  tuition: number;
  instructor: string;
  strokeFrom: string;
  strokeTo: string;
}

const COURSE_OFFERINGS: CourseSeatOffering[] = [
  {
    code: "CS101",
    title: "Intro to Computer Science",
    enrolled: 24,
    capacity: 30,
    credits: 3,
    tuition: 250,
    instructor: "Dr. Nimal Fernando",
    strokeFrom: "#6366f1",
    strokeTo: "#0ea5e9",
  },
  {
    code: "SE301",
    title: "Enterprise Web Engineering",
    enrolled: 19,
    capacity: 25,
    credits: 4,
    tuition: 350,
    instructor: "Dr. Nimal Fernando",
    strokeFrom: "#0ea5e9",
    strokeTo: "#10b981",
  },
  {
    code: "AI405",
    title: "Applied Machine Learning",
    enrolled: 17,
    capacity: 20,
    credits: 4,
    tuition: 400,
    instructor: "Dr. Kavindi Perera",
    strokeFrom: "#8b5cf6",
    strokeTo: "#ec4899",
  },
];

type CampusOfficeId =
  | "admissions"
  | "catalog"
  | "bursar"
  | "gradebook"
  | "records";

interface CampusOfficeNode {
  id: CampusOfficeId;
  label: string;
  detail: string;
  subdetail: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
  neighbors: CampusOfficeId[];
}

const CAMPUS_OFFICES: CampusOfficeNode[] = [
  {
    id: "admissions",
    label: "Student Admissions",
    detail: "Profiles & IDs",
    subdetail: "Fall 2026 Intake",
    icon: Users,
    accent:
      "text-indigo-700 border-indigo-200 bg-indigo-50/90 dark:text-indigo-300 dark:border-indigo-400/35 dark:bg-indigo-500/15",
    neighbors: ["catalog", "bursar"],
  },
  {
    id: "catalog",
    label: "Course Catalog",
    detail: "Seats & Credits",
    subdetail: "Live Availability",
    icon: BookOpen,
    accent:
      "text-sky-700 border-sky-200 bg-sky-50/90 dark:text-sky-300 dark:border-sky-400/35 dark:bg-sky-500/15",
    neighbors: ["admissions", "gradebook", "bursar"],
  },
  {
    id: "gradebook",
    label: "Faculty Gradebook",
    detail: "Rosters & Grades",
    subdetail: "Course Assessments",
    icon: Award,
    accent:
      "text-emerald-700 border-emerald-200 bg-emerald-50/90 dark:text-emerald-300 dark:border-emerald-400/35 dark:bg-emerald-500/15",
    neighbors: ["catalog", "records", "bursar"],
  },
  {
    id: "records",
    label: "Academic Records",
    detail: "GPA & Transcripts",
    subdetail: "Verified Standing",
    icon: FileText,
    accent:
      "text-violet-700 border-violet-200 bg-violet-50/90 dark:text-violet-300 dark:border-violet-400/35 dark:bg-violet-500/15",
    neighbors: ["gradebook"],
  },
  {
    id: "bursar",
    label: "Tuition & Bursar",
    detail: "Payments & Official Receipts",
    subdetail: "Instant Fee Verification",
    icon: CreditCard,
    accent:
      "text-amber-700 border-amber-200 bg-amber-50/90 dark:text-amber-300 dark:border-amber-400/35 dark:bg-amber-500/15",
    neighbors: ["admissions", "catalog", "gradebook"],
  },
];

function SpotlightTile({
  className = "",
  spotlightColor = "rgba(99, 102, 241, 0.18)",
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
      className={`group relative overflow-hidden rounded-3xl border border-slate-200/90 bg-white/88 p-6 text-slate-900 shadow-[0_20px_56px_-24px_rgba(15,23,42,0.14),inset_0_1px_0_rgba(255,255,255,0.95)] transition-colors duration-200 hover:border-indigo-300/80 [@media(prefers-reduced-transparency:reduce)]:bg-white dark:border-white/12 dark:bg-slate-950/82 dark:text-white dark:shadow-[0_24px_64px_-22px_rgba(2,6,23,0.75),inset_0_1px_0_rgba(255,255,255,0.18)] dark:hover:border-white/25 dark:[@media(prefers-reduced-transparency:reduce)]:bg-slate-950 ${className}`.trim()}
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
  const ringGradId = `seat-ring-${rawUid}`;
  const ecoPath1 = `eco-p1-${rawUid}`;
  const ecoPath2 = `eco-p2-${rawUid}`;
  const ecoPath3 = `eco-p3-${rawUid}`;
  const ecoPath4 = `eco-p4-${rawUid}`;

  const [selectedRole, setSelectedRole] = useState<CampusAccessRole>("STUDENT");
  const [courseIdx, setCourseIdx] = useState<number>(0);
  const [cyclePaused, setCyclePaused] = useState<boolean>(false);
  const [activeOffice, setActiveOffice] = useState<CampusOfficeId | null>(null);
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
      setCourseIdx((prev) => (prev + 1) % COURSE_OFFERINGS.length);
    }, 3600);
    return () => window.clearInterval(interval);
  }, [reducedMotion, cyclePaused]);

  const currentProfile = CAMPUS_ACCESS_PROFILES[selectedRole];
  const currentCourse = COURSE_OFFERINGS[courseIdx];

  const ringRadius = 56;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const fillPct = Math.round(
    (currentCourse.enrolled / currentCourse.capacity) * 100
  );
  const dashOffset = ringCircumference * (1 - fillPct / 100);
  const seatsLeft = currentCourse.capacity - currentCourse.enrolled;

  const isOfficeHighlighted = (id: CampusOfficeId): boolean => {
    if (!activeOffice) return true;
    if (activeOffice === id) return true;
    const node = CAMPUS_OFFICES.find((office) => office.id === activeOffice);
    return node ? node.neighbors.includes(id) : false;
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* CARD 1 (7 cols) — Interactive Campus Access & Role Preview */}
      <SpotlightTile
        className="lg:col-span-7"
        spotlightColor="rgba(99, 102, 241, 0.18)"
      >
        <div className="flex h-full flex-col justify-between gap-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:border-indigo-400/30 dark:bg-indigo-500/15 dark:text-indigo-200">
                <IdCard className="h-3 w-3" />
                <span>Campus Role Directory</span>
              </div>
              <h3 className="mt-2.5 font-display text-lg font-bold text-slate-900 dark:text-white">
                Interactive Campus Access &amp; Role Preview
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Switch between Student, Faculty, and Registrar roles to preview
                each campus ID card and portal permission boundary.
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Preview campus role access"
              className="inline-flex rounded-xl border border-slate-200 bg-slate-100/90 p-1 dark:border-white/10 dark:bg-slate-900/90"
            >
              {(["STUDENT", "FACULTY", "REGISTRAR"] as CampusAccessRole[]).map(
                (roleKey) => {
                  const selected = selectedRole === roleKey;
                  const profile = CAMPUS_ACCESS_PROFILES[roleKey];
                  return (
                    <button
                      key={roleKey}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setSelectedRole(roleKey)}
                      className={`relative rounded-lg px-2.5 py-1 text-[10px] font-bold tracking-wide transition-colors ${
                        selected
                          ? "text-white"
                          : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
                      }`}
                    >
                      {selected && (
                        <m.span
                          layoutId="campusRoleAccessTab"
                          transition={SPRING_SNAPPY}
                          className={`absolute inset-0 rounded-lg bg-gradient-to-r ${profile.badgeClass}`}
                        />
                      )}
                      <span className="relative z-10">{profile.tabLabel}</span>
                    </button>
                  );
                }
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
            {/* Realistic Campus ID Card */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-gradient-to-br from-slate-50 to-indigo-50/50 p-4 dark:border-white/10 dark:from-slate-900/90 dark:to-indigo-950/40 md:col-span-5">
              <div className="flex items-center justify-between border-b border-slate-200/80 pb-2.5 text-[10px] font-semibold dark:border-white/10">
                <span className="flex items-center gap-1 text-slate-600 dark:text-slate-300">
                  <GraduationCap className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-300" />
                  SCHOLAROS ID
                </span>
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-bold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                  ACTIVE
                </span>
              </div>

              <AnimatePresence mode="wait" initial={false}>
                <m.div
                  key={currentProfile.role}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                  className="mt-3.5 space-y-3"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br font-display text-sm font-bold shadow-md ${currentProfile.avatarBg}`}
                    >
                      {currentProfile.role === "STUDENT"
                        ? "AS"
                        : currentProfile.role === "FACULTY"
                          ? "NF"
                          : "OR"}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-bold text-slate-900 dark:text-white">
                        {currentProfile.name}
                      </p>
                      <p className="truncate text-[11px] font-medium text-indigo-700 dark:text-sky-300">
                        {currentProfile.subtitle}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1.5 rounded-xl border border-slate-200/80 bg-white/85 px-3 py-2 text-[11px] dark:border-white/10 dark:bg-slate-950/60">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500 dark:text-slate-400">
                        Campus ID
                      </span>
                      <span className="font-mono font-bold text-slate-900 dark:text-white">
                        {currentProfile.campusId}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500 dark:text-slate-400">
                        Office
                      </span>
                      <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                        {currentProfile.department}
                      </span>
                    </div>
                  </div>
                </m.div>
              </AnimatePresence>
            </div>

            {/* Live Granted / Restricted Campus Permissions */}
            <div className="space-y-2 md:col-span-7">
              {currentProfile.permissions.map((perm) => (
                <div
                  key={perm.feature}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 transition-colors duration-200 ${
                    perm.granted
                      ? "border-emerald-200 bg-emerald-50/80 dark:border-emerald-400/25 dark:bg-emerald-500/[0.08]"
                      : "border-slate-200/85 bg-slate-50/80 dark:border-rose-400/20 dark:bg-rose-500/[0.06]"
                  }`}
                >
                  <span className="truncate text-xs font-medium text-slate-800 dark:text-slate-100">
                    {perm.feature}
                  </span>
                  <AnimatePresence mode="wait" initial={false}>
                    <m.span
                      key={`${currentProfile.role}-${perm.feature}`}
                      initial={{ opacity: 0, scale: 0.92 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.92 }}
                      transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        perm.granted
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-200"
                          : "bg-slate-200/80 text-slate-600 dark:bg-rose-500/20 dark:text-rose-200"
                      }`}
                    >
                      {perm.granted ? (
                        <CheckCircle2 className="h-3 w-3 text-emerald-600 dark:text-emerald-300" />
                      ) : (
                        <XCircle className="h-3 w-3 text-slate-500 dark:text-rose-300" />
                      )}
                      <span>{perm.granted ? "Granted" : "Restricted"}</span>
                    </m.span>
                  </AnimatePresence>
                </div>
              ))}
            </div>
          </div>
        </div>
      </SpotlightTile>

      {/* CARD 2 (5 cols) — Live Course Seat Availability Ring */}
      <SpotlightTile
        className="lg:col-span-5"
        spotlightColor="rgba(56, 189, 248, 0.18)"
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
              <div className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-200">
                <Gauge className="h-3 w-3" />
                <span>Fall 2026 Capacity</span>
              </div>
              <h3 className="mt-2.5 font-display text-lg font-bold text-slate-900 dark:text-white">
                Live Course Seat Availability
              </h3>
            </div>
            <div className="flex gap-1">
              {COURSE_OFFERINGS.map((course, idx) => (
                <button
                  key={course.code}
                  type="button"
                  onClick={() => {
                    setCourseIdx(idx);
                    setCyclePaused(true);
                  }}
                  className={`rounded-lg border px-2 py-1 font-mono text-[10px] font-bold transition-colors ${
                    idx === courseIdx
                      ? "border-sky-500/60 bg-sky-100 text-sky-900 dark:border-sky-400/60 dark:bg-sky-500/20 dark:text-white"
                      : "border-slate-200 bg-slate-50 text-slate-500 hover:text-slate-900 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-400 dark:hover:text-white"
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
                aria-label={`${currentCourse.code} seat enrollment ${fillPct}%`}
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
                  className="stroke-slate-200 dark:stroke-white/10"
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
                <span className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                  {fillPct}%
                </span>
                <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                  {currentCourse.enrolled}/{currentCourse.capacity} seats
                </span>
              </div>
            </div>

            {/* Course Details */}
            <div className="min-w-0 flex-1 space-y-2">
              <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                {currentCourse.title}
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                {currentCourse.instructor}
              </p>
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 font-mono text-xs font-bold text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-200">
                  ${currentCourse.tuition}
                </span>
                <span className="rounded-lg border border-indigo-200 bg-indigo-50 px-2 py-1 text-[11px] font-semibold text-indigo-700 dark:border-indigo-400/25 dark:bg-indigo-500/15 dark:text-indigo-200">
                  {currentCourse.credits} Credits
                </span>
                <span className="rounded-lg border border-slate-200 bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-700 dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-200">
                  {seatsLeft} seats open
                </span>
              </div>
            </div>
          </div>
        </div>
      </SpotlightTile>

      {/* CARD 3 (5 cols) — Student Academic Privacy Shield */}
      <SpotlightTile
        className="lg:col-span-5"
        spotlightColor="rgba(16, 185, 129, 0.18)"
      >
        <div className="flex h-full flex-col justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-200">
              <ShieldCheck className="h-3 w-3" />
              <span>Academic Confidentiality</span>
            </div>
            <h3 className="mt-2.5 font-display text-lg font-bold text-slate-900 dark:text-white">
              Student Academic Privacy Shield
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Each student&apos;s GPA, credit load, personal schedule, and
              tuition receipts remain strictly private and hidden from peers.
            </p>
          </div>

          <div className="space-y-3">
            {/* Personal Private View */}
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/75 p-3.5 dark:border-emerald-400/25 dark:bg-emerald-500/[0.07]">
              <div className="flex items-center justify-between text-[11px]">
                <span className="flex items-center gap-1.5 font-semibold text-emerald-800 dark:text-emerald-200">
                  <Shield className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  Private Student Record
                </span>
                <span className="font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                  PRIVATE
                </span>
              </div>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                {[
                  { label: "Cumulative GPA", value: "3.78" },
                  { label: "Credit Hours", value: "7 Credits" },
                  { label: "Fall Schedule", value: "2 Courses" },
                  { label: "Tuition Receipts", value: "REC-2026" },
                ].map((metric) => (
                  <div
                    key={metric.label}
                    className="rounded-xl border border-emerald-200/70 bg-white/90 px-2.5 py-2 dark:border-white/10 dark:bg-slate-950/60"
                  >
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      {metric.label}
                    </p>
                    <p className="mt-0.5 font-mono text-xs font-bold text-slate-900 dark:text-white">
                      {metric.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Hidden From Peers */}
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: "Peer Records", reason: "Hidden from classmates" },
                { label: "Campus Directory", reason: "Registrar staff only" },
              ].map((locked) => (
                <div
                  key={locked.label}
                  className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/90 px-3 py-2 dark:border-rose-400/25 dark:bg-rose-500/[0.08]"
                >
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300">
                    <Lock className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-bold text-slate-800 dark:text-rose-200">
                      {locked.label}
                    </p>
                    <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                      {locked.reason}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </SpotlightTile>

      {/* CARD 4 (7 cols) — Connected Campus Ecosystem */}
      <SpotlightTile
        className="lg:col-span-7"
        spotlightColor="rgba(139, 92, 246, 0.18)"
      >
        <div className="flex h-full flex-col justify-between gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-violet-50 px-2.5 py-0.5 text-[11px] font-semibold text-violet-700 dark:border-violet-400/30 dark:bg-violet-500/15 dark:text-violet-200">
                <Building2 className="h-3 w-3" />
                <span>Unified Academic Network</span>
              </div>
              <h3 className="mt-2.5 font-display text-lg font-bold text-slate-900 dark:text-white">
                Connected Campus Ecosystem
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Hover any university office to trace how admissions, course
                seats, tuition billing, faculty grading, and transcripts stay in
                sync.
              </p>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-200">
              <Activity className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-300" />
              <span>Real-Time Campus Sync · Fall 2026</span>
            </span>
          </div>

          {/* Interactive 5-Office Campus Diagram with Animated SVG Connector Pulses */}
          <div className="relative rounded-2xl border border-slate-200/90 bg-slate-50/90 p-4 dark:border-white/10 dark:bg-slate-900/80">
            {/* Desktop SVG Campus Connector Lines */}
            <svg
              aria-hidden="true"
              viewBox="0 0 640 172"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 hidden h-full w-full sm:block"
            >
              {/* Student Admissions <-> Course Catalog */}
              <path
                id={ecoPath1}
                d="M 142 48 L 180 48"
                fill="none"
                stroke="#6366f1"
                strokeOpacity="0.55"
                strokeWidth="2"
              />
              {/* Course Catalog <-> Faculty Gradebook */}
              <path
                id={ecoPath2}
                d="M 304 48 L 340 48"
                fill="none"
                stroke="#0ea5e9"
                strokeOpacity="0.55"
                strokeWidth="2"
              />
              {/* Faculty Gradebook <-> Academic Records */}
              <path
                id={ecoPath3}
                d="M 464 48 L 500 48"
                fill="none"
                stroke="#10b981"
                strokeOpacity="0.55"
                strokeWidth="2"
              />
              {/* Course Catalog <-> Tuition & Bursar <-> Faculty Gradebook */}
              <path
                id={ecoPath4}
                d="M 242 86 C 242 132, 268 132, 322 132 C 378 132, 404 132, 404 86"
                fill="none"
                stroke="#f59e0b"
                strokeOpacity="0.55"
                strokeWidth="2"
                strokeDasharray="4 4"
              />

              {!reducedMotion && (
                <>
                  <circle r="3" fill="#6366f1">
                    <animateMotion dur="2s" repeatCount="indefinite">
                      <mpath href={`#${ecoPath1}`} />
                    </animateMotion>
                  </circle>
                  <circle r="3" fill="#0ea5e9">
                    <animateMotion
                      dur="2.2s"
                      begin="0.4s"
                      repeatCount="indefinite"
                    >
                      <mpath href={`#${ecoPath2}`} />
                    </animateMotion>
                  </circle>
                  <circle r="3" fill="#10b981">
                    <animateMotion
                      dur="2.2s"
                      begin="0.8s"
                      repeatCount="indefinite"
                    >
                      <mpath href={`#${ecoPath3}`} />
                    </animateMotion>
                  </circle>
                  <circle r="2.8" fill="#f59e0b">
                    <animateMotion
                      dur="2.8s"
                      begin="0.2s"
                      repeatCount="indefinite"
                    >
                      <mpath href={`#${ecoPath4}`} />
                    </animateMotion>
                  </circle>
                </>
              )}
            </svg>

            {/* Top Row: Student Admissions <-> Course Catalog <-> Faculty Gradebook <-> Academic Records */}
            <div className="relative z-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {CAMPUS_OFFICES.slice(0, 4).map((office) => {
                const Icon = office.icon;
                const highlighted = isOfficeHighlighted(office.id);
                return (
                  <button
                    key={office.id}
                    type="button"
                    onMouseEnter={() => setActiveOffice(office.id)}
                    onMouseLeave={() => setActiveOffice(null)}
                    onFocus={() => setActiveOffice(office.id)}
                    onBlur={() => setActiveOffice(null)}
                    className={`rounded-xl border p-2.5 text-left transition-all duration-200 ${office.accent} ${
                      highlighted ? "opacity-100 scale-100" : "opacity-40"
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate font-display text-[11px] font-bold text-slate-900 dark:text-white">
                        {office.label}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-[10px] font-medium text-slate-700 dark:text-slate-300">
                      {office.detail}
                    </p>
                    <p className="truncate text-[9px] text-slate-500 dark:text-slate-400">
                      {office.subdetail}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Bottom Row: Tuition & Bursar */}
            <div className="relative z-10 mt-3 flex justify-center">
              {(() => {
                const bursarOffice = CAMPUS_OFFICES[4];
                const Icon = bursarOffice.icon;
                const highlighted = isOfficeHighlighted("bursar");
                return (
                  <button
                    type="button"
                    onMouseEnter={() => setActiveOffice("bursar")}
                    onMouseLeave={() => setActiveOffice(null)}
                    onFocus={() => setActiveOffice("bursar")}
                    onBlur={() => setActiveOffice(null)}
                    className={`flex w-full max-w-sm items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-all duration-200 ${bursarOffice.accent} ${
                      highlighted ? "opacity-100" : "opacity-40"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span className="font-display text-xs font-bold text-slate-900 dark:text-white">
                          {bursarOffice.label}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[10px] text-slate-600 dark:text-slate-300">
                        {bursarOffice.detail}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-md bg-white/80 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:bg-slate-950/60 dark:text-amber-200">
                      Verified Receipts
                    </span>
                  </button>
                );
              })()}
            </div>
          </div>
        </div>
      </SpotlightTile>
    </div>
  );
}
