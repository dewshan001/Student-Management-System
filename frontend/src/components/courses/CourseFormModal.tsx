"use client";

import React, { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import api, { extractApiError } from "@/lib/api";
import { COURSE_STATUSES } from "@/lib/format";
import { useToast } from "@/context/ToastContext";
import { Modal } from "@/components/ui/Modal";
import type {
  CourseDto,
  CourseRequest,
  CourseStatus,
  UserDto,
} from "@/types/api";

interface CourseFormModalProps {
  open: boolean;
  course: CourseDto | null;
  onClose: () => void;
  onSaved: () => void;
}

interface CourseFormState {
  courseCode: string;
  title: string;
  description: string;
  credits: string;
  department: string;
  instructorName: string;
  instructorUserId: string;
  semester: string;
  maxCapacity: string;
  fee: string;
  status: CourseStatus;
}

const getInitialState = (course: CourseDto | null): CourseFormState => ({
  courseCode: course?.courseCode ?? "",
  title: course?.title ?? "",
  description: course?.description ?? "",
  credits: course ? String(course.credits) : "3",
  department: course?.department ?? "",
  instructorName: course?.instructorName ?? "",
  instructorUserId:
    course?.instructorUserId != null ? String(course.instructorUserId) : "",
  semester: course?.semester ?? "Fall 2026",
  maxCapacity: course ? String(course.maxCapacity) : "30",
  fee: course != null ? Number(course.fee ?? 0).toFixed(2) : "250.00",
  status: course?.status ?? "OPEN",
});

export function CourseFormModal({
  open,
  course,
  onClose,
  onSaved,
}: CourseFormModalProps) {
  const toast = useToast();
  const isEdit = Boolean(course);
  const [form, setForm] = useState<CourseFormState>(() =>
    getInitialState(course)
  );
  const [instructors, setInstructors] = useState<UserDto[]>([]);
  const [loadingInstructors, setLoadingInstructors] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(getInitialState(course));
    setFieldErrors({});
    setFormError(null);

    let cancelled = false;
    const loadInstructors = async () => {
      setLoadingInstructors(true);
      try {
        const { data } = await api.get<UserDto[]>("/users/instructors");
        if (!cancelled) {
          setInstructors(data);
        }
      } catch {
        if (!cancelled) {
          setInstructors([]);
        }
      } finally {
        if (!cancelled) {
          setLoadingInstructors(false);
        }
      }
    };
    void loadInstructors();

    return () => {
      cancelled = true;
    };
  }, [open, course]);

  const setField = <K extends keyof CourseFormState>(
    key: K,
    value: CourseFormState[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleInstructorSelect = (selectedId: string) => {
    setField("instructorUserId", selectedId);
    if (selectedId) {
      const matched = instructors.find(
        (inst) => String(inst.id) === selectedId
      );
      if (matched) {
        setField("instructorName", matched.fullName);
      }
    }
  };

  const validate = (): Record<string, string> => {
    const errors: Record<string, string> = {};
    if (!form.courseCode.trim()) {
      errors.courseCode = "Course code is required (e.g. CS201).";
    }
    if (!form.title.trim()) {
      errors.title = "Course title is required.";
    }
    if (!form.department.trim()) {
      errors.department = "Department is required.";
    }
    if (!form.instructorName.trim()) {
      errors.instructorName = "Instructor name is required.";
    }
    if (!form.semester.trim()) {
      errors.semester = "Semester is required (e.g. Fall 2026).";
    }
    const trimmedCredits = form.credits.trim();
    const creditsNum = Number(trimmedCredits);
    if (
      trimmedCredits === "" ||
      !Number.isInteger(creditsNum) ||
      creditsNum < 1 ||
      creditsNum > 12
    ) {
      errors.credits = "Credits must be a whole number between 1 and 12.";
    }
    const trimmedCapacity = form.maxCapacity.trim();
    const capacityNum = Number(trimmedCapacity);
    if (
      trimmedCapacity === "" ||
      !Number.isInteger(capacityNum) ||
      capacityNum < 1 ||
      capacityNum > 500
    ) {
      errors.maxCapacity =
        "Max capacity must be a whole number between 1 and 500.";
    }
    const trimmedFee = form.fee.trim();
    const feeNum = Number(trimmedFee);
    if (
      trimmedFee === "" ||
      Number.isNaN(feeNum) ||
      feeNum < 0 ||
      !/^\d+(\.\d{1,2})?$/.test(trimmedFee)
    ) {
      errors.fee = "Course fee must be 0 or greater (up to 2 decimal places).";
    }
    return errors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const clientErrors = validate();
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    const payload: CourseRequest = {
      courseCode: form.courseCode.trim(),
      title: form.title.trim(),
      description: form.description.trim() || null,
      credits: Number(form.credits),
      department: form.department.trim(),
      instructorName: form.instructorName.trim(),
      instructorUserId: form.instructorUserId
        ? Number(form.instructorUserId)
        : null,
      semester: form.semester.trim(),
      maxCapacity: Number(form.maxCapacity),
      fee: Number(Number(form.fee).toFixed(2)),
      status: form.status,
    };

    setSubmitting(true);
    try {
      if (isEdit && course) {
        await api.put<CourseDto>(`/courses/${course.id}`, payload);
        toast.success(
          "Course updated",
          `${payload.courseCode} — ${payload.title} has been updated.`
        );
      } else {
        await api.post<CourseDto>("/courses", payload);
        toast.success(
          "Course created",
          `${payload.courseCode} — ${payload.title} is now in the catalog.`
        );
      }
      onSaved();
      onClose();
    } catch (err) {
      const extracted = extractApiError(err);
      setFormError(extracted.message);
      if (Object.keys(extracted.fieldErrors).length > 0) {
        setFieldErrors(extracted.fieldErrors);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = (field: string) =>
    `mt-1 block w-full rounded-xl border bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 ${
      fieldErrors[field]
        ? "border-rose-300 focus:border-rose-400 focus:ring-rose-200"
        : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-100"
    }`;

  return (
    <Modal
      open={open}
      onClose={submitting ? () => undefined : onClose}
      title={isEdit ? "Edit Course" : "Create New Course"}
      subtitle={
        isEdit
          ? `Updating ${course?.courseCode}`
          : "Define course syllabus metadata, fee, instructor assignment, and seat limits."
      }
      maxWidthClass="max-w-2xl"
      footer={
        <>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="course-form"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {isEdit ? "Save Changes" : "Create Course"}
          </button>
        </>
      }
    >
      <form
        id="course-form"
        onSubmit={handleSubmit}
        className="space-y-4"
        noValidate
      >
        {formError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
          >
            {formError}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="courseCode"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Course Code <span className="text-rose-500">*</span>
            </label>
            <input
              id="courseCode"
              type="text"
              maxLength={30}
              placeholder="CS201"
              value={form.courseCode}
              onChange={(e) => setField("courseCode", e.target.value)}
              className={inputClass("courseCode")}
            />
            {fieldErrors.courseCode && (
              <p className="mt-1 text-xs text-rose-600">
                {fieldErrors.courseCode}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="courseStatus"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Status
            </label>
            <select
              id="courseStatus"
              value={form.status}
              onChange={(e) =>
                setField("status", e.target.value as CourseStatus)
              }
              className={inputClass("status")}
            >
              {COURSE_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
            {fieldErrors.status && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.status}</p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="courseTitle"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Course Title <span className="text-rose-500">*</span>
            </label>
            <input
              id="courseTitle"
              type="text"
              maxLength={150}
              placeholder="Data Structures and Algorithms"
              value={form.title}
              onChange={(e) => setField("title", e.target.value)}
              className={inputClass("title")}
            />
            {fieldErrors.title && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.title}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="department"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Department <span className="text-rose-500">*</span>
            </label>
            <input
              id="department"
              type="text"
              maxLength={100}
              placeholder="Computer Science"
              value={form.department}
              onChange={(e) => setField("department", e.target.value)}
              className={inputClass("department")}
            />
            {fieldErrors.department && (
              <p className="mt-1 text-xs text-rose-600">
                {fieldErrors.department}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="semester"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Semester <span className="text-rose-500">*</span>
            </label>
            <input
              id="semester"
              type="text"
              maxLength={40}
              placeholder="Fall 2026"
              value={form.semester}
              onChange={(e) => setField("semester", e.target.value)}
              className={inputClass("semester")}
            />
            {fieldErrors.semester && (
              <p className="mt-1 text-xs text-rose-600">
                {fieldErrors.semester}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="assignInstructor"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Assign Instructor (Optional)
            </label>
            <select
              id="assignInstructor"
              value={form.instructorUserId}
              disabled={loadingInstructors}
              onChange={(e) => handleInstructorSelect(e.target.value)}
              className={inputClass("instructorUserId")}
            >
              <option value="">
                {loadingInstructors
                  ? "Loading instructors…"
                  : "Unassigned (enter name manually)"}
              </option>
              {instructors.map((inst) => (
                <option key={inst.id} value={String(inst.id)}>
                  {inst.fullName} ({inst.email})
                </option>
              ))}
            </select>
            <p className="mt-1 text-[11px] text-slate-400">
              Links course to an instructor portal account &amp; auto-fills name.
            </p>
          </div>

          <div>
            <label
              htmlFor="instructorName"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Instructor Name <span className="text-rose-500">*</span>
            </label>
            <input
              id="instructorName"
              type="text"
              maxLength={120}
              placeholder="Dr. Nimal Fernando"
              value={form.instructorName}
              onChange={(e) => setField("instructorName", e.target.value)}
              className={inputClass("instructorName")}
            />
            {fieldErrors.instructorName && (
              <p className="mt-1 text-xs text-rose-600">
                {fieldErrors.instructorName}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="courseFee"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Course Fee (USD) <span className="text-rose-500">*</span>
            </label>
            <div className="relative mt-1">
              <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-sm font-semibold text-slate-400">
                $
              </span>
              <input
                id="courseFee"
                type="number"
                min={0}
                step="0.01"
                placeholder="250.00"
                value={form.fee}
                onChange={(e) => setField("fee", e.target.value)}
                className={`block w-full rounded-xl border bg-white py-2 pl-8 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 ${
                  fieldErrors.fee
                    ? "border-rose-300 focus:border-rose-400 focus:ring-rose-200"
                    : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-100"
                }`}
              />
            </div>
            {fieldErrors.fee && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.fee}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="credits"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Credits <span className="text-rose-500">*</span>
              </label>
              <input
                id="credits"
                type="number"
                min={1}
                max={12}
                value={form.credits}
                onChange={(e) => setField("credits", e.target.value)}
                className={inputClass("credits")}
              />
              {fieldErrors.credits && (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldErrors.credits}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="maxCapacity"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Capacity <span className="text-rose-500">*</span>
              </label>
              <input
                id="maxCapacity"
                type="number"
                min={1}
                max={500}
                value={form.maxCapacity}
                onChange={(e) => setField("maxCapacity", e.target.value)}
                className={inputClass("maxCapacity")}
              />
              {fieldErrors.maxCapacity && (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldErrors.maxCapacity}
                </p>
              )}
            </div>
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="description"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Description
            </label>
            <textarea
              id="description"
              rows={3}
              placeholder="Brief overview of course learning outcomes and prerequisites…"
              value={form.description}
              onChange={(e) => setField("description", e.target.value)}
              className={inputClass("description")}
            />
            {fieldErrors.description && (
              <p className="mt-1 text-xs text-rose-600">
                {fieldErrors.description}
              </p>
            )}
          </div>
        </div>
      </form>
    </Modal>
  );
}
