"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Award,
  BookOpen,
  ClipboardList,
  CreditCard,
  DollarSign,
  FolderOpen,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import api, { extractApiError } from "@/lib/api";
import {
  formatCurrency,
  formatDate,
  formatGpa,
  getCapacityBarColor,
  getCapacityPercent,
  STUDENT_STATUSES,
} from "@/lib/format";
import { useAuth } from "@/context/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AppShell } from "@/components/AppShell";
import { StudentDashboardView } from "@/components/dashboard/StudentDashboardView";
import { StudentStatusBadge } from "@/components/ui/Badge";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { Skeleton } from "@/components/ui/Skeleton";
import type { DashboardStatsDto, StudentStatus } from "@/types/api";

const STATUS_BAR_COLORS: Record<StudentStatus, string> = {
  ACTIVE: "bg-emerald-500",
  GRADUATED: "bg-indigo-500",
  INACTIVE: "bg-slate-400",
  SUSPENDED: "bg-rose-500",
};

function StaffDashboardContent() {
  const { user, hasRole } = useAuth();
  const isInstructor = user?.role === "INSTRUCTOR";
  const isAdmin = hasRole("ADMIN");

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

  const kpiCards = stats
    ? isInstructor
      ? [
          {
            label: "My Courses",
            value: stats.totalCourses.toLocaleString(),
            helper: `${stats.openCourses} open for enrollment`,
            icon: BookOpen,
            accent: "bg-sky-50 text-sky-600 ring-sky-100",
          },
          {
            label: "My Students",
            value: stats.totalStudents.toLocaleString(),
            helper: `${stats.activeStudents} currently active`,
            icon: Users,
            accent: "bg-indigo-50 text-indigo-600 ring-indigo-100",
          },
          {
            label: "Enrollments",
            value: stats.totalEnrollments.toLocaleString(),
            helper: "Across your assigned courses",
            icon: ClipboardList,
            accent: "bg-violet-50 text-violet-600 ring-violet-100",
          },
          {
            label: "Avg GPA",
            value: formatGpa(stats.averageGpa),
            helper: "Out of 4.00 academic scale",
            icon: Award,
            accent: "bg-amber-50 text-amber-600 ring-amber-100",
          },
          {
            label: "Course Revenue",
            value: formatCurrency(stats.totalRevenue),
            helper: `${stats.totalPayments} paid ${
              stats.totalPayments === 1 ? "transaction" : "transactions"
            }`,
            icon: DollarSign,
            accent: "bg-emerald-50 text-emerald-600 ring-emerald-100",
          },
        ]
      : [
          {
            label: "Total Revenue",
            value: formatCurrency(stats.totalRevenue),
            helper: `${stats.totalPayments} completed ${
              stats.totalPayments === 1 ? "payment" : "payments"
            }`,
            icon: DollarSign,
            accent: "bg-emerald-50 text-emerald-600 ring-emerald-100",
          },
          {
            label: "Total Students",
            value: stats.totalStudents.toLocaleString(),
            helper: `${stats.activeStudents} currently active`,
            icon: Users,
            accent: "bg-indigo-50 text-indigo-600 ring-indigo-100",
          },
          {
            label: "Active Students",
            value: stats.activeStudents.toLocaleString(),
            helper:
              stats.totalStudents > 0
                ? `${Math.round(
                    (stats.activeStudents / stats.totalStudents) * 100
                  )}% of student body`
                : "No students yet",
            icon: UserCheck,
            accent: "bg-teal-50 text-teal-600 ring-teal-100",
          },
          {
            label: "Total Courses",
            value: stats.totalCourses.toLocaleString(),
            helper: `${stats.openCourses} open for registration`,
            icon: BookOpen,
            accent: "bg-sky-50 text-sky-600 ring-sky-100",
          },
          {
            label: "Open Courses",
            value: stats.openCourses.toLocaleString(),
            helper:
              stats.totalCourses > 0
                ? `${Math.round(
                    (stats.openCourses / stats.totalCourses) * 100
                  )}% of catalog open`
                : "No courses yet",
            icon: FolderOpen,
            accent: "bg-cyan-50 text-cyan-600 ring-cyan-100",
          },
          {
            label: "Total Enrollments",
            value: stats.totalEnrollments.toLocaleString(),
            helper: "Active & recorded registrations",
            icon: ClipboardList,
            accent: "bg-violet-50 text-violet-600 ring-violet-100",
          },
          {
            label: "Average GPA",
            value: formatGpa(stats.averageGpa),
            helper: "Out of 4.00 academic scale",
            icon: Award,
            accent: "bg-amber-50 text-amber-600 ring-amber-100",
          },
        ]
    : [];

  return (
    <AppShell
      title={isInstructor ? "Instructor Dashboard" : "Admin Overview"}
      subtitle={
        isInstructor
          ? "Showing metrics for your assigned courses and enrolled students."
          : `Welcome back, ${
              user?.fullName ?? "Admin"
            }. Here is the live system-wide snapshot of students, courses, enrollments, and tuition revenue.`
      }
      headerAction={
        <button
          type="button"
          onClick={fetchStats}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
          />
          Refresh
        </button>
      }
    >
      {/* Role-aware Quick Actions */}
      <div className="mb-6 flex flex-wrap items-center gap-2.5">
        <Link
          href="/students"
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700"
        >
          <Users className="h-3.5 w-3.5" />
          {isInstructor ? "My Students" : "Manage Students"}
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
        <Link
          href="/courses"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm transition-colors hover:border-indigo-200 hover:bg-indigo-50/40 hover:text-indigo-700"
        >
          <BookOpen className="h-3.5 w-3.5" />
          {isInstructor ? "My Courses" : "Manage Courses"}
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
        <Link
          href="/payments"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm transition-colors hover:border-indigo-200 hover:bg-indigo-50/40 hover:text-indigo-700"
        >
          <CreditCard className="h-3.5 w-3.5" />
          {isInstructor ? "Course Payments" : "Payments & Revenue"}
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
        {isAdmin && (
          <Link
            href="/users"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm transition-colors hover:border-indigo-200 hover:bg-indigo-50/40 hover:text-indigo-700"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Manage Users
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>

      {error && (
        <div className="mb-6">
          <ErrorBanner message={error} onRetry={fetchStats} />
        </div>
      )}

      {loading && !stats ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: isInstructor ? 5 : 7 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card"
              >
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
          {/* KPI Cards */}
          <section
            aria-label="Key Performance Indicators"
            className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${
              isInstructor ? "lg:grid-cols-3 xl:grid-cols-5" : "lg:grid-cols-3 xl:grid-cols-4"
            }`}
          >
            {kpiCards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className="group rounded-2xl border border-slate-200/90 bg-white p-5 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-card-hover"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        {card.label}
                      </p>
                      <p className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                        {card.value}
                      </p>
                    </div>
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${card.accent}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>
                  <p className="mt-3 text-xs text-slate-500">{card.helper}</p>
                </div>
              );
            })}
          </section>

          {/* Breakdown Charts */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Students by Status */}
            <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-card lg:col-span-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900">
                    {isInstructor
                      ? "My Students by Status"
                      : "Students by Status"}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {isInstructor
                      ? "Standing of students enrolled in your courses"
                      : "Distribution across enrollment lifecycle stages"}
                  </p>
                </div>
                <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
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
                        <span className="font-semibold text-slate-700">
                          {count}{" "}
                          <span className="font-normal text-slate-400">
                            ({pct}%)
                          </span>
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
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

            {/* Top Courses / Capacity Utilization */}
            <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-card lg:col-span-7">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900">
                    {isInstructor
                      ? "My Course Capacity"
                      : "Course Capacity Utilization"}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {isInstructor
                      ? "Enrolled seats across your assigned courses"
                      : "Top courses by enrolled seats vs maximum capacity"}
                  </p>
                </div>
                <Link
                  href="/courses"
                  className="text-xs font-semibold text-indigo-600 transition-colors hover:text-indigo-700"
                >
                  {isInstructor ? "My courses →" : "All courses →"}
                </Link>
              </div>

              {!stats.topCourses || stats.topCourses.length === 0 ? (
                <div className="mt-6 rounded-xl border border-dashed border-slate-200 bg-slate-50/50 py-10 text-center text-sm text-slate-500">
                  {isInstructor
                    ? "No courses are currently assigned to you."
                    : "No courses available yet."}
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
                            <span className="mr-2 rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-indigo-700">
                              {course.courseCode}
                            </span>
                            <span className="text-sm font-semibold text-slate-800">
                              {course.title}
                            </span>
                            <span className="ml-2 hidden text-xs text-slate-400 sm:inline">
                              · {course.department}
                            </span>
                          </div>
                          <span className="shrink-0 text-xs font-semibold text-slate-700">
                            {course.enrolledCount}/{course.maxCapacity}{" "}
                            <span className="font-normal text-slate-400">
                              ({pct}%)
                            </span>
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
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
          <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-card">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  {isInstructor ? "Recent Enrolled Students" : "Recent Students"}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {isInstructor
                    ? "Students recently enrolled in your assigned courses"
                    : "Latest additions to the student directory"}
                </p>
              </div>
              <Link
                href="/students"
                className="text-xs font-semibold text-indigo-600 transition-colors hover:text-indigo-700"
              >
                View all →
              </Link>
            </div>

            {!stats.recentStudents || stats.recentStudents.length === 0 ? (
              <div className="px-6 py-10 text-center text-sm text-slate-500">
                {isInstructor
                  ? "No students are enrolled in your courses yet."
                  : "No recent student records found."}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <th className="px-6 py-3">Student</th>
                      <th className="px-4 py-3">Code</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">GPA</th>
                      <th className="px-4 py-3">Courses</th>
                      <th className="px-6 py-3 text-right">Enrolled Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {stats.recentStudents.map((student) => (
                      <tr
                        key={student.id}
                        className="transition-colors hover:bg-slate-50/80"
                      >
                        <td className="px-6 py-3.5">
                          <p className="font-semibold text-slate-900">
                            {student.firstName} {student.lastName}
                          </p>
                          <p className="text-xs text-slate-500">
                            {student.email}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs font-semibold text-slate-700">
                          {student.studentCode}
                        </td>
                        <td className="px-4 py-3.5">
                          <StudentStatusBadge status={student.status} />
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-slate-800">
                          {formatGpa(student.gpa)}
                        </td>
                        <td className="px-4 py-3.5 text-slate-600">
                          {student.enrolledCoursesCount}
                        </td>
                        <td className="px-6 py-3.5 text-right text-xs text-slate-500">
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
  return <StaffDashboardContent />;
}

export default function DashboardPage() {
  return (
    <ProtectedRoute>
      <RoleAwareDashboard />
    </ProtectedRoute>
  );
}
