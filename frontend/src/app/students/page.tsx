"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Eye,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  Users,
} from "lucide-react";
import api, { extractApiError } from "@/lib/api";
import { formatDate, formatGpa, STUDENT_STATUSES } from "@/lib/format";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AppShell } from "@/components/AppShell";
import { StudentStatusBadge } from "@/components/ui/Badge";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { PersonAvatar } from "@/components/ui/LiquidGlassDefs";
import { Pagination } from "@/components/ui/Pagination";
import { TableSkeleton } from "@/components/ui/Skeleton";
import { StudentFormModal } from "@/components/students/StudentFormModal";
import { StudentDetailModal } from "@/components/students/StudentDetailModal";
import type { PageResponse, StudentDto, StudentStatus } from "@/types/api";

type StatusFilter = "ALL" | StudentStatus;

function StudentAccessRestricted() {
  return (
    <AppShell title="Access Restricted">
      <div className="flex min-h-[60vh] items-center justify-center py-8">
        <div className="liquid-glass-panel w-full max-w-md rounded-2xl p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-rose-100 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h2 className="mt-4 font-serif text-xl font-semibold text-navy-900 dark:text-ivory-50">
            Access Restricted
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-navy-800/70 dark:text-ivory-200/75">
            The student directory is restricted to Instructors and
            Administrators. You can view your own academic profile, enrolled
            courses, and grades from your dashboard.
          </p>
          <div className="mt-6">
            <Link
              href="/dashboard"
              className="btn-editorial-primary btn-modern glass-sweep inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold shadow-sm"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Dashboard
            </Link>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function StudentsDirectoryContent() {
  const { hasRole } = useAuth();
  const toast = useToast();

  const isAdmin = hasRole("ADMIN");
  const isInstructor = hasRole("INSTRUCTOR");
  const canEdit = hasRole("ADMIN", "INSTRUCTOR");

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [page, setPage] = useState(0);
  const pageSize = 10;

  const [data, setData] = useState<PageResponse<StudentDto> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modals
  const [formOpen, setFormOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentDto | null>(null);
  const [detailStudentId, setDetailStudentId] = useState<number | null>(null);
  const [deletingStudent, setDeletingStudent] = useState<StudentDto | null>(
    null
  );
  const [deleting, setDeleting] = useState(false);
  const requestIdRef = useRef(0);

  // Debounce search input without scheduling a redundant timer on mount
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === debouncedSearch) return;
    const timer = window.setTimeout(() => {
      setDebouncedSearch(trimmed);
      setPage(0);
    }, 320);
    return () => window.clearTimeout(timer);
  }, [searchInput, debouncedSearch]);

  const fetchStudents = useCallback(async () => {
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

      const res = await api.get<PageResponse<StudentDto>>("/students", {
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
    void fetchStudents();
  }, [fetchStudents]);

  const handleOpenCreate = () => {
    setEditingStudent(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (student: StudentDto) => {
    setEditingStudent(student);
    setFormOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingStudent) return;
    setDeleting(true);
    try {
      await api.delete(`/students/${deletingStudent.id}`);
      toast.success(
        "Student deleted",
        `${deletingStudent.firstName} ${deletingStudent.lastName} was removed.`
      );
      setDeletingStudent(null);
      await fetchStudents();
    } catch (err) {
      toast.error("Delete failed", extractApiError(err).message);
    } finally {
      setDeleting(false);
    }
  };

  const students = data?.content ?? [];

  return (
    <AppShell
      title={isInstructor ? "My Students" : "Students"}
      subtitle={
        isInstructor
          ? "Showing students who have enrolled in your courses."
          : "Search student profiles, review academic standing, and manage course enrollments."
      }
      headerAction={
        isAdmin ? (
          <button
            type="button"
            onClick={handleOpenCreate}
            className="btn-editorial-primary btn-modern glass-sweep inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold shadow-md sm:w-auto"
          >
            <Plus className="h-4 w-4 text-gold-400" />
            Add Student
          </button>
        ) : undefined
      }
    >
      {/* Filters Toolbar */}
      <div className="liquid-glass-panel mb-5 flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-900/40 dark:text-ivory-200/45" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by student code, name, or email…"
            aria-label="Search students"
            className="w-full rounded-xl border border-navy-900/15 bg-ivory-50/85 py-2 pl-10 pr-4 text-sm text-navy-900 placeholder:text-navy-900/40 transition-colors focus:border-navy-600 focus:bg-ivory-50 focus:outline-none focus:ring-2 focus:ring-navy-600/15 dark:border-white/15 dark:bg-navy-900/75 dark:text-ivory-50 dark:placeholder:text-ivory-200/40 dark:focus:border-gold-400/60 dark:focus:bg-navy-900 dark:focus:ring-gold-400/15"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter students by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as StatusFilter);
              setPage(0);
            }}
            className="rounded-xl border border-navy-900/15 bg-ivory-50/85 px-3 py-2 text-sm font-medium text-navy-800 focus:border-navy-600 focus:outline-none focus:ring-2 focus:ring-navy-600/15 dark:border-white/15 dark:bg-navy-900/80 dark:text-ivory-100 dark:focus:border-gold-400/60 dark:focus:ring-gold-400/15"
          >
            <option value="ALL">All Statuses</option>
            {STUDENT_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="mb-5">
          <ErrorBanner message={error} onRetry={fetchStudents} />
        </div>
      )}

      {loading && !data ? (
        <TableSkeleton rows={6} cols={7} />
      ) : students.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="No students found"
          description={
            debouncedSearch || statusFilter !== "ALL"
              ? "Try adjusting your search query or status filter."
              : isInstructor
                ? "No students are currently enrolled in your assigned courses."
                : "Get started by adding your first student record."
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
            ) : isAdmin ? (
              <button
                type="button"
                onClick={handleOpenCreate}
                className="btn-editorial-primary btn-modern glass-sweep inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold shadow-sm"
              >
                <Plus className="h-4 w-4 text-gold-400" />
                Add First Student
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="liquid-glass-panel overflow-hidden rounded-2xl">
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-navy-900/10 bg-ivory-100/75 text-[11px] font-semibold uppercase tracking-widest text-navy-900/55 dark:border-white/10 dark:bg-navy-900/55 dark:text-ivory-200/55">
                  <th className="px-5 py-3.5">Student</th>
                  <th className="px-4 py-3.5">Code</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">GPA</th>
                  <th className="px-4 py-3.5">Enrollments</th>
                  <th className="px-4 py-3.5">Enrolled</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-900/10 dark:divide-white/10">
                {students.map((student) => (
                  <tr
                    key={student.id}
                    className="transition-colors hover:bg-ivory-50/75 dark:hover:bg-white/5"
                  >
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => setDetailStudentId(student.id)}
                        className="group flex items-center gap-3 text-left"
                      >
                        <PersonAvatar
                          name={`${student.firstName} ${student.lastName}`}
                          email={student.email}
                          role="STUDENT"
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-navy-900 transition-colors group-hover:text-navy-600 dark:text-ivory-50 dark:group-hover:text-gold-400">
                            {student.firstName} {student.lastName}
                          </p>
                          <p className="truncate text-xs text-navy-800/60 dark:text-ivory-200/60">
                            {student.email}
                          </p>
                        </div>
                      </button>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="rounded-md bg-navy-50 px-2 py-0.5 font-mono text-xs font-semibold text-navy-800 ring-1 ring-inset ring-navy-200/70 dark:bg-navy-500/20 dark:text-navy-100 dark:ring-navy-200/20">
                        {student.studentCode}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <StudentStatusBadge status={student.status} />
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-navy-900 dark:text-ivory-50">
                      {formatGpa(student.gpa)}
                    </td>
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => setDetailStudentId(student.id)}
                        className="btn-modern inline-flex items-center gap-1.5 rounded-lg bg-gold-50 px-2.5 py-1 text-xs font-semibold text-gold-700 ring-1 ring-inset ring-gold-400/35 hover:bg-gold-100 dark:bg-gold-500/15 dark:text-gold-400 dark:ring-gold-400/25 dark:hover:bg-gold-500/25"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        {student.enrolledCoursesCount}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-navy-800/60 dark:text-ivory-200/60">
                      {formatDate(student.enrollmentDate)}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDetailStudentId(student.id)}
                          title={
                            isInstructor
                              ? "View enrollments & grades"
                              : "View profile & enrollments"
                          }
                          aria-label={`View ${student.firstName} ${student.lastName}`}
                          className="btn-modern inline-flex items-center gap-1 rounded-lg border border-navy-200 bg-navy-50/80 px-2.5 py-1.5 text-xs font-semibold text-navy-800 hover:bg-navy-100 dark:border-navy-200/20 dark:bg-navy-500/20 dark:text-navy-100 dark:hover:bg-navy-500/30"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          {isInstructor ? "Grades" : "View"}
                        </button>
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(student)}
                            title="Edit student"
                            aria-label={`Edit ${student.firstName} ${student.lastName}`}
                            className="btn-modern rounded-lg border border-navy-900/15 bg-ivory-50/85 p-1.5 text-navy-800/75 hover:border-navy-600/40 hover:bg-navy-50 hover:text-navy-900 dark:border-white/15 dark:bg-navy-800/80 dark:text-ivory-200 dark:hover:border-gold-400/40 dark:hover:bg-navy-700 dark:hover:text-gold-400"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                        )}
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => setDeletingStudent(student)}
                            title="Delete student"
                            aria-label={`Delete ${student.firstName} ${student.lastName}`}
                            className="btn-modern rounded-lg border border-navy-900/15 bg-ivory-50/85 p-1.5 text-navy-800/75 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-white/15 dark:bg-navy-800/80 dark:text-ivory-200 dark:hover:border-rose-500/40 dark:hover:bg-rose-500/15 dark:hover:text-rose-300"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="divide-y divide-navy-900/10 dark:divide-white/10 md:hidden">
            {students.map((student) => (
              <div key={student.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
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
                  <StudentStatusBadge status={student.status} />
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-navy-800/75 dark:text-ivory-200/75">
                  <span className="rounded-md bg-navy-50 px-2 py-0.5 font-mono font-semibold text-navy-800 dark:bg-navy-500/20 dark:text-navy-100">
                    {student.studentCode}
                  </span>
                  <span>GPA: {formatGpa(student.gpa)}</span>
                  <span>{student.enrolledCoursesCount} courses</span>
                  <span className="text-navy-800/55 dark:text-ivory-200/55">
                    {formatDate(student.enrollmentDate)}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setDetailStudentId(student.id)}
                    className="btn-modern inline-flex items-center gap-1.5 rounded-lg border border-navy-200 bg-navy-50 px-3 py-1.5 text-xs font-semibold text-navy-800 dark:border-navy-200/20 dark:bg-navy-500/20 dark:text-navy-100"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    {isInstructor
                      ? "Enrollments & Grades"
                      : "Details & Enrollments"}
                  </button>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(student)}
                      className="btn-modern inline-flex items-center gap-1.5 rounded-lg border border-navy-900/15 bg-ivory-50 px-3 py-1.5 text-xs font-semibold text-navy-800 dark:border-white/15 dark:bg-navy-800 dark:text-ivory-100"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </button>
                  )}
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => setDeletingStudent(student)}
                      className="btn-modern inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {data && (
            <Pagination
              page={data.page}
              size={data.size}
              totalElements={data.totalElements}
              totalPages={data.totalPages}
              first={data.first}
              last={data.last}
              onPageChange={setPage}
            />
          )}
        </div>
      )}

      {/* Create / Edit Modal */}
      <StudentFormModal
        open={formOpen}
        student={editingStudent}
        onClose={() => setFormOpen(false)}
        onSaved={fetchStudents}
      />

      {/* Detail & Enrollments Modal */}
      <StudentDetailModal
        studentId={detailStudentId}
        onClose={() => setDetailStudentId(null)}
        onMutated={fetchStudents}
      />

      {/* Delete Confirmation Modal (ADMIN only) */}
      <ConfirmDialog
        open={Boolean(deletingStudent)}
        onClose={() => setDeletingStudent(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title="Delete Student Record"
        description={
          deletingStudent
            ? `Are you sure you want to permanently delete ${deletingStudent.firstName} ${deletingStudent.lastName} (${deletingStudent.studentCode})? All associated course enrollments will also be removed.`
            : ""
        }
        confirmLabel="Delete Student"
      />
    </AppShell>
  );
}

function RoleAwareStudentsPage() {
  const { user } = useAuth();
  if (user?.role === "STUDENT") {
    return <StudentAccessRestricted />;
  }
  return <StudentsDirectoryContent />;
}

export default function StudentsPage() {
  return (
    <ProtectedRoute>
      <RoleAwareStudentsPage />
    </ProtectedRoute>
  );
}
