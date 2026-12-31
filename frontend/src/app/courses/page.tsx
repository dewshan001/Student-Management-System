"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  CreditCard,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";
import api, { extractApiError } from "@/lib/api";
import {
  COURSE_STATUSES,
  formatCurrency,
  getCapacityBarColor,
  getCapacityPercent,
} from "@/lib/format";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AppShell } from "@/components/AppShell";
import { CourseStatusBadge } from "@/components/ui/Badge";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { Pagination } from "@/components/ui/Pagination";
import { CardGridSkeleton, TableSkeleton } from "@/components/ui/Skeleton";
import { CourseFormModal } from "@/components/courses/CourseFormModal";
import { CourseRosterModal } from "@/components/courses/CourseRosterModal";
import { PaymentEnrollModal } from "@/components/payments/PaymentEnrollModal";
import type { CourseDto, CourseStatus, PageResponse } from "@/types/api";

type CourseStatusFilter = "ALL" | CourseStatus;

function CoursesContent() {
  const { user, hasRole } = useAuth();
  const toast = useToast();
  const isAdmin = hasRole("ADMIN");
  const isInstructor = hasRole("INSTRUCTOR");
  const isStudent = hasRole("STUDENT");

  const [mineOnly, setMineOnly] = useState<boolean>(() => isInstructor);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<CourseStatusFilter>("ALL");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [page, setPage] = useState(0);
  const pageSize = 9;

  const [data, setData] = useState<PageResponse<CourseDto> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<CourseDto | null>(null);
  const [rosterCourseId, setRosterCourseId] = useState<number | null>(null);
  const [checkoutCourse, setCheckoutCourse] = useState<CourseDto | null>(null);
  const [deletingCourse, setDeletingCourse] = useState<CourseDto | null>(null);
  const [deleting, setDeleting] = useState(false);
  const requestIdRef = useRef(0);
  const prevRoleRef = useRef(user?.role);

  useEffect(() => {
    if (prevRoleRef.current === user?.role) return;
    prevRoleRef.current = user?.role;
    setMineOnly(user?.role === "INSTRUCTOR");
    setPage(0);
  }, [user?.role]);

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === debouncedSearch) return;
    const timer = window.setTimeout(() => {
      setDebouncedSearch(trimmed);
      setPage(0);
    }, 320);
    return () => window.clearTimeout(timer);
  }, [searchInput, debouncedSearch]);

  const fetchCourses = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number | boolean> = {
        page,
        size: pageSize,
        sortBy: "id",
        sortDir: "desc",
      };
      if (debouncedSearch) params.search = debouncedSearch;
      if (statusFilter !== "ALL") params.status = statusFilter;
      if ((isStudent || isInstructor) && mineOnly) {
        params.mineOnly = true;
      }

      const res = await api.get<PageResponse<CourseDto>>("/courses", {
        params,
      });
      if (requestIdRef.current !== reqId) return;
      if (res.data.content.length === 0 && page > 0 && res.data.totalPages > 0) {
        setPage(Math.max(0, res.data.totalPages - 1));
        return;
      }
      setData(res.data);
    } catch (err) {
      if (requestIdRef.current !== reqId) return;
      setError(extractApiError(err).message);
    } finally {
      if (requestIdRef.current === reqId) {
        setLoading(false);
      }
    }
  }, [page, debouncedSearch, statusFilter, isStudent, isInstructor, mineOnly]);

  useEffect(() => {
    void fetchCourses();
  }, [fetchCourses]);

  const handleOpenCreate = () => {
    setEditingCourse(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (course: CourseDto) => {
    setEditingCourse(course);
    setFormOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingCourse) return;
    setDeleting(true);
    try {
      await api.delete(`/courses/${deletingCourse.id}`);
      toast.success(
        "Course deleted",
        `${deletingCourse.courseCode} — ${deletingCourse.title} was removed.`
      );
      setDeletingCourse(null);
      await fetchCourses();
    } catch (err) {
      toast.error("Delete failed", extractApiError(err).message);
    } finally {
      setDeleting(false);
    }
  };

  const renderStudentCourseAction = (course: CourseDto, compact = false) => {
    const seatsLeft = Math.max(0, course.maxCapacity - course.enrolledCount);
    const pad = compact ? "px-2.5 py-1" : "px-3 py-1.5";

    if (course.enrolledByCurrentUser) {
      const paymentLabel =
        course.currentUserPaymentStatus === "WAIVED"
          ? "Enrolled (Waived)"
          : "Enrolled (Paid)";
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 ${pad} text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          {paymentLabel}
        </span>
      );
    }

    if (course.status === "OPEN" && seatsLeft > 0) {
      return (
        <button
          type="button"
          onClick={() => setCheckoutCourse(course)}
          className={`inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 ${pad} text-xs font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700`}
        >
          <CreditCard className="h-3.5 w-3.5" />
          Pay &amp; Enroll ({formatCurrency(course.fee)})
        </button>
      );
    }

    if (course.status === "OPEN" && seatsLeft === 0) {
      return (
        <span
          className={`inline-flex items-center rounded-xl bg-slate-100 ${pad} text-xs font-semibold text-slate-500 ring-1 ring-inset ring-slate-200`}
        >
          Full
        </span>
      );
    }

    return (
      <span
        className={`inline-flex items-center rounded-xl bg-slate-100 ${pad} text-xs font-semibold text-slate-500 ring-1 ring-inset ring-slate-200`}
      >
        {course.status === "ARCHIVED" ? "Archived" : "Closed"}
      </span>
    );
  };

  const courses = data?.content ?? [];

  const pageSubtitle = isStudent
    ? "Browse open courses, check tuition fees and available seats, and pay to enroll."
    : isInstructor
      ? "View your assigned courses, manage student rosters, and submit grades."
      : "Manage the academic course catalog, tuition fees, instructor assignments, and rosters.";

  return (
    <AppShell
      title="Courses"
      subtitle={pageSubtitle}
      headerAction={
        isAdmin ? (
          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 sm:w-auto"
          >
            <Plus className="h-4 w-4" />
            Add Course
          </button>
        ) : undefined
      }
    >
      {/* Role Scope Tabs for STUDENT & INSTRUCTOR */}
      {(isStudent || isInstructor) && (
        <div className="mb-4 flex items-center gap-2">
          <div
            className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm"
            role="tablist"
            aria-label="Course scope filter"
          >
            {isInstructor ? (
              <>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mineOnly}
                  onClick={() => {
                    setMineOnly(true);
                    setPage(0);
                  }}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    mineOnly
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  My Courses
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={!mineOnly}
                  onClick={() => {
                    setMineOnly(false);
                    setPage(0);
                  }}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    !mineOnly
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  All Courses
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  role="tab"
                  aria-selected={!mineOnly}
                  onClick={() => {
                    setMineOnly(false);
                    setPage(0);
                  }}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    !mineOnly
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  All Courses
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mineOnly}
                  onClick={() => {
                    setMineOnly(true);
                    setPage(0);
                  }}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    mineOnly
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  My Enrolled Courses
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Toolbar */}
      <div className="mb-5 flex flex-col gap-3 glass-panel rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by course code, title, department, or instructor…"
            aria-label="Search courses"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter courses by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as CourseStatusFilter);
              setPage(0);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          >
            <option value="ALL">All Statuses</option>
            {COURSE_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <div
            className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1"
            role="group"
            aria-label="View layout"
          >
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-pressed={viewMode === "grid"}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === "grid"
                  ? "bg-white text-indigo-700 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Cards
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              aria-pressed={viewMode === "table"}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === "table"
                  ? "bg-white text-indigo-700 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <List className="h-3.5 w-3.5" />
              Table
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-5">
          <ErrorBanner message={error} onRetry={fetchCourses} />
        </div>
      )}

      {loading && !data ? (
        viewMode === "grid" ? (
          <CardGridSkeleton count={6} />
        ) : (
          <TableSkeleton rows={6} cols={7} />
        )
      ) : courses.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title="No courses found"
          description={
            debouncedSearch || statusFilter !== "ALL"
              ? "No courses match your current search or filter."
              : mineOnly && isStudent
                ? "You haven't enrolled in any courses yet. Switch to All Courses to enroll."
                : mineOnly && isInstructor
                  ? "No courses are currently assigned to you."
                  : "No courses have been published yet."
          }
          action={
            debouncedSearch || statusFilter !== "ALL" ? (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  setDebouncedSearch("");
                  setStatusFilter("ALL");
                  setPage(0);
                }}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Clear Filters
              </button>
            ) : mineOnly && (isStudent || isInstructor) ? (
              <button
                type="button"
                onClick={() => {
                  setMineOnly(false);
                  setPage(0);
                }}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
              >
                View All Courses
              </button>
            ) : isAdmin ? (
              <button
                type="button"
                onClick={handleOpenCreate}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
              >
                <Plus className="h-4 w-4" />
                Create First Course
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-4">
          {viewMode === "grid" ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {courses.map((course) => {
                const pct = getCapacityPercent(
                  course.enrolledCount,
                  course.maxCapacity
                );
                const seatsLeft = Math.max(
                  0,
                  course.maxCapacity - course.enrolledCount
                );
                const canViewRoster =
                  isAdmin || (isInstructor && course.taughtByCurrentUser);

                return (
                  <article
                    key={course.id}
                    className="glass-card flex flex-col justify-between rounded-2xl p-5"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-lg bg-indigo-50 px-2.5 py-1 font-mono text-xs font-bold text-indigo-700">
                            {course.courseCode}
                          </span>
                          <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                            {course.credits} cr
                          </span>
                          {isInstructor && course.taughtByCurrentUser && (
                            <span className="rounded-lg bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-inset ring-amber-200">
                              Teaching
                            </span>
                          )}
                        </div>
                        <CourseStatusBadge status={course.status} />
                      </div>

                      <div className="mt-3 flex items-start justify-between gap-3">
                        <h3 className="font-display text-base font-bold text-slate-900">
                          {course.title}
                        </h3>
                        <span className="shrink-0 rounded-lg bg-emerald-50 px-2.5 py-1 font-display text-sm font-bold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                          {formatCurrency(course.fee)}
                        </span>
                      </div>

                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500">
                        {course.description ||
                          "No course description provided."}
                      </p>

                      <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                        <div className="flex items-center gap-2">
                          <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span className="truncate">{course.department}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <UserCheck className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span className="truncate">
                            {course.instructorName}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span>{course.semester}</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 border-t border-slate-100 pt-4">
                      <div className="mb-1.5 flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-500">
                          {isStudent ? "Seats Available" : "Seat Capacity"}
                        </span>
                        <span className="font-semibold text-slate-800">
                          {isStudent
                            ? `${seatsLeft} of ${course.maxCapacity} left`
                            : `${course.enrolledCount} / ${course.maxCapacity} (${pct}%)`}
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

                      <div className="mt-4 flex items-center justify-between gap-2">
                        {isStudent ? (
                          renderStudentCourseAction(course)
                        ) : canViewRoster ? (
                          <button
                            type="button"
                            onClick={() => setRosterCourseId(course.id)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100"
                          >
                            <Users className="h-3.5 w-3.5" />
                            View Roster
                          </button>
                        ) : (
                          <span className="text-xs font-medium text-slate-400">
                            Assigned to another instructor
                          </span>
                        )}

                        {isAdmin && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(course)}
                              title="Edit course"
                              aria-label={`Edit ${course.courseCode}`}
                              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition-colors hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingCourse(course)}
                              title="Delete course"
                              aria-label={`Delete ${course.courseCode}`}
                              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="glass-panel overflow-hidden rounded-2xl">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[840px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <th className="px-5 py-3.5">Course</th>
                      <th className="px-4 py-3.5">Department &amp; Term</th>
                      <th className="px-4 py-3.5">Instructor</th>
                      <th className="px-4 py-3.5">Fee</th>
                      <th className="px-4 py-3.5">Capacity</th>
                      <th className="px-4 py-3.5">Status</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {courses.map((course) => {
                      const pct = getCapacityPercent(
                        course.enrolledCount,
                        course.maxCapacity
                      );
                      const canViewRoster =
                        isAdmin || (isInstructor && course.taughtByCurrentUser);

                      return (
                        <tr
                          key={course.id}
                          className="transition-colors hover:bg-slate-50/80"
                        >
                          <td className="px-5 py-3.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-xs font-bold text-indigo-700">
                                {course.courseCode}
                              </span>
                              <span className="font-semibold text-slate-900">
                                {course.title}
                              </span>
                              {isInstructor && course.taughtByCurrentUser && (
                                <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 ring-1 ring-inset ring-amber-200">
                                  Teaching
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 text-xs text-slate-500">
                              {course.credits} credits
                            </p>
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="text-slate-800">{course.department}</p>
                            <p className="text-xs text-slate-500">
                              {course.semester}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 text-slate-700">
                            {course.instructorName}
                          </td>
                          <td className="px-4 py-3.5">
                            <span className="font-display font-bold text-emerald-700">
                              {formatCurrency(course.fee)}
                            </span>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="w-32">
                              <div className="mb-1 flex justify-between text-xs font-medium text-slate-700">
                                <span>
                                  {course.enrolledCount}/{course.maxCapacity}
                                </span>
                                <span className="text-slate-400">{pct}%</span>
                              </div>
                              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                                <div
                                  className={`h-full rounded-full ${getCapacityBarColor(
                                    pct
                                  )}`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <CourseStatusBadge status={course.status} />
                          </td>
                          <td className="px-5 py-3.5">
                            <div className="flex items-center justify-end gap-1.5">
                              {isStudent ? (
                                renderStudentCourseAction(course, true)
                              ) : canViewRoster ? (
                                <button
                                  type="button"
                                  onClick={() => setRosterCourseId(course.id)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                                >
                                  <Users className="h-3.5 w-3.5" />
                                  Roster
                                </button>
                              ) : (
                                <span className="text-xs text-slate-400">—</span>
                              )}

                              {isAdmin && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleOpenEdit(course)}
                                    aria-label={`Edit ${course.courseCode}`}
                                    className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                                  >
                                    <Pencil className="h-4 w-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setDeletingCourse(course)}
                                    aria-label={`Delete ${course.courseCode}`}
                                    className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {data && data.totalElements > 0 && (
            <div className="glass-panel overflow-hidden rounded-2xl">
              <Pagination
                page={data.page}
                size={data.size}
                totalElements={data.totalElements}
                totalPages={data.totalPages}
                first={data.first}
                last={data.last}
                onPageChange={setPage}
              />
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Modal (ADMIN only) */}
      <CourseFormModal
        open={formOpen}
        course={editingCourse}
        onClose={() => setFormOpen(false)}
        onSaved={fetchCourses}
      />

      {/* Course Roster Modal (ADMIN / assigned INSTRUCTOR) */}
      <CourseRosterModal
        courseId={rosterCourseId}
        onClose={() => setRosterCourseId(null)}
        onMutated={fetchCourses}
      />

      {/* Student Pay & Enroll Checkout Modal */}
      <PaymentEnrollModal
        course={checkoutCourse}
        open={Boolean(checkoutCourse)}
        onClose={() => setCheckoutCourse(null)}
        onSuccess={() => {
          void fetchCourses();
        }}
      />

      {/* Delete Confirmation Modal (ADMIN only) */}
      <ConfirmDialog
        open={Boolean(deletingCourse)}
        onClose={() => setDeletingCourse(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title="Delete Course"
        description={
          deletingCourse
            ? `Are you sure you want to permanently delete ${deletingCourse.courseCode} (${deletingCourse.title})? Any enrollments linked to this course will also be removed.`
            : ""
        }
        confirmLabel="Delete Course"
      />
    </AppShell>
  );
}

export default function CoursesPage() {
  return (
    <ProtectedRoute>
      <CoursesContent />
    </ProtectedRoute>
  );
}
