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
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-card">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-rose-100">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h2 className="mt-4 font-display text-xl font-bold text-slate-900">
            Access Restricted
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            The student directory is restricted to Instructors and
            Administrators. You can view your own academic profile, enrolled
            courses, and payment receipts from your dashboard.
          </p>
          <div className="mt-6">
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700"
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
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 sm:w-auto"
          >
            <Plus className="h-4 w-4" />
            Add Student
          </button>
        ) : undefined
      }
    >
      {/* Filters Toolbar */}
      <div className="glass-panel mb-5 flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by student code, name, or email…"
            aria-label="Search students"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label
            htmlFor="student-status-filter"
            className="text-xs font-semibold uppercase tracking-wide text-slate-500"
          >
            Status
          </label>
          <select
            id="student-status-filter"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as StatusFilter);
              setPage(0);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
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
        <TableSkeleton rows={6} cols={6} />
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
                Add First Student
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="glass-panel overflow-hidden rounded-2xl">
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">Student</th>
                  <th className="px-4 py-3.5">Code</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">GPA</th>
                  <th className="px-4 py-3.5">Enrollments</th>
                  <th className="px-4 py-3.5">Enrolled</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((student) => (
                  <tr
                    key={student.id}
                    className="transition-colors hover:bg-slate-50/80"
                  >
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => setDetailStudentId(student.id)}
                        className="group text-left"
                      >
                        <p className="font-semibold text-slate-900 transition-colors group-hover:text-indigo-600">
                          {student.firstName} {student.lastName}
                        </p>
                        <p className="text-xs text-slate-500">{student.email}</p>
                      </button>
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
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => setDetailStudentId(student.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        {student.enrolledCoursesCount}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500">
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
                              : "View profile, enrollments & payments"
                          }
                          aria-label={`View ${student.firstName} ${student.lastName}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50/70 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100"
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
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition-colors hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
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
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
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
          <div className="divide-y divide-slate-100 md:hidden">
            {students.map((student) => (
              <div key={student.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900">
                      {student.firstName} {student.lastName}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {student.email}
                    </p>
                  </div>
                  <StudentStatusBadge status={student.status} />
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                  <span className="font-mono font-semibold text-slate-700">
                    {student.studentCode}
                  </span>
                  <span>GPA: {formatGpa(student.gpa)}</span>
                  <span>{student.enrolledCoursesCount} courses</span>
                  <span>{formatDate(student.enrollmentDate)}</span>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setDetailStudentId(student.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    {isInstructor
                      ? "Enrollments & Grades"
                      : "Details & Payments"}
                  </button>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(student)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </button>
                  )}
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => setDeletingStudent(student)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700"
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

      {/* Detail, Enrollments & Payments Modal */}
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
