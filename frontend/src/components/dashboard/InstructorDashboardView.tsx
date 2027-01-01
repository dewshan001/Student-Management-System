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
  Building2,
  Calendar,
  ClipboardCheck,
  ClipboardList,
  RefreshCw,
  Users,
} from "lucide-react";
import api, { extractApiError } from "@/lib/api";
import { CAMPUS_IMAGES } from "@/lib/avatars";
import {
  formatGpa,
  getCapacityBarColor,
  getCapacityPercent,
  STUDENT_STATUSES,
} from "@/lib/format";
import { useAuth } from "@/context/AuthContext";
import { AppShell } from "@/components/AppShell";
import { CourseRosterModal } from "@/components/courses/CourseRosterModal";
import { CourseStatusBadge, StudentStatusBadge } from "@/components/ui/Badge";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import {
  AnimatedNumber,
  PersonAvatar,
} from "@/components/ui/LiquidGlassDefs";
import { EASE_OUT_EXPO } from "@/components/ui/MotionPrimitives";
import { Skeleton } from "@/components/ui/Skeleton";
import type {
  CourseDto,
  CourseStatus,
  DashboardStatsDto,
  PageResponse,
  StudentStatus,
} from "@/types/api";

const STANDING_BAR_COLORS: Record<StudentStatus, string> = {
  ACTIVE: "bg-emerald-600 dark:bg-emerald-400",
  GRADUATED: "bg-navy-700 dark:bg-navy-500",
  INACTIVE: "bg-slate-400 dark:bg-slate-500",
  SUSPENDED: "bg-gold-500 dark:bg-gold-400",
};

const COURSE_TOP_ACCENT: Record<CourseStatus, string> = {
  OPEN: "bg-gradient-to-r from-navy-800 via-navy-600 to-gold-500",
  CLOSED: "bg-gradient-to-r from-gold-500 via-gold-400 to-amber-500",
  ARCHIVED:
    "bg-gradient-to-r from-slate-300 via-slate-400 to-slate-300 dark:from-slate-600 dark:via-slate-500 dark:to-slate-600",
};

export function InstructorDashboardView() {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStatsDto | null>(null);
  const [courses, setCourses] = useState<CourseDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rosterCourseId, setRosterCourseId] = useState<number | null>(null);
  const requestIdRef = useRef(0);

  const fetchData = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    setLoading(true);
    setError(null);
    try {
      const [statsRes, coursesRes] = await Promise.all([
        api.get<DashboardStatsDto>("/dashboard/stats"),
        api.get<PageResponse<CourseDto>>("/courses", {
          params: {
            mineOnly: true,
            size: 20,
            sortBy: "id",
            sortDir: "asc",
          },
        }),
      ]);
      if (requestIdRef.current !== reqId) return;
      setStats(statsRes.data);
      setCourses(coursesRes.data.content ?? []);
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
    void fetchData();
  }, [fetchData]);

  const facultyName = user?.fullName ?? "Faculty Member";

  const kpiCards = stats
    ? [
        {
          label: "Assigned Courses",
          numericValue: stats.totalCourses,
          decimals: 0,
          helper: `${stats.openCourses} open for enrollment`,
          icon: BookOpen,
          accent:
            "bg-navy-50 text-navy-700 ring-navy-200/80 dark:bg-navy-500/25 dark:text-navy-100 dark:ring-navy-200/20",
        },
        {
          label: "My Enrolled Students",
          numericValue: stats.totalStudents,
          decimals: 0,
          helper: `${stats.activeStudents} active standing`,
          icon: Users,
          accent:
            "bg-emerald-50 text-emerald-700 ring-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25",
        },
        {
          label: "Total Enrollments",
          numericValue: stats.totalEnrollments,
          decimals: 0,
          helper: "Across your classes",
          icon: ClipboardList,
          accent:
            "bg-gold-50 text-gold-700 ring-gold-400/40 dark:bg-gold-500/15 dark:text-gold-400 dark:ring-gold-400/25",
        },
        {
          label: "Class Average GPA",
          numericValue: stats.averageGpa,
          decimals: 2,
          helper: "Scoped to your rosters",
          icon: Award,
          accent:
            "bg-navy-800 text-gold-400 ring-gold-400/30 dark:bg-navy-600/85 dark:text-gold-400 dark:ring-gold-400/30",
        },
      ]
    : [];

  return (
    <AppShell title="Faculty Dashboard">
      {/* Editorial Faculty Welcome Banner */}
      <m.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.36, ease: EASE_OUT_EXPO }}
        className="relative mb-6 overflow-hidden rounded-[1.75rem] border border-navy-900/10 shadow-xl dark:border-white/15"
      >
        <div className="absolute inset-0">
          <Image
            src={CAMPUS_IMAGES.seminar}
            alt="Faculty seminar classroom"
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#070E1D]/72 via-[#0F1E3C]/52 to-[#0F1E3C]/22 dark:from-[#070E1D]/88 dark:via-[#0B1730]/76 dark:to-[#070E1D]/55" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#070E1D]/40 via-transparent to-transparent dark:from-[#070E1D]/65" />
        </div>

        <div className="relative z-10 p-5 sm:p-7">
          <div className="liquid-glass-photo flex flex-col justify-between gap-5 rounded-2xl p-5 sm:p-6 lg:flex-row lg:items-center">
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
              <PersonAvatar
                name={facultyName}
                email={user?.email}
                role="INSTRUCTOR"
                size="xl"
                className="shrink-0 ring-2 ring-ivory-50/90 shadow-lg dark:ring-gold-400/40"
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-navy-800/10 px-3 py-0.5 text-[11px] font-semibold tracking-wide text-navy-800 ring-1 ring-inset ring-navy-800/15 dark:bg-gold-500/15 dark:text-gold-400 dark:ring-gold-400/25">
                    <span className="h-1.5 w-1.5 rounded-full bg-gold-500 dark:bg-gold-400" />
                    Faculty Workspace · Fall 2026
                  </span>
                </div>
                <h2 className="mt-2 font-serif text-2xl font-semibold tracking-tight text-navy-900 dark:text-ivory-50 sm:text-3xl">
                  Welcome back, {facultyName}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-navy-800/75 dark:text-ivory-200/75 sm:text-sm">
                  Review your assigned sections, monitor class capacity, and
                  update student grades directly from your teaching rosters.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 lg:shrink-0">
              <Link
                href="/students"
                className="btn-editorial-primary btn-modern glass-sweep inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold shadow-md"
              >
                <Users className="h-3.5 w-3.5" />
                My Students
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/courses"
                className="btn-modern inline-flex items-center gap-1.5 rounded-xl border border-navy-900/15 bg-ivory-50/90 px-4 py-2.5 text-xs font-semibold text-navy-900 shadow-sm hover:bg-ivory-50 dark:border-white/15 dark:bg-white/10 dark:text-ivory-50 dark:hover:bg-white/20"
              >
                <BookOpen className="h-3.5 w-3.5" />
                All Courses
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={fetchData}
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
          <ErrorBanner message={error} onRetry={fetchData} />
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
                <Skeleton className="mt-2 h-3.5 w-32" />
              </div>
            ))}
          </div>
          <div className="liquid-glass-panel rounded-2xl p-6">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="mt-2 h-3.5 w-72" />
            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 3 }).map((_, idx) => (
                <Skeleton key={idx} className="h-56 rounded-2xl" />
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Skeleton className="h-64 rounded-2xl lg:col-span-5" />
            <Skeleton className="h-64 rounded-2xl lg:col-span-7" />
          </div>
        </div>
      ) : stats ? (
        <div className="space-y-6">
          {/* 4 Editorial Liquid Glass Faculty KPI Cards */}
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
                  className="liquid-glass-card h-full rounded-2xl p-5"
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

          {/* My Teaching Courses — Interactive Roster & Grading Grid */}
          <section className="liquid-glass-panel rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-lg font-semibold tracking-tight text-navy-900 dark:text-ivory-50">
                  My Teaching Courses
                </h2>
                <p className="mt-0.5 text-xs text-navy-800/65 dark:text-ivory-200/65">
                  Open any course roster to submit grades, track attendance
                  standing, or adjust enrollments
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="rounded-lg bg-navy-50 px-2.5 py-1 text-xs font-semibold text-navy-800 ring-1 ring-inset ring-navy-200/80 dark:bg-navy-500/20 dark:text-navy-100 dark:ring-navy-200/20">
                  {courses.length}{" "}
                  {courses.length === 1 ? "course" : "courses"}
                </span>
                <Link
                  href="/courses"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-navy-700 transition-colors hover:text-navy-900 dark:text-gold-400 dark:hover:text-gold-100"
                >
                  <span>Full catalog</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            {courses.length === 0 ? (
              <div className="mt-5 rounded-2xl border border-dashed border-navy-900/15 bg-ivory-100/60 px-6 py-10 text-center dark:border-white/15 dark:bg-navy-900/45">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-50 text-navy-700 ring-1 ring-inset ring-navy-200/80 dark:bg-navy-500/20 dark:text-gold-400 dark:ring-gold-400/25">
                  <BookOpen className="h-5 w-5" />
                </div>
                <h3 className="mt-3 font-serif text-base font-semibold text-navy-900 dark:text-ivory-50">
                  No courses assigned yet
                </h3>
                <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-navy-800/65 dark:text-ivory-200/65">
                  Once an administrator assigns courses to your faculty account,
                  they will appear here with live rosters and grading tools.
                </p>
                <div className="mt-4">
                  <Link
                    href="/courses"
                    className="btn-editorial-primary btn-modern glass-sweep inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
                  >
                    Browse All Courses
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {courses.map((course, idx) => {
                  const pct = getCapacityPercent(
                    course.enrolledCount,
                    course.maxCapacity
                  );

                  return (
                    <m.article
                      key={course.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.28,
                        delay: Math.min(idx, 5) * 0.04,
                        ease: EASE_OUT_EXPO,
                      }}
                      className="liquid-glass-card relative flex flex-col justify-between overflow-hidden rounded-2xl p-5"
                    >
                      <div
                        className={`absolute inset-x-0 top-0 h-1 opacity-90 ${COURSE_TOP_ACCENT[course.status]}`}
                      />

                      <div className="pt-0.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-lg bg-navy-800 px-2.5 py-1 font-mono text-xs font-bold text-ivory-50 shadow-sm dark:bg-navy-600 dark:text-ivory-50">
                              {course.courseCode}
                            </span>
                            <span className="rounded-lg bg-ivory-200/80 px-2 py-0.5 text-[11px] font-semibold text-navy-800 dark:bg-white/10 dark:text-ivory-200">
                              {course.credits} cr
                            </span>
                          </div>
                          <CourseStatusBadge status={course.status} />
                        </div>

                        <h3 className="mt-3 font-serif text-base font-semibold leading-snug text-navy-900 dark:text-ivory-50">
                          {course.title}
                        </h3>

                        <div className="mt-3 space-y-1.5 text-xs text-navy-800/70 dark:text-ivory-200/70">
                          <div className="flex items-center gap-2">
                            <Building2 className="h-3.5 w-3.5 shrink-0 text-navy-800/45 dark:text-gold-400/75" />
                            <span className="truncate">{course.department}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Calendar className="h-3.5 w-3.5 shrink-0 text-navy-800/45 dark:text-gold-400/75" />
                            <span>{course.semester}</span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-5 border-t border-navy-900/10 pt-4 dark:border-white/10">
                        <div className="mb-1.5 flex items-center justify-between text-xs">
                          <span className="font-medium text-navy-800/65 dark:text-ivory-200/65">
                            Seat Capacity
                          </span>
                          <span className="font-semibold text-navy-900 dark:text-ivory-50">
                            {course.enrolledCount} / {course.maxCapacity}{" "}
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

                        <button
                          type="button"
                          onClick={() => setRosterCourseId(course.id)}
                          className="btn-editorial-primary btn-modern glass-sweep mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold shadow-sm"
                        >
                          <ClipboardCheck className="h-3.5 w-3.5 text-gold-400" />
                          Manage Roster &amp; Grades
                        </button>
                      </div>
                    </m.article>
                  );
                })}
              </div>
            )}
          </section>

          {/* 2-Column Bottom Insights Row */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left: Student Standing Breakdown */}
            <section className="liquid-glass-panel rounded-2xl p-6 lg:col-span-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif text-lg font-semibold tracking-tight text-navy-900 dark:text-ivory-50">
                    Student Standing Breakdown
                  </h2>
                  <p className="mt-0.5 text-xs text-navy-800/65 dark:text-ivory-200/65">
                    Academic status across students in your courses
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
                          className={`h-full rounded-full transition-all duration-500 ${STANDING_BAR_COLORS[status]}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Right: Recently Enrolled in Your Courses */}
            <section className="liquid-glass-panel overflow-hidden rounded-2xl lg:col-span-7">
              <div className="flex items-center justify-between gap-3 border-b border-navy-900/10 px-6 py-4 dark:border-white/10">
                <div>
                  <h2 className="font-serif text-lg font-semibold tracking-tight text-navy-900 dark:text-ivory-50">
                    Recently Enrolled in Your Courses
                  </h2>
                  <p className="mt-0.5 text-xs text-navy-800/65 dark:text-ivory-200/65">
                    Students currently registered in your assigned sections
                  </p>
                </div>
                <Link
                  href="/students"
                  className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-navy-700 transition-colors hover:text-navy-900 dark:text-gold-400 dark:hover:text-gold-100"
                >
                  <span>View My Students</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {!stats.recentStudents || stats.recentStudents.length === 0 ? (
                <div className="px-6 py-12 text-center text-sm text-navy-800/60 dark:text-ivory-200/60">
                  No students are enrolled in your courses yet.
                </div>
              ) : (
                <div className="divide-y divide-navy-900/10 dark:divide-white/10">
                  {stats.recentStudents.map((student) => (
                    <div
                      key={student.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5 transition-colors hover:bg-ivory-50/70 dark:hover:bg-white/5"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <PersonAvatar
                          name={`${student.firstName} ${student.lastName}`}
                          email={student.email}
                          role="STUDENT"
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-navy-900 dark:text-ivory-50">
                            {student.firstName} {student.lastName}
                          </p>
                          <p className="truncate text-xs text-navy-800/60 dark:text-ivory-200/60">
                            {student.email}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="rounded-md bg-navy-50 px-2 py-0.5 font-mono text-xs font-semibold text-navy-800 ring-1 ring-inset ring-navy-200/70 dark:bg-navy-500/20 dark:text-navy-100 dark:ring-navy-200/20">
                          {student.studentCode}
                        </span>
                        <span className="rounded-md bg-gold-50 px-2 py-0.5 text-xs font-semibold text-gold-700 ring-1 ring-inset ring-gold-400/35 dark:bg-gold-500/15 dark:text-gold-400 dark:ring-gold-400/25">
                          GPA {formatGpa(student.gpa)}
                        </span>
                        <StudentStatusBadge status={student.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      ) : null}

      {/* Direct Roster & Grading Modal */}
      <CourseRosterModal
        courseId={rosterCourseId}
        onClose={() => setRosterCourseId(null)}
        onMutated={fetchData}
      />
    </AppShell>
  );
}
