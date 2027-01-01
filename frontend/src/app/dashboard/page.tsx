"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { m } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  BookOpen,
  ClipboardList,
  Plus,
  RefreshCw,
  ShieldCheck,
  Users,
} from "lucide-react";
import api, { extractApiError } from "@/lib/api";
import { CAMPUS_IMAGES } from "@/lib/avatars";
import {
  formatDate,
  formatGpa,
  getCapacityBarColor,
  getCapacityPercent,
  STUDENT_STATUSES,
} from "@/lib/format";
import { useAuth } from "@/context/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AppShell } from "@/components/AppShell";
import { InstructorDashboardView } from "@/components/dashboard/InstructorDashboardView";
import { StudentDashboardView } from "@/components/dashboard/StudentDashboardView";
import { StudentStatusBadge } from "@/components/ui/Badge";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import {
  AnimatedNumber,
  PersonAvatar,
} from "@/components/ui/LiquidGlassDefs";
import { EASE_OUT_EXPO } from "@/components/ui/MotionPrimitives";
import { Skeleton } from "@/components/ui/Skeleton";
import type { DashboardStatsDto, StudentStatus } from "@/types/api";

const STATUS_BAR_COLORS: Record<StudentStatus, string> = {
  ACTIVE: "bg-emerald-600 dark:bg-emerald-400",
  GRADUATED: "bg-navy-700 dark:bg-navy-500",
  INACTIVE: "bg-slate-400 dark:bg-slate-500",
  SUSPENDED: "bg-gold-500 dark:bg-gold-400",
};

function AdminDashboardContent() {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStatsDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  const fetchStats = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get<DashboardStatsDto>("/dashboard/stats");
      if (requestIdRef.current !== reqId) return;
      setStats(data);
    } catch (err) {
      if (requestIdRef.current !== reqId) return;
      setError(extractApiError(err).message);
    } finally {
      if (requestIdRef.current === reqId) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void fetchStats();
  }, [fetchStats]);

  const adminName = user?.fullName ?? "Administrator";

  const kpiCards = stats
    ? [
        {
          label: "Total Students",
          numericValue: stats.totalStudents,
          decimals: 0,
          helper: `${stats.activeStudents} active standing`,
          icon: Users,
          accent:
            "bg-navy-50 text-navy-700 ring-navy-200/80 dark:bg-navy-500/25 dark:text-navy-100 dark:ring-navy-200/20",
        },
        {
          label: "Total Courses",
          numericValue: stats.totalCourses,
          decimals: 0,
          helper: `${stats.openCourses} open for registration`,
          icon: BookOpen,
          accent:
            "bg-emerald-50 text-emerald-700 ring-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25",
        },
        {
          label: "Total Enrollments",
          numericValue: stats.totalEnrollments,
          decimals: 0,
          helper: "Active & recorded registrations",
          icon: ClipboardList,
          accent:
            "bg-gold-50 text-gold-700 ring-gold-400/40 dark:bg-gold-500/15 dark:text-gold-400 dark:ring-gold-400/25",
        },
        {
          label: "Campus Average GPA",
          numericValue: stats.averageGpa,
          decimals: 2,
          helper: "Out of 4.00 academic scale",
          icon: Award,
          accent:
            "bg-navy-800 text-gold-400 ring-gold-400/30 dark:bg-navy-600/85 dark:text-gold-400 dark:ring-gold-400/30",
        },
      ]
    : [];

  return (
    <AppShell title="Admin Overview">
      {/* Sculpted Editorial Admin Command Banner */}
      <m.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.36, ease: EASE_OUT_EXPO }}
        className="relative mb-6 overflow-hidden rounded-[1.75rem] border border-navy-900/10 shadow-xl dark:border-white/15"
      >
        <div className="absolute inset-0">
          <Image
            src={CAMPUS_IMAGES.courtyard}
            alt="University campus courtyard"
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#070E1D]/72 via-[#0F1E3C]/50 to-[#0F1E3C]/22 dark:from-[#070E1D]/88 dark:via-[#0B1730]/75 dark:to-[#070E1D]/55" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#070E1D]/38 via-transparent to-transparent dark:from-[#070E1D]/60" />
        </div>

        <div className="relative z-10 p-5 sm:p-7">
          <div className="liquid-glass-photo flex flex-col justify-between gap-5 rounded-2xl p-5 sm:p-6 lg:flex-row lg:items-center">
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
              <PersonAvatar
                name={adminName}
                email={user?.email}
                role="ADMIN"
                size="xl"
                className="shrink-0 ring-2 ring-ivory-50/90 shadow-lg dark:ring-gold-400/40"
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-navy-800/10 px-3 py-0.5 text-[11px] font-semibold tracking-wide text-navy-800 ring-1 ring-inset ring-navy-800/15 dark:bg-gold-500/15 dark:text-gold-400 dark:ring-gold-400/25">
                    <span className="h-1.5 w-1.5 rounded-full bg-gold-500 dark:bg-gold-400" />
                    Administration Portal · Fall 2026
                  </span>
                </div>
                <h2 className="mt-2 font-serif text-2xl font-semibold tracking-tight text-navy-900 dark:text-ivory-50 sm:text-3xl">
                  Welcome back, {adminName}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-navy-800/75 dark:text-ivory-200/75 sm:text-sm">
                  Live institutional command center for student records, course
                  capacity, and campus-wide role governance.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
              <Link
                href="/students"
                className="btn-editorial-primary btn-modern glass-sweep inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold shadow-md"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Student
              </Link>
              <Link
                href="/courses"
                className="btn-modern inline-flex items-center gap-1.5 rounded-xl border border-navy-900/15 bg-ivory-50/90 px-3.5 py-2.5 text-xs font-semibold text-navy-900 shadow-sm hover:bg-ivory-50 dark:border-white/15 dark:bg-white/10 dark:text-ivory-50 dark:hover:bg-white/20"
              >
                <BookOpen className="h-3.5 w-3.5" />
                Manage Courses
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/users"
                className="btn-modern inline-flex items-center gap-1.5 rounded-xl border border-navy-900/15 bg-ivory-50/90 px-3.5 py-2.5 text-xs font-semibold text-navy-900 shadow-sm hover:bg-ivory-50 dark:border-white/15 dark:bg-white/10 dark:text-ivory-50 dark:hover:bg-white/20"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Users
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={fetchStats}
                disabled={loading}
                className="btn-modern inline-flex items-center gap-1.5 rounded-xl border border-navy-900/15 bg-ivory-50/90 px-3.5 py-2.5 text-xs font-semibold text-navy-900 shadow-sm hover:bg-ivory-50 disabled:opacity-50 dark:border-white/15 dark:bg-white/10 dark:text-ivory-50 dark:hover:bg-white/20"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
                />
                Refresh
              </button>
            </div>
          </div>
        </div>
      </m.section>

      {error && (
        <div className="mb-6">
          <ErrorBanner message={error} onRetry={fetchStats} />
        </div>
      )}

      {loading && !stats ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="liquid-glass-card rounded-2xl p-5">
                <div className="flex items-center justify-between">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-10 w-10 rounded-xl" />
                </div>
                <Skeleton className="mt-4 h-8 w-20" />
                <Skeleton className="mt-2 h-3.5 w-36" />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Skeleton className="h-64 rounded-2xl lg:col-span-5" />
            <Skeleton className="h-64 rounded-2xl lg:col-span-7" />
          </div>
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      ) : stats ? (
        <div className="space-y-6">
          {/* 4 Editorial Liquid Glass KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {kpiCards.map((card, idx) => {
              const Icon = card.icon;
              return (
                <m.div
                  key={card.label}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.32,
                    delay: idx * 0.05,
                    ease: EASE_OUT_EXPO,
                  }}
                  className="liquid-glass-card group h-full rounded-2xl p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-widest text-navy-900/55 dark:text-ivory-200/60">
                        {card.label}
                      </p>
                      <p className="mt-2 font-serif text-3xl font-semibold tracking-tight text-navy-900 dark:text-ivory-50">
                        <AnimatedNumber
                          value={card.numericValue}
                          decimals={card.decimals}
                        />
                      </p>
                    </div>
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${card.accent}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>
                  <p className="mt-3 text-xs text-navy-800/65 dark:text-ivory-200/65">
                    {card.helper}
                  </p>
                </m.div>
              );
            })}
          </div>

          {/* Breakdown Row */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Students by Status */}
            <section className="liquid-glass-panel rounded-2xl p-6 lg:col-span-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif text-lg font-semibold tracking-tight text-navy-900 dark:text-ivory-50">
                    Students by Status
                  </h2>
                  <p className="mt-0.5 text-xs text-navy-800/65 dark:text-ivory-200/65">
                    Distribution across enrollment lifecycle stages
                  </p>
                </div>
                <span className="rounded-lg bg-ivory-200/80 px-2.5 py-1 text-xs font-semibold text-navy-800 dark:bg-white/10 dark:text-ivory-100">
                  {stats.totalStudents} total
                </span>
              </div>

              <div className="mt-6 space-y-4">
                {STUDENT_STATUSES.map((status) => {
                  const count = stats.studentsByStatus?.[status] ?? 0;
                  const pct =
                    stats.totalStudents > 0
                      ? Math.round((count / stats.totalStudents) * 100)
                      : 0;
                  return (
                    <div key={status}>
                      <div className="mb-1.5 flex items-center justify-between text-xs">
                        <StudentStatusBadge status={status} />
                        <span className="font-semibold text-navy-900 dark:text-ivory-50">
                          {count}{" "}
                          <span className="font-normal text-navy-900/50 dark:text-ivory-200/55">
                            ({pct}%)
                          </span>
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-navy-900/10 dark:bg-white/10">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${STATUS_BAR_COLORS[status]}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Top Enrolled Courses */}
            <section className="liquid-glass-panel rounded-2xl p-6 lg:col-span-7">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-serif text-lg font-semibold tracking-tight text-navy-900 dark:text-ivory-50">
                    Top Enrolled Courses
                  </h2>
                  <p className="mt-0.5 text-xs text-navy-800/65 dark:text-ivory-200/65">
                    Highest enrollment utilization across active campus sections
                  </p>
                </div>
                <Link
                  href="/courses"
                  className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-navy-700 transition-colors hover:text-navy-900 dark:text-gold-400 dark:hover:text-gold-100"
                >
                  <span>All courses</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {!stats.topCourses || stats.topCourses.length === 0 ? (
                <div className="mt-6 rounded-xl border border-dashed border-navy-900/15 bg-ivory-100/60 py-10 text-center text-sm text-navy-800/60 dark:border-white/15 dark:bg-navy-900/45 dark:text-ivory-200/60">
                  No courses available yet.
                </div>
              ) : (
                <div className="mt-5 space-y-4">
                  {stats.topCourses.map((course) => {
                    const pct = getCapacityPercent(
                      course.enrolledCount,
                      course.maxCapacity
                    );
                    return (
                      <div key={course.id} className="space-y-1.5">
                        <div className="flex items-baseline justify-between gap-3">
                          <div className="min-w-0">
                            <span className="mr-2 rounded-md bg-navy-800 px-2 py-0.5 font-mono text-[11px] font-semibold text-ivory-50 dark:bg-navy-600 dark:text-ivory-50">
                              {course.courseCode}
                            </span>
                            <span className="text-sm font-semibold text-navy-900 dark:text-ivory-50">
                              {course.title}
                            </span>
                            <span className="ml-2 hidden text-xs text-navy-800/55 dark:text-ivory-200/55 sm:inline">
                              · {course.department}
                            </span>
                          </div>
                          <span className="shrink-0 text-xs font-semibold text-navy-900 dark:text-ivory-50">
                            {course.enrolledCount}/{course.maxCapacity}{" "}
                            <span className="font-normal text-navy-900/50 dark:text-ivory-200/55">
                              ({pct}%)
                            </span>
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-navy-900/10 dark:bg-white/10">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${getCapacityBarColor(
                              pct
                            )}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          {/* Recent Students Table */}
          <section className="liquid-glass-panel overflow-hidden rounded-2xl">
            <div className="flex items-center justify-between border-b border-navy-900/10 px-6 py-4 dark:border-white/10">
              <div>
                <h2 className="font-serif text-lg font-semibold tracking-tight text-navy-900 dark:text-ivory-50">
                  Recent Students
                </h2>
                <p className="mt-0.5 text-xs text-navy-800/65 dark:text-ivory-200/65">
                  Latest additions to the student directory
                </p>
              </div>
              <Link
                href="/students"
                className="inline-flex items-center gap-1 text-xs font-semibold text-navy-700 transition-colors hover:text-navy-900 dark:text-gold-400 dark:hover:text-gold-100"
              >
                <span>View all</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {!stats.recentStudents || stats.recentStudents.length === 0 ? (
              <div className="px-6 py-10 text-center text-sm text-navy-800/60 dark:text-ivory-200/60">
                No recent student records found.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-navy-900/10 bg-ivory-100/75 text-[11px] font-semibold uppercase tracking-widest text-navy-900/55 dark:border-white/10 dark:bg-navy-900/55 dark:text-ivory-200/55">
                      <th className="px-6 py-3">Student</th>
                      <th className="px-4 py-3">Code</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">GPA</th>
                      <th className="px-4 py-3">Courses</th>
                      <th className="px-6 py-3 text-right">Enrolled Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-navy-900/10 dark:divide-white/10">
                    {stats.recentStudents.map((student) => (
                      <tr
                        key={student.id}
                        className="transition-colors hover:bg-ivory-50/75 dark:hover:bg-white/5"
                      >
                        <td className="px-6 py-3.5">
                          <div className="flex items-center gap-3">
                            <PersonAvatar
                              name={`${student.firstName} ${student.lastName}`}
                              email={student.email}
                              role="STUDENT"
                              size="sm"
                            />
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-navy-900 dark:text-ivory-50">
                                {student.firstName} {student.lastName}
                              </p>
                              <p className="truncate text-xs text-navy-800/60 dark:text-ivory-200/60">
                                {student.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs font-semibold text-navy-800 dark:text-ivory-200">
                          {student.studentCode}
                        </td>
                        <td className="px-4 py-3.5">
                          <StudentStatusBadge status={student.status} />
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-navy-900 dark:text-ivory-50">
                          {formatGpa(student.gpa)}
                        </td>
                        <td className="px-4 py-3.5 text-navy-800/75 dark:text-ivory-200/75">
                          {student.enrolledCoursesCount}
                        </td>
                        <td className="px-6 py-3.5 text-right text-xs text-navy-800/60 dark:text-ivory-200/60">
                          {formatDate(student.enrollmentDate)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      ) : null}
    </AppShell>
  );
}

function RoleAwareDashboard() {
  const { user } = useAuth();
  if (user?.role === "STUDENT") {
    return <StudentDashboardView />;
  }
  if (user?.role === "INSTRUCTOR") {
    return <InstructorDashboardView />;
  }
  return <AdminDashboardContent />;
}

export default function DashboardPage() {
  return (
    <ProtectedRoute>
      <RoleAwareDashboard />
    </ProtectedRoute>
  );
}
