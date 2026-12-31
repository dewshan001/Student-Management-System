"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Calendar,
  Check,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Plus,
  Receipt,
  Trash2,
} from "lucide-react";
import api, { extractApiError } from "@/lib/api";
import {
  ENROLLMENT_STATUSES,
  formatCurrency,
  formatDate,
  formatGpa,
  formatPaymentMethod,
  GRADE_OPTIONS,
} from "@/lib/format";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { Modal } from "@/components/ui/Modal";
import {
  EnrollmentStatusBadge,
  PaymentStatusBadge,
  StudentStatusBadge,
} from "@/components/ui/Badge";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { Skeleton } from "@/components/ui/Skeleton";
import type {
  CourseDto,
  EnrollmentDto,
  EnrollmentStatus,
  PageResponse,
  StudentDetailDto,
} from "@/types/api";

interface StudentDetailModalProps {
  studentId: number | null;
  onClose: () => void;
  onMutated: () => void;
}

export function StudentDetailModal({
  studentId,
  onClose,
  onMutated,
}: StudentDetailModalProps) {
  const { hasRole } = useAuth();
  const toast = useToast();
  const canManageEnrollments = hasRole("ADMIN", "INSTRUCTOR");
  const isInstructor = hasRole("INSTRUCTOR");

  const [detail, setDetail] = useState<StudentDetailDto | null>(null);
  const [openCourses, setOpenCourses] = useState<CourseDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedCourseId, setSelectedCourseId] = useState<string>("");
  const [enrolling, setEnrolling] = useState(false);
  const [enrollError, setEnrollError] = useState<string | null>(null);

  const [drafts, setDrafts] = useState<
    Record<number, { grade: string; status: EnrollmentStatus }>
  >({});
  const [savingEnrollmentId, setSavingEnrollmentId] = useState<number | null>(
    null
  );
  const [droppingId, setDroppingId] = useState<number | null>(null);
  const requestIdRef = useRef(0);

  const loadData = useCallback(async () => {
    if (!studentId) return;
    const reqId = ++requestIdRef.current;
    setLoading(true);
    setError(null);
    setEnrollError(null);

    try {
      const courseParams: Record<string, string | number | boolean> = {
        status: "OPEN",
        page: 0,
        size: 100,
        sortBy: "courseCode",
        sortDir: "asc",
      };
      if (isInstructor) {
        courseParams.mineOnly = true;
      }

      const [studentRes, coursesRes] = await Promise.all([
        api.get<StudentDetailDto>(`/students/${studentId}`),
        canManageEnrollments
          ? api.get<PageResponse<CourseDto>>("/courses", {
              params: courseParams,
            })
          : Promise.resolve(null),
      ]);

      if (requestIdRef.current !== reqId) return;

      const studentData = studentRes.data;
      setDetail(studentData);

      const nextDrafts: Record<
        number,
        { grade: string; status: EnrollmentStatus }
      > = {};
      for (const enr of studentData.enrollments ?? []) {
        nextDrafts[enr.id] = {
          grade: enr.grade ?? "",
          status: enr.status,
        };
      }
      setDrafts(nextDrafts);

      if (coursesRes) {
        setOpenCourses(coursesRes.data.content ?? []);
      }
    } catch (err) {
      if (requestIdRef.current !== reqId) return;
      setError(extractApiError(err).message);
    } finally {
      if (requestIdRef.current === reqId) {
        setLoading(false);
      }
    }
  }, [studentId, canManageEnrollments, isInstructor]);

  useEffect(() => {
    if (studentId) {
      setSelectedCourseId("");
      setDetail(null);
      void loadData();
    } else {
      requestIdRef.current += 1;
      setDetail(null);
    }
  }, [studentId, loadData]);

  const enrolledCourseIds = new Set(
    (detail?.enrollments ?? []).map((e) => e.courseId)
  );
  const availableCourses = openCourses.filter(
    (c) => !enrolledCourseIds.has(c.id)
  );

  const handleEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail || !selectedCourseId) return;
    setEnrolling(true);
    setEnrollError(null);

    try {
      await api.post<EnrollmentDto>("/enrollments", {
        studentId: detail.id,
        courseId: Number(selectedCourseId),
        status: "ENROLLED",
      });
      toast.success(
        "Enrollment added",
        "Student has been enrolled in the course."
      );
      setSelectedCourseId("");
      await loadData();
      onMutated();
    } catch (err) {
      setEnrollError(extractApiError(err).message);
    } finally {
      setEnrolling(false);
    }
  };

  const handleSaveEnrollment = async (enrollmentId: number) => {
    const draft = drafts[enrollmentId];
    if (!draft) return;
    setSavingEnrollmentId(enrollmentId);
    try {
      await api.put<EnrollmentDto>(`/enrollments/${enrollmentId}`, {
        grade: draft.grade,
        status: draft.status,
      });
      toast.success("Enrollment updated", "Grade and status have been saved.");
      await loadData();
      onMutated();
    } catch (err) {
      toast.error("Update failed", extractApiError(err).message);
    } finally {
      setSavingEnrollmentId(null);
    }
  };

  const handleDropEnrollment = async (enrollment: EnrollmentDto) => {
    setDroppingId(enrollment.id);
    try {
      await api.delete(`/enrollments/${enrollment.id}`);
      toast.success(
        "Enrollment removed",
        `Removed ${enrollment.courseCode} from student record.`
      );
      await loadData();
      onMutated();
    } catch (err) {
      toast.error("Remove failed", extractApiError(err).message);
    } finally {
      setDroppingId(null);
    }
  };

  return (
    <Modal
      open={Boolean(studentId)}
      onClose={onClose}
      title={
        detail
          ? `${detail.firstName} ${detail.lastName}`
          : "Student Profile & Enrollments"
      }
      subtitle={detail ? `${detail.studentCode} · ${detail.email}` : undefined}
      maxWidthClass="max-w-3xl"
      footer={
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
        >
          Close
        </button>
      }
    >
      {loading && !detail ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Skeleton className="h-20 w-full rounded-xl" />
            <Skeleton className="h-20 w-full rounded-xl" />
            <Skeleton className="h-20 w-full rounded-xl" />
          </div>
          <Skeleton className="h-36 w-full rounded-xl" />
        </div>
      ) : error ? (
        <ErrorBanner message={error} onRetry={loadData} />
      ) : detail ? (
        <div className="space-y-6">
          {/* Student Overview */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Status
              </p>
              <div className="mt-2">
                <StudentStatusBadge status={detail.status} />
              </div>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Cumulative GPA
              </p>
              <p className="mt-1.5 font-display text-xl font-bold text-slate-900">
                {formatGpa(detail.gpa)}
                <span className="ml-1 text-xs font-medium text-slate-400">
                  / 4.00
                </span>
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Enrolled Courses
              </p>
              <p className="mt-1.5 font-display text-xl font-bold text-indigo-700">
                {detail.enrolledCoursesCount}
              </p>
            </div>
          </div>

          {/* Contact & Demographics */}
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200/80 bg-white p-4 text-sm sm:grid-cols-2">
            <div className="flex items-center gap-2.5 text-slate-700">
              <Mail className="h-4 w-4 shrink-0 text-slate-400" />
              <span className="truncate">{detail.email}</span>
            </div>
            <div className="flex items-center gap-2.5 text-slate-700">
              <Phone className="h-4 w-4 shrink-0 text-slate-400" />
              <span>{detail.phone || "No phone on file"}</span>
            </div>
            <div className="flex items-center gap-2.5 text-slate-700">
              <Calendar className="h-4 w-4 shrink-0 text-slate-400" />
              <span>
                Enrolled:{" "}
                <strong className="font-medium">
                  {formatDate(detail.enrollmentDate)}
                </strong>
                {detail.dateOfBirth && (
                  <span className="text-slate-400">
                    {" "}
                    · DOB {formatDate(detail.dateOfBirth)}
                  </span>
                )}
              </span>
            </div>
            <div className="flex items-center gap-2.5 text-slate-700">
              <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
              <span className="truncate">
                {detail.address || "No address provided"}
              </span>
            </div>
          </div>

          {/* Enroll in Course Form (ADMIN / INSTRUCTOR) */}
          {canManageEnrollments && (
            <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-4">
              <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-900">
                <Plus className="h-4 w-4 text-indigo-600" />
                {isInstructor
                  ? "Enroll in One of Your Open Courses"
                  : "Enroll in an Open Course"}
              </h3>
              <form
                onSubmit={handleEnroll}
                className="mt-3 flex flex-col gap-2.5 sm:flex-row"
              >
                <select
                  value={selectedCourseId}
                  onChange={(e) => setSelectedCourseId(e.target.value)}
                  aria-label="Select open course"
                  className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                >
                  <option value="">
                    {availableCourses.length === 0
                      ? "No available open courses to enroll"
                      : "Select an open course…"}
                  </option>
                  {availableCourses.map((course) => {
                    const full = course.enrolledCount >= course.maxCapacity;
                    return (
                      <option key={course.id} value={course.id} disabled={full}>
                        {course.courseCode} — {course.title} (
                        {formatCurrency(course.fee)} · {course.enrolledCount}/
                        {course.maxCapacity} seats{full ? ", Full" : ""})
                      </option>
                    );
                  })}
                </select>
                <button
                  type="submit"
                  disabled={!selectedCourseId || enrolling}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {enrolling ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  Enroll
                </button>
              </form>
              {enrollError && (
                <p className="mt-2 text-xs font-medium text-rose-600">
                  {enrollError}
                </p>
              )}
            </div>
          )}

          {/* Enrollments List */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-slate-900">
                <BookOpen className="h-4 w-4 text-indigo-600" />
                {isInstructor
                  ? "Enrollments in Your Courses"
                  : "Course Enrollments"}
              </h3>
              <span className="text-xs text-slate-500">
                {detail.enrollments?.length ?? 0} total
              </span>
            </div>

            {!detail.enrollments || detail.enrollments.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-4 py-8 text-center text-sm text-slate-500">
                This student is not enrolled in any courses yet.
              </div>
            ) : (
              <div className="space-y-2.5">
                {detail.enrollments.map((enrollment) => {
                  const draft = drafts[enrollment.id] ?? {
                    grade: enrollment.grade ?? "",
                    status: enrollment.status,
                  };
                  const isDirty =
                    draft.grade !== (enrollment.grade ?? "") ||
                    draft.status !== enrollment.status;
                  const isSaving = savingEnrollmentId === enrollment.id;
                  const isDropping = droppingId === enrollment.id;

                  return (
                    <div
                      key={enrollment.id}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-xs font-semibold text-indigo-700">
                            {enrollment.courseCode}
                          </span>
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {enrollment.courseTitle}
                          </p>
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span>Enrolled {formatDate(enrollment.enrolledAt)}</span>
                          <PaymentStatusBadge
                            status={enrollment.paymentStatus}
                            reference={enrollment.transactionReference}
                          />
                        </div>
                      </div>

                      {canManageEnrollments ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            aria-label={`Grade for ${enrollment.courseCode}`}
                            value={draft.grade}
                            onChange={(e) =>
                              setDrafts((prev) => ({
                                ...prev,
                                [enrollment.id]: {
                                  ...(prev[enrollment.id] ?? draft),
                                  grade: e.target.value,
                                },
                              }))
                            }
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
                          >
                            {GRADE_OPTIONS.map((g) => (
                              <option key={g || "none"} value={g}>
                                {g ? `Grade: ${g}` : "No grade"}
                              </option>
                            ))}
                          </select>

                          <select
                            aria-label={`Status for ${enrollment.courseCode}`}
                            value={draft.status}
                            onChange={(e) =>
                              setDrafts((prev) => ({
                                ...prev,
                                [enrollment.id]: {
                                  ...(prev[enrollment.id] ?? draft),
                                  status: e.target.value as EnrollmentStatus,
                                },
                              }))
                            }
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
                          >
                            {ENROLLMENT_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            disabled={!isDirty || isSaving}
                            onClick={() => handleSaveEnrollment(enrollment.id)}
                            title="Save enrollment changes"
                            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {isSaving ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Check className="h-3.5 w-3.5" />
                            )}
                            Save
                          </button>

                          <button
                            type="button"
                            disabled={isDropping}
                            onClick={() => handleDropEnrollment(enrollment)}
                            title="Drop enrollment"
                            aria-label={`Remove ${enrollment.courseCode}`}
                            className="rounded-lg border border-rose-200 bg-rose-50/70 p-1.5 text-rose-600 transition-colors hover:bg-rose-100 disabled:opacity-50"
                          >
                            {isDropping ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2.5">
                          <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                            Grade: {enrollment.grade || "—"}
                          </span>
                          <EnrollmentStatusBadge status={enrollment.status} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Payment Receipts History */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-slate-900">
                <Receipt className="h-4 w-4 text-emerald-600" />
                {isInstructor ? "Course Payments" : "Payment History"}
              </h3>
              <span className="text-xs text-slate-500">
                {detail.payments?.length ?? 0}{" "}
                {(detail.payments?.length ?? 0) === 1 ? "receipt" : "receipts"}
              </span>
            </div>

            {!detail.payments || detail.payments.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-4 py-6 text-center text-sm text-slate-500">
                No payment records on file for this student.
              </div>
            ) : (
              <div className="space-y-2">
                {detail.payments.map((payment) => (
                  <div
                    key={payment.id}
                    className="flex flex-col justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-3 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-xs font-semibold text-indigo-700">
                          {payment.courseCode}
                        </span>
                        <span className="truncate text-sm font-semibold text-slate-900">
                          {payment.courseTitle}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                        <span className="font-mono text-slate-700">
                          {payment.transactionReference}
                        </span>
                        <span>
                          {formatPaymentMethod(payment.paymentMethod)}
                          {payment.cardLast4 && (
                            <span className="ml-1 font-mono text-slate-700">
                              •••• {payment.cardLast4}
                            </span>
                          )}
                        </span>
                        <span>{formatDate(payment.paidAt)}</span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2.5">
                      <span className="font-display text-sm font-bold text-slate-900">
                        {formatCurrency(payment.amount, payment.currency)}
                      </span>
                      <PaymentStatusBadge status={payment.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
