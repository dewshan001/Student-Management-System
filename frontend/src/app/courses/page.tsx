"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Building2,
  Calendar,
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
import type { CourseDto, CourseStatus, PageResponse } from "@/types/api";

type CourseStatusFilter = "ALL" | CourseStatus;

function CoursesContent() {
  const { hasRole } = useAuth();
  const toast = useToast();
  const isAdmin = hasRole("ADMIN");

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
  const [deletingCourse, setDeletingCourse] = useState<CourseDto | null>(null);
  const [deleting, setDeleting] = useState(false);
  const requestIdRef = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(0);
    }, 320);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const fetchCourses = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number> = {
        page,
        size: pageSize,
        sortBy: "id",
        sortDir: "desc",
      };
      if (debouncedSearch) params.search = debouncedSearch;
      if (statusFilter !== "ALL") params.status = statusFilter;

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
  }, [page, debouncedSearch, statusFilter]);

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

  const courses = data?.content ?? [];

  return (
    <AppShell
      title="Courses"
      subtitle="Explore the academic catalog, monitor seat utilization, and inspect course rosters."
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
      {/* Toolbar */}
      <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-card sm:flex-row sm:items-center sm:justify-between">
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
          <TableSkeleton rows={6} cols={6} />
        )
      ) : courses.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title="No courses found"
          description={
            debouncedSearch || statusFilter !== "ALL"
              ? "No courses match your current search or filter."
              : "No courses have been published yet."
          }
          action={
            debouncedSearch || statusFilter !== "ALL" ? (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  setStatusFilter("ALL");
                  setPage(0);
                }}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Clear Filters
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
                return (
                  <article
                    key={course.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-card-hover"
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
                        <CourseStatusBadge status={course.status} />
                      </div>

                      <h3 className="mt-3 font-display text-base font-bold text-slate-900">
                        {course.title}
                      </h3>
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
                          Seat Capacity
                        </span>
                        <span className="font-semibold text-slate-800">
                          {course.enrolledCount} / {course.maxCapacity} ({pct}%)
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
                        <button
                          type="button"
                          onClick={() => setRosterCourseId(course.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100"
                        >
                          <Users className="h-3.5 w-3.5" />
                          View Roster
                        </button>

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
            <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-card">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <th className="px-5 py-3.5">Course</th>
                      <th className="px-4 py-3.5">Department &amp; Term</th>
                      <th className="px-4 py-3.5">Instructor</th>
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
                      return (
                        <tr
                          key={course.id}
                          className="transition-colors hover:bg-slate-50/80"
                        >
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-2">
                              <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-xs font-bold text-indigo-700">
                                {course.courseCode}
                              </span>
                              <span className="font-semibold text-slate-900">
                                {course.title}
                              </span>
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
                              <button
                                type="button"
                                onClick={() => setRosterCourseId(course.id)}
                                className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                              >
                                <Users className="h-3.5 w-3.5" />
                                Roster
                              </button>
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
            <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-card">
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

      {/* Course Roster Modal */}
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
