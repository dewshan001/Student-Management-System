"use client";

import React, { useEffect, useState } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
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
  status: CourseStatus;
}

const COURSE_CODE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9\s-]{1,29}$/;
const INSTRUCTOR_NAME_PATTERN = /^[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ\s.'-]*$/;

const FIELD_ORDER: ReadonlyArray<{ key: keyof CourseFormState; id: string }> = [
  { key: "courseCode", id: "courseCode" },
  { key: "status", id: "courseStatus" },
  { key: "title", id: "courseTitle" },
  { key: "department", id: "department" },
  { key: "semester", id: "semester" },
  { key: "instructorUserId", id: "assignInstructor" },
  { key: "instructorName", id: "instructorName" },
  { key: "credits", id: "credits" },
  { key: "maxCapacity", id: "maxCapacity" },
  { key: "description", id: "description" },
];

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
  status: course?.status ?? "OPEN",
});

function validateCourseForm(
  form: CourseFormState,
  currentEnrolledCount = 0
): Record<string, string> {
  const errors: Record<string, string> = {};

  const code = form.courseCode.trim();
  if (!code) {
    errors.courseCode = "Course code is required (e.g. CS201).";
  } else if (code.length < 2 || code.length > 30) {
    errors.courseCode = "Course code must be between 2 and 30 characters.";
  } else if (!COURSE_CODE_PATTERN.test(code)) {
    errors.courseCode =
      "Use letters, numbers, spaces, or hyphens only (e.g. CS201).";
  }

  const title = form.title.trim();
  if (!title) {
    errors.title = "Course title is required.";
  } else if (title.length < 3) {
    errors.title = "Course title must be at least 3 characters.";
  } else if (title.length > 150) {
    errors.title = "Course title must not exceed 150 characters.";
  }

  const dept = form.department.trim();
  if (!dept) {
    errors.department = "Department is required.";
  } else if (dept.length < 2) {
    errors.department = "Department must be at least 2 characters.";
  } else if (dept.length > 100) {
    errors.department = "Department must not exceed 100 characters.";
  }

  const semester = form.semester.trim();
  if (!semester) {
    errors.semester = "Semester is required (e.g. Fall 2026).";
  } else if (semester.length < 3) {
    errors.semester = "Semester must be at least 3 characters.";
  } else if (semester.length > 40) {
    errors.semester = "Semester must not exceed 40 characters.";
  }

  const instructor = form.instructorName.trim();
  if (!instructor) {
    errors.instructorName = "Instructor name is required.";
  } else if (instructor.length < 2) {
    errors.instructorName = "Instructor name must be at least 2 characters.";
  } else if (instructor.length > 120) {
    errors.instructorName = "Instructor name must not exceed 120 characters.";
  } else if (!INSTRUCTOR_NAME_PATTERN.test(instructor)) {
    errors.instructorName =
      "Instructor name must start with a letter and use valid name characters.";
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
      "Capacity must be a whole number between 1 and 500.";
  } else if (currentEnrolledCount > 0 && capacityNum < currentEnrolledCount) {
    errors.maxCapacity = `Capacity cannot be less than current enrollments (${currentEnrolledCount}).`;
  }

  if (form.description.trim().length > 1000) {
    errors.description = "Description must not exceed 1000 characters.";
  }

  return errors;
}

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
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(getInitialState(course));
    setHasSubmitted(false);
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
    setForm((prev) => {
      const nextForm = { ...prev, [key]: value };
      if (hasSubmitted) {
        const nextValidation = validateCourseForm(
          nextForm,
          course?.enrolledCount ?? 0
        );
        setFieldErrors((prevErrors) => {
          const updated = { ...prevErrors };
          if (nextValidation[key]) {
            updated[key] = nextValidation[key];
          } else {
            delete updated[key];
          }
          return updated;
        });
      }
      return nextForm;
    });
    setFormError(null);
  };

  const handleInstructorSelect = (selectedId: string) => {
    const matched = selectedId
      ? instructors.find((inst) => String(inst.id) === selectedId)
      : undefined;

    setForm((prev) => {
      const nextForm: CourseFormState = {
        ...prev,
        instructorUserId: selectedId,
        instructorName: matched ? matched.fullName : prev.instructorName,
      };
      if (hasSubmitted) {
        const nextValidation = validateCourseForm(
          nextForm,
          course?.enrolledCount ?? 0
        );
        setFieldErrors((prevErrors) => {
          const updated = { ...prevErrors };
          delete updated.instructorUserId;
          if (nextValidation.instructorName) {
            updated.instructorName = nextValidation.instructorName;
          } else {
            delete updated.instructorName;
          }
          return updated;
        });
      }
      return nextForm;
    });
    setFormError(null);
  };

  const focusFirstInvalid = (errors: Record<string, string>) => {
    for (const field of FIELD_ORDER) {
      if (errors[field.key]) {
        const el = document.getElementById(field.id);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
          el.focus({ preventScroll: true });
        }
        break;
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setHasSubmitted(true);

    const clientErrors = validateCourseForm(form, course?.enrolledCount ?? 0);
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      focusFirstInvalid(clientErrors);
      return;
    }

    setFieldErrors({});
    const payload: CourseRequest = {
      courseCode: form.courseCode.trim().toUpperCase(),
      title: form.title.trim(),
      description: form.description.trim() || null,
      credits: Number(form.credits.trim()),
      department: form.department.trim(),
      instructorName: form.instructorName.trim(),
      instructorUserId: form.instructorUserId
        ? Number(form.instructorUserId)
        : null,
      semester: form.semester.trim(),
      maxCapacity: Number(form.maxCapacity.trim()),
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
        focusFirstInvalid(extracted.fieldErrors);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = (field: string) =>
    `mt-1 block w-full rounded-xl border bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 ${
      fieldErrors[field]
        ? "border-rose-400 focus:border-rose-500 focus:ring-rose-200 dark:border-rose-500/70 dark:focus:ring-rose-500/25"
        : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-100 dark:border-slate-700 dark:focus:border-indigo-400 dark:focus:ring-indigo-500/25"
    }`;

  const errorCount = Object.keys(fieldErrors).length;

  return (
    <Modal
      open={open}
      onClose={submitting ? () => undefined : onClose}
      title={isEdit ? "Edit Course" : "Create New Course"}
      subtitle={
        isEdit
          ? `Updating ${course?.courseCode}`
          : "Define course metadata, instructor assignment, and seat capacity."
      }
      maxWidthClass="max-w-2xl"
      footer={
        <>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="btn-modern rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="course-form"
            disabled={submitting}
            className="btn-modern inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-indigo-500 dark:hover:bg-indigo-400"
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
            className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {hasSubmitted && !formError && errorCount > 0 && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-200"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>
              Please fix the {errorCount} highlighted{" "}
              {errorCount === 1 ? "field" : "fields"} below.
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="courseCode"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300"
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
              aria-invalid={Boolean(fieldErrors.courseCode)}
              aria-describedby={
                fieldErrors.courseCode ? "courseCode-error" : undefined
              }
              className={inputClass("courseCode")}
            />
            {fieldErrors.courseCode && (
              <p
                id="courseCode-error"
                role="alert"
                className="mt-1 flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{fieldErrors.courseCode}</span>
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="courseStatus"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300"
            >
              Status
            </label>
            <select
              id="courseStatus"
              value={form.status}
              onChange={(e) =>
                setField("status", e.target.value as CourseStatus)
              }
              aria-invalid={Boolean(fieldErrors.status)}
              aria-describedby={
                fieldErrors.status ? "courseStatus-error" : undefined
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
              <p
                id="courseStatus-error"
                role="alert"
                className="mt-1 flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{fieldErrors.status}</span>
              </p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="courseTitle"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300"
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
              aria-invalid={Boolean(fieldErrors.title)}
              aria-describedby={
                fieldErrors.title ? "courseTitle-error" : undefined
              }
              className={inputClass("title")}
            />
            {fieldErrors.title && (
              <p
                id="courseTitle-error"
                role="alert"
                className="mt-1 flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{fieldErrors.title}</span>
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="department"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300"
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
              aria-invalid={Boolean(fieldErrors.department)}
              aria-describedby={
                fieldErrors.department ? "department-error" : undefined
              }
              className={inputClass("department")}
            />
            {fieldErrors.department && (
              <p
                id="department-error"
                role="alert"
                className="mt-1 flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{fieldErrors.department}</span>
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="semester"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300"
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
              aria-invalid={Boolean(fieldErrors.semester)}
              aria-describedby={
                fieldErrors.semester ? "semester-error" : undefined
              }
              className={inputClass("semester")}
            />
            {fieldErrors.semester && (
              <p
                id="semester-error"
                role="alert"
                className="mt-1 flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{fieldErrors.semester}</span>
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="assignInstructor"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300"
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
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Links course to an instructor account &amp; auto-fills name.
            </p>
          </div>

          <div>
            <label
              htmlFor="instructorName"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300"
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
              aria-invalid={Boolean(fieldErrors.instructorName)}
              aria-describedby={
                fieldErrors.instructorName ? "instructorName-error" : undefined
              }
              className={inputClass("instructorName")}
            />
            {fieldErrors.instructorName && (
              <p
                id="instructorName-error"
                role="alert"
                className="mt-1 flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{fieldErrors.instructorName}</span>
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="credits"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300"
            >
              Credits (1–12) <span className="text-rose-500">*</span>
            </label>
            <input
              id="credits"
              type="number"
              min={1}
              max={12}
              step={1}
              value={form.credits}
              onChange={(e) => setField("credits", e.target.value)}
              aria-invalid={Boolean(fieldErrors.credits)}
              aria-describedby={
                fieldErrors.credits ? "credits-error" : undefined
              }
              className={inputClass("credits")}
            />
            {fieldErrors.credits && (
              <p
                id="credits-error"
                role="alert"
                className="mt-1 flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{fieldErrors.credits}</span>
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="maxCapacity"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300"
            >
              Capacity (1–500) <span className="text-rose-500">*</span>
            </label>
            <input
              id="maxCapacity"
              type="number"
              min={1}
              max={500}
              step={1}
              value={form.maxCapacity}
              onChange={(e) => setField("maxCapacity", e.target.value)}
              aria-invalid={Boolean(fieldErrors.maxCapacity)}
              aria-describedby={
                fieldErrors.maxCapacity ? "maxCapacity-error" : undefined
              }
              className={inputClass("maxCapacity")}
            />
            {fieldErrors.maxCapacity && (
              <p
                id="maxCapacity-error"
                role="alert"
                className="mt-1 flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{fieldErrors.maxCapacity}</span>
              </p>
            )}
          </div>

          <div className="sm:col-span-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="description"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300"
              >
                Description
              </label>
              <span className="text-[11px] text-slate-400 dark:text-slate-500">
                {form.description.trim().length}/1000
              </span>
            </div>
            <textarea
              id="description"
              rows={3}
              maxLength={1000}
              placeholder="Brief overview of course learning outcomes and prerequisites…"
              value={form.description}
              onChange={(e) => setField("description", e.target.value)}
              aria-invalid={Boolean(fieldErrors.description)}
              aria-describedby={
                fieldErrors.description ? "description-error" : undefined
              }
              className={inputClass("description")}
            />
            {fieldErrors.description && (
              <p
                id="description-error"
                role="alert"
                className="mt-1 flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{fieldErrors.description}</span>
              </p>
            )}
          </div>
        </div>
      </form>
    </Modal>
  );
}
