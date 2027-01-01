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
  Calendar,
  CheckCircle2,
  GraduationCap,
  Layers,
  Loader2,
  Plus,
  RefreshCw,
  Users,
} from "lucide-react";
import api, { extractApiError } from "@/lib/api";
import { CAMPUS_IMAGES } from "@/lib/avatars";
import { formatDate } from "@/lib/format";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { AppShell } from "@/components/AppShell";
import {
  EnrollmentStatusBadge,
  StudentStatusBadge,
} from "@/components/ui/Badge";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import {
  AnimatedNumber,
  PersonAvatar,
} from "@/components/ui/LiquidGlassDefs";
import { EASE_OUT_EXPO } from "@/components/ui/MotionPrimitives";
import { Skeleton } from "@/components/ui/Skeleton";
import type { CourseDto, EnrollmentDto, StudentDashboardDto } from "@/types/api";

export function StudentDashboardView() {
  const { user } = useAuth();
  const toast = useToast();
  const [dashboard, setDashboard] = useState<StudentDashboardDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [enrollingIds, setEnrollingIds] = useState<Record<number, boolean>>({});
  const requestIdRef = useRef(0);

  const fetchStudentDashboard = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get<StudentDashboardDto>("/dashboard/student");
      if (requestIdRef.current !== reqId) return;
      setDashboard(data);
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
    void fetchStudentDashboard();
  }, [fetchStudentDashboard]);

  const handleSelfEnroll = async (course: CourseDto) => {
    if (enrollingIds[course.id]) return;
    setEnrollingIds((prev) => ({ ...prev, [course.id]: true }));
    try {
      await api.post<EnrollmentDto>("/enrollments/self-enroll", {
        courseId: course.id,
      });
      toast.success(
        `Enrolled in ${course.courseCode}`,
        `You are now enrolled in ${course.title}.`
      );
      await fetchStudentDashboard();
    } catch (err) {
      toast.error("Enrollment failed", extractApiError(err).message);
    } finally {
      setEnrollingIds((prev) => {
        const next = { ...prev };
        delete next[course.id];
        return next;
      });
    }
  };

  const fullName = dashboard
    ? `${dashboard.student.firstName} ${dashboard.student.lastName}`.trim()
    : user?.fullName || "Student";

  const firstName =
    dashboard?.student?.firstName ||
    user?.fullName?.split(/\s+/)[0] ||
    "Student";

  const kpiCards = dashboard
    ? [
        {
          label: "Enrolled Courses",
          numericValue: dashboard.enrolledCoursesCount,
          decimals: 0,
          isNull: false,
          helper: "Active semester registrations",
          icon: BookOpen,
          accent:
            "bg-navy-50 text-navy-700 ring-navy-200/80 dark:bg-navy-500/25 dark:text-navy-100 dark:ring-navy-200/20",
        },
        {
          label: "Completed Courses",
          numericValue: dashboard.completedCoursesCount,
          decimals: 0,
          isNull: false,
          helper: "Finished academic courses",
          icon: CheckCircle2,
          accent:
            "bg-emerald-50 text-emerald-700 ring-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25",
        },
        {
          label: "Total Credits",
          numericValue: dashboard.totalCredits,
          decimals: 0,
          isNull: false,
          helper: "Enrolled credit hours",
          icon: Layers,
          accent:
            "bg-gold-50 text-gold-700 ring-gold-400/40 dark:bg-gold-500/15 dark:text-gold-400 dark:ring-gold-400/25",
        },
        {
          label: "My GPA",
          numericValue: dashboard.student.gpa ?? 0,
          decimals: 2,
          isNull: dashboard.student.gpa === null,
          helper: "Out of 4.00 academic scale",
          icon: Award,
          accent:
            "bg-navy-800 text-gold-400 ring-gold-400/30 dark:bg-navy-600/85 dark:text-gold-400 dark:ring-gold-400/30",
        },
      ]
    : [];

  return (
    <AppShell
      title="My Academic Portal"
      headerAction={
        <button
          type="button"
          onClick={fetchStudentDashboard}
          disabled={loading}
          className="btn-modern liquid-glass inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-navy-800 hover:bg-ivory-50/90 disabled:opacity-50 dark:text-ivory-100 dark:hover:bg-white/10"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
          />
          Refresh
        </button>
      }
    >
      {error && (
        <div className="mb-6">
          <ErrorBanner message={error} onRetry={fetchStudentDashboard} />
        </div>
      )}

      {loading && !dashboard ? (
        <div className="space-y-6">
          <Skeleton className="h-44 rounded-[1.75rem]" />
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
          <Skeleton className="h-64 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      ) : dashboard ? (
        <div className="space-y-6">
          {/* Editorial Student Welcome Banner with Campus Courtyard Photography */}
          <m.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.36, ease: EASE_OUT_EXPO }}
            className="relative overflow-hidden rounded-[1.75rem] border border-navy-900/10 shadow-xl dark:border-white/15"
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
              <div className="absolute inset-0 bg-gradient-to-r from-[#070E1D]/70 via-[#0F1E3C]/48 to-[#0F1E3C]/20 dark:from-[#070E1D]/88 dark:via-[#0B1730]/75 dark:to-[#070E1D]/55" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#070E1D]/38 via-transparent to-transparent dark:from-[#070E1D]/60" />
            </div>

            <div className="relative z-10 p-5 sm:p-7">
              <div className="liquid-glass-photo flex flex-col justify-between gap-5 rounded-2xl p-5 sm:flex-row sm:items-center sm:p-6">
                <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
                  <PersonAvatar
                    name={fullName}
                    email={dashboard.student.email}
                    role="STUDENT"
                    size="xl"
                    className="shrink-0 ring-2 ring-ivory-50/90 shadow-lg dark:ring-gold-400/40"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-navy-800 px-3 py-0.5 font-mono text-xs font-semibold text-ivory-50 ring-1 ring-inset ring-gold-400/25 dark:bg-navy-600 dark:text-ivory-50">
                        <GraduationCap className="h-3.5 w-3.5 text-gold-400" />
                        {dashboard.student.studentCode}
                      </span>
                      <StudentStatusBadge status={dashboard.student.status} />
                    </div>
                    <h2 className="mt-2.5 font-serif text-2xl font-semibold tracking-tight text-navy-900 dark:text-ivory-50 sm:text-3xl">
                      Welcome back, {firstName}
                    </h2>
                    <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-navy-800/75 dark:text-ivory-200/75">
                      <span className="font-semibold text-navy-900 dark:text-ivory-50">
                        {fullName}
                      </span>
                      <span>{dashboard.student.email}</span>
                      <span className="inline-flex items-center gap-1 font-medium text-navy-700 dark:text-gold-400">
                        <Calendar className="h-3.5 w-3.5" />
                        Enrolled {formatDate(dashboard.student.enrollmentDate)}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 sm:shrink-0">
                  <Link
                    href="/courses"
                    className="btn-editorial-primary btn-modern glass-sweep inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold shadow-lg"
                  >
                    <BookOpen className="h-4 w-4 text-gold-400" />
                    Browse All Courses
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </m.section>

          {/* 4 Student-Focused Editorial Liquid Glass KPI Cards */}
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
                    delay: idx * 0.06,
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
                        {card.isNull ? (
                          "—"
                        ) : (
                          <AnimatedNumber
                            value={card.numericValue}
                            decimals={card.decimals}
                          />
                        )}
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

          {/* My Enrolled Courses */}
          <section className="liquid-glass-panel overflow-hidden rounded-2xl">
            <div className="flex items-center justify-between border-b border-navy-900/10 px-6 py-4 dark:border-white/10">
              <div>
                <h2 className="font-serif text-lg font-semibold tracking-tight text-navy-900 dark:text-ivory-50">
                  My Enrolled Courses
                </h2>
                <p className="mt-0.5 text-xs text-navy-800/65 dark:text-ivory-200/65">
                  Your current and completed course registrations with grades
                </p>
              </div>
              <span className="rounded-lg bg-navy-50 px-2.5 py-1 text-xs font-semibold text-navy-800 ring-1 ring-inset ring-navy-200/80 dark:bg-navy-500/20 dark:text-navy-100 dark:ring-navy-200/20">
                {dashboard.enrollments.length}{" "}
                {dashboard.enrollments.length === 1 ? "course" : "courses"}
              </span>
            </div>

            {dashboard.enrollments.length === 0 ? (
              <div className="px-6 py-10 text-center">
                <p className="text-sm font-medium text-navy-900 dark:text-ivory-50">
                  You have not enrolled in any courses yet.
                </p>
                <p className="mt-1 text-xs text-navy-800/65 dark:text-ivory-200/65">
                  Choose an open course below to enroll instantly.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-navy-900/10 bg-ivory-100/75 text-[11px] font-semibold uppercase tracking-widest text-navy-900/55 dark:border-white/10 dark:bg-navy-900/55 dark:text-ivory-200/55">
                      <th className="px-6 py-3">Code</th>
                      <th className="px-4 py-3">Course</th>
                      <th className="px-4 py-3">Instructor</th>
                      <th className="px-4 py-3">Credits</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-6 py-3 text-right">Grade</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-navy-900/10 dark:divide-white/10">
                    {dashboard.enrollments.map((enrollment) => (
                      <tr
                        key={enrollment.id}
                        className="transition-colors hover:bg-ivory-50/75 dark:hover:bg-white/5"
                      >
                        <td className="px-6 py-3.5">
                          <span className="rounded-md bg-navy-800 px-2 py-0.5 font-mono text-xs font-semibold text-ivory-50 dark:bg-navy-600 dark:text-ivory-50">
                            {enrollment.courseCode}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-navy-900 dark:text-ivory-50">
                            {enrollment.courseTitle}
                          </p>
                          <p className="text-xs text-navy-800/60 dark:text-ivory-200/60">
                            {enrollment.semester}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2 text-navy-800/80 dark:text-ivory-200/85">
                            <PersonAvatar
                              name={enrollment.instructorName}
                              role="INSTRUCTOR"
                              size="xs"
                            />
                            <span className="truncate">
                              {enrollment.instructorName}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-navy-800 dark:text-ivory-100">
                          {enrollment.credits}
                        </td>
                        <td className="px-4 py-3.5">
                          <EnrollmentStatusBadge status={enrollment.status} />
                        </td>
                        <td className="px-6 py-3.5 text-right">
                          <span className="inline-flex min-w-[2.25rem] items-center justify-center rounded-lg bg-gold-50 px-2 py-0.5 text-xs font-bold text-gold-700 ring-1 ring-inset ring-gold-400/35 dark:bg-gold-500/15 dark:text-gold-400 dark:ring-gold-400/25">
                            {enrollment.grade || "—"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Available Courses */}
          <section className="liquid-glass-panel rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-lg font-semibold tracking-tight text-navy-900 dark:text-ivory-50">
                  Available Courses
                </h2>
                <p className="mt-0.5 text-xs text-navy-800/65 dark:text-ivory-200/65">
                  Open courses you can join right now with one-click enrollment
                </p>
              </div>
              <Link
                href="/courses"
                className="inline-flex items-center gap-1 text-xs font-semibold text-navy-700 transition-colors hover:text-navy-900 dark:text-gold-400 dark:hover:text-gold-100"
              >
                <span>Full course catalog</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {dashboard.availableCourses.length === 0 ? (
              <div className="mt-5 rounded-xl border border-dashed border-navy-900/15 bg-ivory-100/60 px-4 py-8 text-center text-sm text-navy-800/60 dark:border-white/15 dark:bg-navy-900/45 dark:text-ivory-200/60">
                You are already enrolled in all currently open courses!
              </div>
            ) : (
              <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {dashboard.availableCourses.map((course, idx) => {
                  const seatsLeft = Math.max(
                    0,
                    course.maxCapacity - course.enrolledCount
                  );
                  const isFull = seatsLeft === 0;
                  const isEnrolling = Boolean(enrollingIds[course.id]);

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
                      className="liquid-glass-card relative flex flex-col justify-between overflow-hidden rounded-2xl p-4"
                    >
                      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-navy-800 via-navy-600 to-gold-500 opacity-85" />

                      <div className="pt-1">
                        <div className="flex items-center gap-2">
                          <span className="rounded-lg bg-navy-800 px-2.5 py-1 font-mono text-xs font-bold text-ivory-50 dark:bg-navy-600 dark:text-ivory-50">
                            {course.courseCode}
                          </span>
                          <span className="rounded-lg bg-ivory-200/80 px-2 py-0.5 text-[11px] font-semibold text-navy-800 dark:bg-white/10 dark:text-ivory-200">
                            {course.credits} cr
                          </span>
                        </div>

                        <h3 className="mt-3 font-serif text-base font-semibold leading-snug text-navy-900 dark:text-ivory-50">
                          {course.title}
                        </h3>

                        <div className="mt-3 space-y-2 text-xs text-navy-800/75 dark:text-ivory-200/75">
                          <div className="flex items-center gap-2">
                            <PersonAvatar
                              name={course.instructorName}
                              role="INSTRUCTOR"
                              size="xs"
                            />
                            <span className="truncate">
                              {course.instructorName}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-navy-800/60 dark:text-ivory-200/60">
                              <Calendar className="h-3.5 w-3.5 shrink-0 text-navy-800/45 dark:text-gold-400/75" />
                              {course.semester}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 font-semibold ${
                                isFull
                                  ? "text-rose-600 dark:text-rose-400"
                                  : seatsLeft <= 5
                                    ? "text-gold-700 dark:text-gold-400"
                                    : "text-emerald-700 dark:text-emerald-300"
                              }`}
                            >
                              <Users className="h-3.5 w-3.5" />
                              {isFull ? "Full" : `${seatsLeft} seats left`}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 border-t border-navy-900/10 pt-3.5 dark:border-white/10">
                        {isFull ? (
                          <span className="inline-flex w-full items-center justify-center rounded-xl bg-ivory-200/70 px-3 py-2 text-xs font-semibold text-navy-800/55 dark:bg-white/10 dark:text-ivory-200/55">
                            Course Full
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={isEnrolling}
                            onClick={() => handleSelfEnroll(course)}
                            className="btn-editorial-primary btn-modern glass-sweep inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold shadow-sm disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {isEnrolling ? (
                              <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                Enrolling…
                              </>
                            ) : (
                              <>
                                <Plus className="h-3.5 w-3.5 text-gold-400" />
                                Enroll
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </m.article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      ) : null}
    </AppShell>
  );
}
