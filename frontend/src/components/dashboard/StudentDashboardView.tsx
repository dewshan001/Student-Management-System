"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Award,
  BookOpen,
  Calendar,
  CreditCard,
  DollarSign,
  GraduationCap,
  Layers,
  Receipt,
  RefreshCw,
  UserCheck,
  Users,
} from "lucide-react";
import api, { extractApiError } from "@/lib/api";
import {
  formatCurrency,
  formatDate,
  formatGpa,
  formatPaymentMethod,
} from "@/lib/format";
import { useAuth } from "@/context/AuthContext";
import { AppShell } from "@/components/AppShell";
import {
  EnrollmentStatusBadge,
  PaymentStatusBadge,
  StudentStatusBadge,
} from "@/components/ui/Badge";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { Skeleton } from "@/components/ui/Skeleton";
import { PaymentEnrollModal } from "@/components/payments/PaymentEnrollModal";
import type { CourseDto, StudentDashboardDto } from "@/types/api";

export function StudentDashboardView() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState<StudentDashboardDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [checkoutCourse, setCheckoutCourse] = useState<CourseDto | null>(null);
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

  const firstName =
    dashboard?.student?.firstName ||
    user?.fullName?.split(/\s+/)[0] ||
    "Student";

  const kpiCards = dashboard
    ? [
        {
          label: "My Enrolled Courses",
          value: dashboard.enrolledCoursesCount.toLocaleString(),
          helper:
            dashboard.completedCoursesCount > 0
              ? `${dashboard.completedCoursesCount} completed`
              : "Active semester courses",
          icon: BookOpen,
          accent: "bg-indigo-50 text-indigo-600 ring-indigo-100",
        },
        {
          label: "Total Credits",
          value: dashboard.totalCredits.toLocaleString(),
          helper: "Enrolled credit hours",
          icon: Layers,
          accent: "bg-sky-50 text-sky-600 ring-sky-100",
        },
        {
          label: "My GPA",
          value: formatGpa(dashboard.student.gpa),
          helper: "Out of 4.00 academic scale",
          icon: Award,
          accent: "bg-amber-50 text-amber-600 ring-amber-100",
        },
        {
          label: "Total Paid",
          value: formatCurrency(dashboard.totalPaid),
          helper: `${dashboard.paymentsCount} ${
            dashboard.paymentsCount === 1 ? "payment receipt" : "payment receipts"
          }`,
          icon: DollarSign,
          accent: "bg-emerald-50 text-emerald-600 ring-emerald-100",
        },
      ]
    : [];

  return (
    <AppShell
      title="My Academic Portal"
      headerAction={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchStudentDashboard}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
          <Link
            href="/courses"
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700"
          >
            <BookOpen className="h-3.5 w-3.5" />
            Browse Courses
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      }
    >
      {error && (
        <div className="mb-6">
          <ErrorBanner message={error} onRetry={fetchStudentDashboard} />
        </div>
      )}

      {loading && !dashboard ? (
        <div className="space-y-6">
          <Skeleton className="h-28 rounded-2xl" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card"
              >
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
          {/* Personal Student Header */}
          <section className="rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-600 via-indigo-600 to-violet-600 p-6 text-white shadow-card">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 font-mono text-xs font-semibold text-white ring-1 ring-inset ring-white/25">
                    <GraduationCap className="h-3.5 w-3.5" />
                    {dashboard.student.studentCode}
                  </span>
                  <div className="rounded-full bg-white px-0.5 py-0.5">
                    <StudentStatusBadge status={dashboard.student.status} />
                  </div>
                </div>
                <h2 className="mt-3 font-display text-2xl font-bold tracking-tight">
                  Welcome back, {firstName}
                </h2>
                <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-indigo-100">
                  <span>{dashboard.student.email}</span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    Enrolled {formatDate(dashboard.student.enrollmentDate)}
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  href="/courses"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-indigo-700 shadow-sm transition-colors hover:bg-indigo-50"
                >
                  <BookOpen className="h-4 w-4" />
                  Browse Courses
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href="/payments"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-white/20"
                >
                  <Receipt className="h-4 w-4" />
                  My Receipts
                </Link>
              </div>
            </div>
          </section>

          {/* 4 Student-Focused KPI Cards ONLY */}
          <section
            aria-label="My Academic Summary"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            {kpiCards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-card-hover"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        {card.label}
                      </p>
                      <p className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900">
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

          {/* My Enrolled Courses */}
          <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-card">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  My Enrolled Courses
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Your current and completed course registrations with payment
                  confirmations
                </p>
              </div>
              <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                {dashboard.enrollments.length}{" "}
                {dashboard.enrollments.length === 1 ? "course" : "courses"}
              </span>
            </div>

            {dashboard.enrollments.length === 0 ? (
              <div className="px-6 py-10 text-center">
                <p className="text-sm font-medium text-slate-700">
                  You have not enrolled in any courses yet.
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Choose an open course below to pay the fee and enroll
                  instantly.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <th className="px-6 py-3">Course</th>
                      <th className="px-4 py-3">Instructor</th>
                      <th className="px-4 py-3">Semester</th>
                      <th className="px-4 py-3">Credits</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Grade</th>
                      <th className="px-6 py-3 text-right">Payment Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {dashboard.enrollments.map((enrollment) => (
                      <tr
                        key={enrollment.id}
                        className="transition-colors hover:bg-slate-50/80"
                      >
                        <td className="px-6 py-3.5">
                          <div className="flex items-center gap-2">
                            <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-xs font-bold text-indigo-700">
                              {enrollment.courseCode}
                            </span>
                            <span className="font-semibold text-slate-900">
                              {enrollment.courseTitle}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-slate-700">
                          {enrollment.instructorName}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-600">
                          {enrollment.semester}
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-slate-700">
                          {enrollment.credits}
                        </td>
                        <td className="px-4 py-3.5">
                          <EnrollmentStatusBadge status={enrollment.status} />
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="inline-flex min-w-[2.25rem] items-center justify-center rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700">
                            {enrollment.grade || "—"}
                          </span>
                        </td>
                        <td className="px-6 py-3.5 text-right">
                          <PaymentStatusBadge
                            status={enrollment.paymentStatus}
                            reference={enrollment.transactionReference}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Available Courses to Enroll */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  Available Courses to Enroll
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Open courses you can join right now with instant tuition
                  checkout
                </p>
              </div>
              <Link
                href="/courses"
                className="text-xs font-semibold text-indigo-600 transition-colors hover:text-indigo-700"
              >
                Full course catalog →
              </Link>
            </div>

            {dashboard.availableCourses.length === 0 ? (
              <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-4 py-8 text-center text-sm text-slate-500">
                You are already enrolled in all currently open courses!
              </div>
            ) : (
              <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {dashboard.availableCourses.map((course) => {
                  const seatsLeft = Math.max(
                    0,
                    course.maxCapacity - course.enrolledCount
                  );
                  const isFull = seatsLeft === 0;

                  return (
                    <article
                      key={course.id}
                      className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-slate-50/40 p-4 transition-all hover:border-indigo-200 hover:bg-white hover:shadow-card"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="rounded-lg bg-indigo-50 px-2.5 py-1 font-mono text-xs font-bold text-indigo-700">
                              {course.courseCode}
                            </span>
                            <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                              {course.credits} cr
                            </span>
                          </div>
                          <span className="rounded-lg bg-emerald-50 px-2.5 py-1 font-display text-sm font-bold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                            {formatCurrency(course.fee)}
                          </span>
                        </div>

                        <h3 className="mt-3 font-display text-sm font-bold text-slate-900">
                          {course.title}
                        </h3>

                        <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                          <div className="flex items-center gap-1.5">
                            <UserCheck className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            <span className="truncate">
                              {course.instructorName}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5">
                              <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                              {course.semester}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 font-semibold ${
                                isFull
                                  ? "text-rose-600"
                                  : seatsLeft <= 5
                                    ? "text-amber-600"
                                    : "text-emerald-700"
                              }`}
                            >
                              <Users className="h-3.5 w-3.5" />
                              {isFull ? "Full" : `${seatsLeft} seats left`}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 border-t border-slate-200/70 pt-3.5">
                        {isFull ? (
                          <span className="inline-flex w-full items-center justify-center rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-500">
                            Course Full
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setCheckoutCourse(course)}
                            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700"
                          >
                            <CreditCard className="h-3.5 w-3.5" />
                            Pay &amp; Enroll ({formatCurrency(course.fee)})
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* My Recent Payments */}
          <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-card">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  My Recent Payments
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Latest tuition receipts and payment references
                </p>
              </div>
              <Link
                href="/payments"
                className="text-xs font-semibold text-indigo-600 transition-colors hover:text-indigo-700"
              >
                All receipts →
              </Link>
            </div>

            {dashboard.recentPayments.length === 0 ? (
              <div className="px-6 py-8 text-center text-sm text-slate-500">
                No payment receipts yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {dashboard.recentPayments.map((payment) => (
                  <div
                    key={payment.id}
                    className="flex flex-col justify-between gap-3 px-6 py-3.5 transition-colors hover:bg-slate-50/80 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-xs font-bold text-indigo-700">
                          {payment.courseCode}
                        </span>
                        <span className="truncate text-sm font-semibold text-slate-900">
                          {payment.courseTitle}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                        <span>
                          {formatPaymentMethod(payment.paymentMethod)}
                          {payment.cardLast4 && (
                            <span className="ml-1 font-mono text-slate-700">
                              •••• {payment.cardLast4}
                            </span>
                          )}
                        </span>
                        <span className="font-mono text-slate-600">
                          {payment.transactionReference}
                        </span>
                        <span>{formatDate(payment.paidAt)}</span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                      <span className="font-display text-sm font-bold text-slate-900">
                        {formatCurrency(payment.amount, payment.currency)}
                      </span>
                      <PaymentStatusBadge status={payment.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : null}

      <PaymentEnrollModal
        course={checkoutCourse}
        open={Boolean(checkoutCourse)}
        onClose={() => setCheckoutCourse(null)}
        onSuccess={() => {
          void fetchStudentDashboard();
        }}
      />
    </AppShell>
  );
}
