"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  CreditCard,
  DollarSign,
  Receipt,
  RefreshCw,
  Search,
  TrendingUp,
} from "lucide-react";
import api, { extractApiError } from "@/lib/api";
import {
  formatCurrency,
  formatDateTime,
  formatPaymentMethod,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
} from "@/lib/format";
import { useAuth } from "@/context/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AppShell } from "@/components/AppShell";
import { PaymentStatusBadge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { TableSkeleton } from "@/components/ui/Skeleton";
import type { PaymentDto, PaymentMethod, PaymentStatus } from "@/types/api";

function PaymentsContent() {
  const { hasRole } = useAuth();
  const isStudent = hasRole("STUDENT");
  const isInstructor = hasRole("INSTRUCTOR");
  const isAdmin = hasRole("ADMIN");

  const [payments, setPayments] = useState<PaymentDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [methodFilter, setMethodFilter] = useState<"ALL" | PaymentMethod>(
    "ALL"
  );
  const [statusFilter, setStatusFilter] = useState<"ALL" | PaymentStatus>(
    "ALL"
  );
  const requestIdRef = useRef(0);

  const fetchPayments = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get<PaymentDto[]>("/payments");
      if (requestIdRef.current !== reqId) return;
      setPayments(data);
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
    void fetchPayments();
  }, [fetchPayments]);

  const filteredPayments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((p) => {
      const matchesMethod =
        methodFilter === "ALL" || p.paymentMethod === methodFilter;
      const matchesStatus = statusFilter === "ALL" || p.status === statusFilter;
      const matchesQuery =
        !q ||
        p.transactionReference.toLowerCase().includes(q) ||
        p.courseCode.toLowerCase().includes(q) ||
        p.courseTitle.toLowerCase().includes(q) ||
        p.studentName.toLowerCase().includes(q) ||
        p.studentCode.toLowerCase().includes(q) ||
        formatPaymentMethod(p.paymentMethod).toLowerCase().includes(q);
      return matchesMethod && matchesStatus && matchesQuery;
    });
  }, [payments, search, methodFilter, statusFilter]);

  const summary = useMemo(() => {
    const paidItems = payments.filter((p) => p.status === "PAID");
    const totalAmount = paidItems.reduce(
      (sum, item) => sum + Number(item.amount ?? 0),
      0
    );
    const uniqueCourses = new Set(paidItems.map((p) => p.courseId)).size;
    const avgAmount = paidItems.length > 0 ? totalAmount / paidItems.length : 0;
    return {
      totalAmount,
      totalCount: payments.length,
      paidCount: paidItems.length,
      uniqueCourses,
      avgAmount,
    };
  }, [payments]);

  const pageTitle = isStudent
    ? "My Payment Receipts"
    : isInstructor
      ? "Course Payments"
      : "All Payments & Revenue";

  const pageSubtitle = isStudent
    ? "Review your completed course tuition payments and transaction receipts."
    : isInstructor
      ? "Payments received from students enrolled in your assigned courses."
      : "Complete tuition revenue ledger and transaction receipts across all students and courses.";

  const hasActiveFilters =
    search.trim() !== "" || methodFilter !== "ALL" || statusFilter !== "ALL";

  return (
    <AppShell
      title={pageTitle}
      subtitle={pageSubtitle}
      headerAction={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchPayments}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
          {isStudent && (
            <Link
              href="/courses"
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Browse Courses
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      }
    >
      {/* Role-Specific Summary Strip */}
      <div
        className={`mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 ${
          isAdmin ? "xl:grid-cols-4" : isInstructor ? "lg:grid-cols-3" : ""
        }`}
      >
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-card">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {isStudent
                  ? "Total Paid"
                  : isInstructor
                    ? "Course Revenue"
                    : "Total Revenue"}
              </p>
              <p className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900">
                {formatCurrency(summary.totalAmount)}
              </p>
            </div>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-100">
              <DollarSign className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-2.5 text-xs text-slate-500">
            {isStudent
              ? "Confirmed tuition paid across enrolled courses"
              : isInstructor
                ? "Verified tuition across your assigned courses"
                : "Verified tuition revenue system-wide"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-card">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Completed Payments
              </p>
              <p className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900">
                {summary.paidCount.toLocaleString()}
              </p>
            </div>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-100">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-2.5 text-xs text-slate-500">
            {summary.totalCount} total{" "}
            {summary.totalCount === 1 ? "receipt" : "receipts"} recorded
          </p>
        </div>

        {isInstructor && (
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-card">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Courses with Payments
                </p>
                <p className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900">
                  {summary.uniqueCourses.toLocaleString()}
                </p>
              </div>
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 ring-1 ring-inset ring-sky-100">
                <BookOpen className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-2.5 text-xs text-slate-500">
              Assigned courses with paid enrollments
            </p>
          </div>
        )}

        {isAdmin && (
          <>
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-card">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Total Transactions
                  </p>
                  <p className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900">
                    {summary.totalCount.toLocaleString()}
                  </p>
                </div>
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 ring-1 ring-inset ring-violet-100">
                  <Receipt className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-2.5 text-xs text-slate-500">
                All payment ledger entries
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-card">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Average Payment
                  </p>
                  <p className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900">
                    {formatCurrency(summary.avgAmount)}
                  </p>
                </div>
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 ring-1 ring-inset ring-amber-100">
                  <TrendingUp className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-2.5 text-xs text-slate-500">
                Average per completed transaction
              </p>
            </div>
          </>
        )}
      </div>

      {/* Filters Toolbar */}
      <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              isStudent
                ? "Search by course code, title, or reference (PAY-…)…"
                : "Search by student, course, or reference (PAY-…)…"
            }
            aria-label="Search payments"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter by payment method"
            value={methodFilter}
            onChange={(e) =>
              setMethodFilter(e.target.value as "ALL" | PaymentMethod)
            }
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          >
            <option value="ALL">All Methods</option>
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>
                {formatPaymentMethod(m)}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by payment status"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as "ALL" | PaymentStatus)
            }
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          >
            <option value="ALL">All Statuses</option>
            {PAYMENT_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="mb-5">
          <ErrorBanner message={error} onRetry={fetchPayments} />
        </div>
      )}

      {loading && payments.length === 0 ? (
        <TableSkeleton rows={6} cols={isStudent ? 6 : 7} />
      ) : filteredPayments.length === 0 ? (
        <EmptyState
          icon={<CreditCard className="h-6 w-6" />}
          title="No payment receipts found"
          description={
            hasActiveFilters
              ? "No payments match your search or selected filters."
              : isStudent
                ? "You have not made any course payments yet. Browse open courses to enroll."
                : "No tuition payment transactions have been recorded yet."
          }
          action={
            hasActiveFilters ? (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setMethodFilter("ALL");
                  setStatusFilter("ALL");
                }}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Clear Filters
              </button>
            ) : isStudent ? (
              <Link
                href="/courses"
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
              >
                <BookOpen className="h-4 w-4" />
                Browse Courses
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-card">
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[780px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  {!isStudent && <th className="px-5 py-3.5">Student</th>}
                  <th className="px-5 py-3.5">Course</th>
                  <th className="px-4 py-3.5">Amount</th>
                  <th className="px-4 py-3.5">Method</th>
                  <th className="px-4 py-3.5">Reference</th>
                  <th className="px-4 py-3.5">Paid Date</th>
                  <th className="px-5 py-3.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPayments.map((payment) => (
                  <tr
                    key={payment.id}
                    className="transition-colors hover:bg-slate-50/80"
                  >
                    {!isStudent && (
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">
                          {payment.studentName}
                        </p>
                        <p className="font-mono text-xs text-slate-500">
                          {payment.studentCode}
                        </p>
                      </td>
                    )}
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-xs font-bold text-indigo-700">
                          {payment.courseCode}
                        </span>
                        <span className="font-semibold text-slate-900">
                          {payment.courseTitle}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-display font-bold text-slate-900">
                      {formatCurrency(payment.amount, payment.currency)}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-slate-800">
                        {formatPaymentMethod(payment.paymentMethod)}
                      </p>
                      {payment.cardLast4 && (
                        <p className="font-mono text-xs text-slate-500">
                          •••• {payment.cardLast4}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs font-semibold text-slate-700">
                      {payment.transactionReference}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500">
                      {formatDateTime(payment.paidAt)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <PaymentStatusBadge status={payment.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="divide-y divide-slate-100 md:hidden">
            {filteredPayments.map((payment) => (
              <div key={payment.id} className="space-y-2.5 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-xs font-bold text-indigo-700">
                        {payment.courseCode}
                      </span>
                      <span className="truncate font-semibold text-slate-900">
                        {payment.courseTitle}
                      </span>
                    </div>
                    {!isStudent && (
                      <p className="mt-1 text-xs text-slate-600">
                        {payment.studentName}{" "}
                        <span className="font-mono text-slate-400">
                          ({payment.studentCode})
                        </span>
                      </p>
                    )}
                  </div>
                  <PaymentStatusBadge status={payment.status} />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                  <span className="font-display text-base font-bold text-slate-900">
                    {formatCurrency(payment.amount, payment.currency)}
                  </span>
                  <span className="font-mono font-semibold text-slate-700">
                    {payment.transactionReference}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span>
                    {formatPaymentMethod(payment.paymentMethod)}
                    {payment.cardLast4 ? ` · •••• ${payment.cardLast4}` : ""}
                  </span>
                  <span>{formatDateTime(payment.paidAt)}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-5 py-3 text-xs text-slate-500">
            <span>
              Showing{" "}
              <strong className="font-semibold text-slate-700">
                {filteredPayments.length}
              </strong>{" "}
              of{" "}
              <strong className="font-semibold text-slate-700">
                {payments.length}
              </strong>{" "}
              {payments.length === 1 ? "payment" : "payments"}
            </span>
            <span className="font-semibold text-slate-700">
              Filtered total:{" "}
              {formatCurrency(
                filteredPayments
                  .filter((p) => p.status === "PAID")
                  .reduce((sum, p) => sum + Number(p.amount ?? 0), 0)
              )}
            </span>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default function PaymentsPage() {
  return (
    <ProtectedRoute>
      <PaymentsContent />
    </ProtectedRoute>
  );
}
