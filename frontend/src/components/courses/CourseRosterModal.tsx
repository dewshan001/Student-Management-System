"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Building2,
  Calendar,
  Check,
  Loader2,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";
import api, { extractApiError } from "@/lib/api";
import {
  ENROLLMENT_STATUSES,
  formatDate,
  getCapacityBarColor,
  getCapacityPercent,
  GRADE_OPTIONS,
} from "@/lib/format";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { Modal } from "@/components/ui/Modal";
import {
  CourseStatusBadge,
  EnrollmentStatusBadge,
} from "@/components/ui/Badge";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { PersonAvatar } from "@/components/ui/LiquidGlassDefs";
import { Skeleton } from "@/components/ui/Skeleton";
import type {
  CourseDetailDto,
  EnrollmentDto,
  EnrollmentStatus,
} from "@/types/api";

interface CourseRosterModalProps {
  courseId: number | null;
  onClose: () => void;
  onMutated: () => void;
}

export function CourseRosterModal({
  courseId,
  onClose,
  onMutated,
}: CourseRosterModalProps) {
  const { hasRole } = useAuth();
  const toast = useToast();

  const [course, setCourse] = useState<CourseDetailDto | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<
    Record<number, { grade: string; status: EnrollmentStatus }>
  >({});
  const [savingId, setSavingId] = useState<number | null>(null);
  const [removingId, setRemovingId] = useState<number | null>(null);
  const requestIdRef = useRef(0);

  const canEditEnrollments =
    hasRole("ADMIN") ||
    (hasRole("INSTRUCTOR") && Boolean(course?.taughtByCurrentUser));

  const loadRoster = useCallback(async () => {
    if (!courseId) return;
    const reqId = ++requestIdRef.current;
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get<CourseDetailDto>(`/courses/${courseId}`);
      if (requestIdRef.current !== reqId) return;
      setCourse(data);
      const nextDrafts: Record<
        number,
        { grade: string; status: EnrollmentStatus }
      > = {};
      for (const item of data.enrollments ?? []) {
        nextDrafts[item.id] = {
          grade: item.grade ?? "",
          status: item.status,
        };
      }
      setDrafts(nextDrafts);
    } catch (err) {
      if (requestIdRef.current !== reqId) return;
      setError(extractApiError(err).message);
    } finally {
      if (requestIdRef.current === reqId) {
        setLoading(false);
      }
    }
  }, [courseId]);

  useEffect(() => {
    if (courseId) {
      setCourse(null);
      void loadRoster();
    } else {
      requestIdRef.current += 1;
      setCourse(null);
    }
  }, [courseId, loadRoster]);

  const handleSave = async (enrollmentId: number) => {
    const draft = drafts[enrollmentId];
    if (!draft) return;
    setSavingId(enrollmentId);
    try {
      await api.put<EnrollmentDto>(`/enrollments/${enrollmentId}`, {
        grade: draft.grade,
        status: draft.status,
      });
      toast.success("Roster updated", "Student grade and status saved.");
      await loadRoster();
      onMutated();
    } catch (err) {
      toast.error("Update failed", extractApiError(err).message);
    } finally {
      setSavingId(null);
    }
  };

  const handleRemove = async (enrollment: EnrollmentDto) => {
    setRemovingId(enrollment.id);
    try {
      await api.delete(`/enrollments/${enrollment.id}`);
      toast.success(
        "Student removed",
        `${enrollment.studentName} dropped from ${course?.courseCode}.`
      );
      await loadRoster();
      onMutated();
    } catch (err) {
      toast.error("Remove failed", extractApiError(err).message);
    } finally {
      setRemovingId(null);
    }
  };

  const capacityPercent = course
    ? getCapacityPercent(course.enrolledCount, course.maxCapacity)
    : 0;

  return (
    <Modal
      open={Boolean(courseId)}
      onClose={onClose}
      title={course ? `${course.courseCode} — ${course.title}` : "Course Roster"}
      subtitle={
        course
          ? `${course.department} · ${course.semester} · ${course.credits} credits`
          : undefined
      }
      maxWidthClass="max-w-3xl"
      footer={
        <button
          type="button"
          onClick={onClose}
          className="btn-modern rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          Close
        </button>
      }
    >
      {loading && !course ? (
        <div className="space-y-4">
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>
      ) : error ? (
        <ErrorBanner message={error} onRetry={loadRoster} />
      ) : course ? (
        <div className="space-y-5">
          {/* Course Summary */}
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-700/80 dark:bg-slate-800/60">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <UserCheck className="h-3.5 w-3.5 text-slate-400 dark:text-slate-400" />
                  {course.instructorName}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-slate-400 dark:text-slate-400" />
                  {course.department}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-slate-400 dark:text-slate-400" />
                  {course.semester}
                </span>
              </div>
              <CourseStatusBadge status={course.status} />
            </div>

            {course.description && (
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {course.description}
              </p>
            )}

            <div className="mt-4">
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="font-medium text-slate-600 dark:text-slate-300">
                  Seat Utilization
                </span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {course.enrolledCount} / {course.maxCapacity} seats (
                  {capacityPercent}%)
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                <div
                  className={`h-full rounded-full transition-all ${getCapacityBarColor(
                    capacityPercent
                  )}`}
                  style={{ width: `${capacityPercent}%` }}
                />
              </div>
            </div>
          </div>

          {/* Roster */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-slate-900 dark:text-white">
                <Users className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                Enrolled Students
              </h3>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {course.enrollments?.length ?? 0} students
              </span>
            </div>

            {!course.enrollments || course.enrollments.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-4 py-8 text-center text-sm text-slate-500 dark:border-slate-700/80 dark:bg-slate-800/40 dark:text-slate-400">
                No students are currently enrolled in this course.
              </div>
            ) : (
              <div className="space-y-2.5">
                {course.enrollments.map((enrollment) => {
                  const draft = drafts[enrollment.id] ?? {
                    grade: enrollment.grade ?? "",
                    status: enrollment.status,
                  };
                  const isDirty =
                    draft.grade !== (enrollment.grade ?? "") ||
                    draft.status !== enrollment.status;
                  const isSaving = savingId === enrollment.id;
                  const isRemoving = removingId === enrollment.id;

                  return (
                    <div
                      key={enrollment.id}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-700/80 dark:bg-slate-900/75 sm:flex-row sm:items-center"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <PersonAvatar
                          name={enrollment.studentName}
                          role="STUDENT"
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                              {enrollment.studentCode}
                            </span>
                            <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                              {enrollment.studentName}
                            </p>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                            <span>
                              Enrolled {formatDate(enrollment.enrolledAt)}
                            </span>
                          </div>
                        </div>
                      </div>

                      {canEditEnrollments ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            aria-label={`Grade for ${enrollment.studentName}`}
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
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-indigo-400"
                          >
                            {GRADE_OPTIONS.map((g) => (
                              <option key={g || "none"} value={g}>
                                {g ? `Grade: ${g}` : "No grade"}
                              </option>
                            ))}
                          </select>

                          <select
                            aria-label={`Status for ${enrollment.studentName}`}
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
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-indigo-400"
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
                            onClick={() => handleSave(enrollment.id)}
                            className="btn-modern inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-indigo-500 dark:hover:bg-indigo-400"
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
                            disabled={isRemoving}
                            onClick={() => handleRemove(enrollment)}
                            aria-label={`Remove ${enrollment.studentName}`}
                            className="btn-modern rounded-lg border border-rose-200 bg-rose-50/70 p-1.5 text-rose-600 transition-colors hover:bg-rose-100 disabled:opacity-50 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25"
                          >
                            {isRemoving ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2.5">
                          <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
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
        </div>
      ) : null}
    </Modal>
  );
}
