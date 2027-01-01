"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { m } from "motion/react";
import {
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  LayoutGrid,
  List,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
} from "lucide-react";
import api, { extractApiError } from "@/lib/api";
import {
  COURSE_STATUSES,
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
import { PersonAvatar } from "@/components/ui/LiquidGlassDefs";
import { EASE_OUT_EXPO } from "@/components/ui/MotionPrimitives";
import { Pagination } from "@/components/ui/Pagination";
import { CardGridSkeleton, TableSkeleton } from "@/components/ui/Skeleton";
import { CourseFormModal } from "@/components/courses/CourseFormModal";
import { CourseRosterModal } from "@/components/courses/CourseRosterModal";
import type {
  CourseDto,
  CourseStatus,
  EnrollmentDto,
  PageResponse,
} from "@/types/api";

type CourseStatusFilter = "ALL" | CourseStatus;

const COURSE_TOP_ACCENT: Record<CourseStatus, string> = {
  OPEN: "bg-gradient-to-r from-navy-800 via-navy-600 to-gold-500",
  CLOSED: "bg-gradient-to-r from-gold-500 via-gold-400 to-amber-500",
  ARCHIVED:
    "bg-gradient-to-r from-slate-300 via-slate-400 to-slate-300 dark:from-slate-600 dark:via-slate-500 dark:to-slate-600",
};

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
  const [enrollingIds, setEnrollingIds] = useState<Record<number, boolean>>({});
  const [deletingCourse, setDeletingCourse] = useState<CourseDto | null>(null);
  const [deleting, setDeleting] = useState(false);
  const requestIdRef = useRef(0);
  const prevRoleRef = useRef(user?.role);
  const scopeTabRefs = useRef<Array<HTMLButtonElement | null>>([]);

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
      await fetchCourses();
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

  const renderStudentCourseAction = (course: CourseDto, compact = false) => {
    const seatsLeft = Math.max(0, course.maxCapacity - course.enrolledCount);
    const pad = compact ? "px-2.5 py-1" : "px-3.5 py-1.5";
    const isEnrolling = Boolean(enrollingIds[course.id]);

    if (course.enrolledByCurrentUser) {
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 ${pad} text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Enrolled
        </span>
      );
    }

    if (course.status === "OPEN" && seatsLeft > 0) {
      return (
        <button
          type="button"
          disabled={isEnrolling}
          onClick={() => handleSelfEnroll(course)}
          className={`btn-editorial-primary btn-modern glass-sweep inline-flex items-center gap-1.5 rounded-xl ${pad} text-xs font-semibold shadow-sm disabled:cursor-not-allowed disabled:opacity-60`}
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
      );
    }

    if (course.status === "OPEN" && seatsLeft === 0) {
      return (
        <span
          className={`inline-flex items-center rounded-xl bg-ivory-200/75 ${pad} text-xs font-semibold text-navy-800/60 ring-1 ring-inset ring-navy-900/10 dark:bg-white/10 dark:text-ivory-200/60 dark:ring-white/10`}
        >
          Full
        </span>
      );
    }

    return (
      <span
        className={`inline-flex items-center rounded-xl bg-ivory-200/75 ${pad} text-xs font-semibold text-navy-800/60 ring-1 ring-inset ring-navy-900/10 dark:bg-white/10 dark:text-ivory-200/60 dark:ring-white/10`}
      >
        {course.status === "ARCHIVED" ? "Archived" : "Closed"}
      </span>
    );
  };

  const courses = data?.content ?? [];

  const scopeTabs = isInstructor
    ? [
        { label: "My Courses", value: true },
        { label: "All Courses", value: false },
      ]
    : [
        { label: "All Courses", value: false },
        { label: "My Enrolled Courses", value: true },
      ];

  const handleScopeTabKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    currentIndex: number
  ) => {
    let nextIndex: number | null = null;
    if (e.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % scopeTabs.length;
    } else if (e.key === "ArrowLeft") {
      nextIndex = (currentIndex - 1 + scopeTabs.length) % scopeTabs.length;
    } else if (e.key === "Home") {
      nextIndex = 0;
    } else if (e.key === "End") {
      nextIndex = scopeTabs.length - 1;
    }
    if (nextIndex !== null) {
      e.preventDefault();
      const nextTab = scopeTabs[nextIndex];
      setMineOnly(nextTab.value);
      setPage(0);
      scopeTabRefs.current[nextIndex]?.focus();
    }
  };

  const pageSubtitle = isStudent
    ? "Browse open courses, check available seats, and enroll directly with one click."
    : isInstructor
      ? "View your assigned courses, manage student rosters, and submit grades."
      : "Manage the academic course catalog, instructor assignments, and rosters.";

  return (
    <AppShell
      title="Courses"
      subtitle={pageSubtitle}
      headerAction={
        isAdmin ? (
          <button
            type="button"
            onClick={handleOpenCreate}
            className="btn-editorial-primary btn-modern glass-sweep inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold shadow-md sm:w-auto"
          >
            <Plus className="h-4 w-4 text-gold-400" />
            Add Course
          </button>
        ) : undefined
      }
    >
      {/* Role Scope Tabs for STUDENT & INSTRUCTOR */}
      {(isStudent || isInstructor) && (
        <div className="mb-4 flex items-center gap-2">
          <div
            className="liquid-glass inline-flex rounded-xl p-1"
            role="tablist"
            aria-label="Course scope filter"
          >
            {scopeTabs.map((tab, idx) => {
              const isSelected = mineOnly === tab.value;
              return (
                <button
                  key={tab.label}
                  ref={(el) => {
                    scopeTabRefs.current[idx] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => {
                    setMineOnly(tab.value);
                    setPage(0);
                  }}
                  onKeyDown={(e) => handleScopeTabKeyDown(e, idx)}
                  className={`btn-modern rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                    isSelected
                      ? "bg-navy-800 text-ivory-50 shadow-sm dark:bg-navy-600 dark:text-white"
                      : "text-navy-800/75 hover:bg-ivory-50/75 hover:text-navy-900 dark:text-ivory-200/75 dark:hover:bg-white/10 dark:hover:text-ivory-50"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Toolbar */}
      <div className="liquid-glass-panel mb-5 flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-900/40 dark:text-ivory-200/45" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by course code, title, department, or instructor…"
            aria-label="Search courses"
            className="w-full rounded-xl border border-navy-900/15 bg-ivory-50/85 py-2 pl-10 pr-4 text-sm text-navy-900 placeholder:text-navy-900/40 transition-colors focus:border-navy-600 focus:bg-ivory-50 focus:outline-none focus:ring-2 focus:ring-navy-600/15 dark:border-white/15 dark:bg-navy-900/75 dark:text-ivory-50 dark:placeholder:text-ivory-200/40 dark:focus:border-gold-400/60 dark:focus:bg-navy-900 dark:focus:ring-gold-400/15"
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
            className="rounded-xl border border-navy-900/15 bg-ivory-50/85 px-3 py-2 text-sm font-medium text-navy-800 focus:border-navy-600 focus:outline-none focus:ring-2 focus:ring-navy-600/15 dark:border-white/15 dark:bg-navy-900/80 dark:text-ivory-100 dark:focus:border-gold-400/60 dark:focus:ring-gold-400/15"
          >
            <option value="ALL">All Statuses</option>
            {COURSE_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <div
            className="inline-flex rounded-xl border border-navy-900/15 bg-ivory-200/65 p-1 dark:border-white/15 dark:bg-navy-900/75"
            role="group"
            aria-label="View layout"
          >
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-pressed={viewMode === "grid"}
              className={`btn-modern inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                viewMode === "grid"
                  ? "bg-ivory-50 text-navy-900 shadow-sm dark:bg-navy-600 dark:text-ivory-50"
                  : "text-navy-800/60 hover:text-navy-900 dark:text-ivory-200/65 dark:hover:text-ivory-50"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Cards
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              aria-pressed={viewMode === "table"}
              className={`btn-modern inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                viewMode === "table"
                  ? "bg-ivory-50 text-navy-900 shadow-sm dark:bg-navy-600 dark:text-ivory-50"
                  : "text-navy-800/60 hover:text-navy-900 dark:text-ivory-200/65 dark:hover:text-ivory-50"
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
          <TableSkeleton rows={6} cols={6} />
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
                className="btn-modern rounded-xl border border-navy-900/15 bg-ivory-50 px-4 py-2 text-xs font-semibold text-navy-800 hover:bg-ivory-100 dark:border-white/15 dark:bg-navy-800 dark:text-ivory-100 dark:hover:bg-navy-700"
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
                className="btn-editorial-primary btn-modern glass-sweep rounded-xl px-4 py-2 text-xs font-semibold shadow-sm"
              >
                View All Courses
              </button>
            ) : isAdmin ? (
              <button
                type="button"
                onClick={handleOpenCreate}
                className="btn-editorial-primary btn-modern glass-sweep inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold shadow-sm"
              >
                <Plus className="h-4 w-4 text-gold-400" />
                Create First Course
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-4">
          {viewMode === "grid" ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {courses.map((course, idx) => {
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
                  <m.article
                    key={course.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.28,
                      delay: Math.min(idx, 6) * 0.04,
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
                          <span className="rounded-lg bg-navy-800 px-2.5 py-1 font-mono text-xs font-bold text-ivory-50 dark:bg-navy-600 dark:text-ivory-50">
                            {course.courseCode}
                          </span>
                          <span className="rounded-lg bg-ivory-200/80 px-2 py-0.5 text-[11px] font-semibold text-navy-800 dark:bg-white/10 dark:text-ivory-200">
                            {course.credits} cr
                          </span>
                          {isInstructor && course.taughtByCurrentUser && (
                            <span className="rounded-lg bg-gold-50 px-2 py-0.5 text-[11px] font-semibold text-gold-700 ring-1 ring-inset ring-gold-400/40 dark:bg-gold-500/15 dark:text-gold-400 dark:ring-gold-400/30">
                              Teaching
                            </span>
                          )}
                        </div>
                        <CourseStatusBadge status={course.status} />
                      </div>

                      <h3 className="mt-3 font-serif text-base font-semibold leading-snug text-navy-900 dark:text-ivory-50">
                        {course.title}
                      </h3>

                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-navy-800/65 dark:text-ivory-200/65">
                        {course.description ||
                          "No course description provided."}
                      </p>

                      <div className="mt-4 space-y-2 text-xs text-navy-800/75 dark:text-ivory-200/75">
                        <div className="flex items-center gap-2">
                          <Building2 className="h-3.5 w-3.5 shrink-0 text-navy-800/45 dark:text-gold-400/75" />
                          <span className="truncate">{course.department}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <PersonAvatar
                            name={course.instructorName}
                            role="INSTRUCTOR"
                            size="xs"
                          />
                          <span className="truncate font-medium text-navy-900 dark:text-ivory-100">
                            {course.instructorName}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Calendar className="h-3.5 w-3.5 shrink-0 text-navy-800/45 dark:text-gold-400/75" />
                          <span>{course.semester}</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 border-t border-navy-900/10 pt-4 dark:border-white/10">
                      <div className="mb-1.5 flex items-center justify-between text-xs">
                        <span className="font-medium text-navy-800/60 dark:text-ivory-200/60">
                          {isStudent ? "Seats Available" : "Seat Capacity"}
                        </span>
                        <span className="font-semibold text-navy-900 dark:text-ivory-50">
                          {isStudent
                            ? `${seatsLeft} of ${course.maxCapacity} left`
                            : `${course.enrolledCount} / ${course.maxCapacity} (${pct}%)`}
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

                      <div className="mt-4 flex items-center justify-between gap-2">
                        {isStudent ? (
                          renderStudentCourseAction(course)
                        ) : canViewRoster ? (
                          <button
                            type="button"
                            onClick={() => setRosterCourseId(course.id)}
                            className="btn-modern inline-flex items-center gap-1.5 rounded-xl border border-navy-200 bg-navy-50/80 px-3 py-1.5 text-xs font-semibold text-navy-800 hover:bg-navy-100 dark:border-navy-200/20 dark:bg-navy-500/20 dark:text-navy-100 dark:hover:bg-navy-500/30"
                          >
                            <Users className="h-3.5 w-3.5" />
                            View Roster
                          </button>
                        ) : (
                          <span className="text-xs font-medium text-navy-800/45 dark:text-ivory-200/45">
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
                              className="btn-modern rounded-lg border border-navy-900/15 bg-ivory-50/85 p-1.5 text-navy-800/75 hover:border-navy-600/40 hover:bg-navy-50 hover:text-navy-900 dark:border-white/15 dark:bg-navy-800/80 dark:text-ivory-200 dark:hover:border-gold-400/40 dark:hover:bg-navy-700 dark:hover:text-gold-400"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingCourse(course)}
                              title="Delete course"
                              aria-label={`Delete ${course.courseCode}`}
                              className="btn-modern rounded-lg border border-navy-900/15 bg-ivory-50/85 p-1.5 text-navy-800/75 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-white/15 dark:bg-navy-800/80 dark:text-ivory-200 dark:hover:border-rose-500/40 dark:hover:bg-rose-500/15 dark:hover:text-rose-300"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </m.article>
                );
              })}
            </div>
          ) : (
            <div className="liquid-glass-panel overflow-hidden rounded-2xl">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[840px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-navy-900/10 bg-ivory-100/75 text-[11px] font-semibold uppercase tracking-widest text-navy-900/55 dark:border-white/10 dark:bg-navy-900/55 dark:text-ivory-200/55">
                      <th className="px-5 py-3.5">Course</th>
                      <th className="px-4 py-3.5">Department &amp; Term</th>
                      <th className="px-4 py-3.5">Instructor</th>
                      <th className="px-4 py-3.5">Capacity</th>
                      <th className="px-4 py-3.5">Status</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-navy-900/10 dark:divide-white/10">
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
                          className="transition-colors hover:bg-ivory-50/75 dark:hover:bg-white/5"
                        >
                          <td className="px-5 py-3.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded-md bg-navy-800 px-2 py-0.5 font-mono text-xs font-bold text-ivory-50 dark:bg-navy-600 dark:text-ivory-50">
                                {course.courseCode}
                              </span>
                              <span className="font-semibold text-navy-900 dark:text-ivory-50">
                                {course.title}
                              </span>
                              {isInstructor && course.taughtByCurrentUser && (
                                <span className="rounded-md bg-gold-50 px-1.5 py-0.5 text-[10px] font-semibold text-gold-700 ring-1 ring-inset ring-gold-400/40 dark:bg-gold-500/15 dark:text-gold-400 dark:ring-gold-400/30">
                                  Teaching
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 text-xs text-navy-800/60 dark:text-ivory-200/60">
                              {course.credits} credits
                            </p>
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="text-navy-900 dark:text-ivory-100">
                              {course.department}
                            </p>
                            <p className="text-xs text-navy-800/60 dark:text-ivory-200/60">
                              {course.semester}
                            </p>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-2 text-navy-800/80 dark:text-ivory-200/85">
                              <PersonAvatar
                                name={course.instructorName}
                                role="INSTRUCTOR"
                                size="xs"
                              />
                              <span className="truncate">
                                {course.instructorName}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="w-32">
                              <div className="mb-1 flex justify-between text-xs font-medium text-navy-900 dark:text-ivory-100">
                                <span>
                                  {course.enrolledCount}/{course.maxCapacity}
                                </span>
                                <span className="text-navy-900/50 dark:text-ivory-200/55">
                                  {pct}%
                                </span>
                              </div>
                              <div className="h-1.5 w-full overflow-hidden rounded-full bg-navy-900/10 dark:bg-white/10">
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
                                  className="btn-modern inline-flex items-center gap-1 rounded-lg border border-navy-200 bg-navy-50 px-2.5 py-1 text-xs font-semibold text-navy-800 hover:bg-navy-100 dark:border-navy-200/20 dark:bg-navy-500/20 dark:text-navy-100 dark:hover:bg-navy-500/30"
                                >
                                  <Users className="h-3.5 w-3.5" />
                                  Roster
                                </button>
                              ) : (
                                <span className="text-xs text-navy-800/45 dark:text-ivory-200/45">
                                  —
                                </span>
                              )}

                              {isAdmin && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleOpenEdit(course)}
                                    aria-label={`Edit ${course.courseCode}`}
                                    className="btn-modern rounded-lg border border-navy-900/15 bg-ivory-50/85 p-1.5 text-navy-800/75 hover:border-navy-600/40 hover:bg-navy-50 hover:text-navy-900 dark:border-white/15 dark:bg-navy-800/80 dark:text-ivory-200 dark:hover:border-gold-400/40 dark:hover:bg-navy-700 dark:hover:text-gold-400"
                                  >
                                    <Pencil className="h-4 w-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setDeletingCourse(course)}
                                    aria-label={`Delete ${course.courseCode}`}
                                    className="btn-modern rounded-lg border border-navy-900/15 bg-ivory-50/85 p-1.5 text-navy-800/75 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-white/15 dark:bg-navy-800/80 dark:text-ivory-200 dark:hover:border-rose-500/40 dark:hover:bg-rose-500/15 dark:hover:text-rose-300"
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
            <div className="liquid-glass-panel overflow-hidden rounded-2xl">
              <Pagination
                page={data.page}
                size={data.size}
                totalElements={data.totalElements}
                totalPages={data.totalPages}
                first={data.first}
                last={data.last}
                onPageChange={setPage}
                bordered={false}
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
