"use client";

import React, { useEffect, useState } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import api, { extractApiError } from "@/lib/api";
import { getLocalTodayDate, STUDENT_STATUSES } from "@/lib/format";
import { validateEmailField } from "@/lib/authValidation";
import { useToast } from "@/context/ToastContext";
import { Modal } from "@/components/ui/Modal";
import type { StudentDto, StudentPayload, StudentStatus } from "@/types/api";

interface StudentFormModalProps {
  open: boolean;
  student: StudentDto | null;
  onClose: () => void;
  onSaved: () => void;
}

interface StudentFormState {
  studentCode: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  address: string;
  enrollmentDate: string;
  status: StudentStatus;
  gpa: string;
}

const STUDENT_CODE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{2,29}$/;
const NAME_PART_PATTERN = /^[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ\s.'-]*$/;
const PHONE_PATTERN = /^[+]?[\d\s()-]{7,30}$/;
const GPA_PATTERN = /^([0-3](\.\d{1,2})?|4(\.0{1,2})?)$/;

const FIELD_ORDER: ReadonlyArray<{ key: keyof StudentFormState; id: string }> = [
  { key: "studentCode", id: "studentCode" },
  { key: "status", id: "status" },
  { key: "firstName", id: "firstName" },
  { key: "lastName", id: "lastName" },
  { key: "email", id: "email" },
  { key: "phone", id: "phone" },
  { key: "dateOfBirth", id: "dateOfBirth" },
  { key: "enrollmentDate", id: "enrollmentDate" },
  { key: "gpa", id: "gpa" },
  { key: "address", id: "address" },
];

const getInitialState = (
  student: StudentDto | null,
  includeTodayDefault = false
): StudentFormState => ({
  studentCode: student?.studentCode ?? "",
  firstName: student?.firstName ?? "",
  lastName: student?.lastName ?? "",
  email: student?.email ?? "",
  phone: student?.phone ?? "",
  dateOfBirth: student?.dateOfBirth ?? "",
  address: student?.address ?? "",
  enrollmentDate:
    student?.enrollmentDate ?? (includeTodayDefault ? getLocalTodayDate() : ""),
  status: student?.status ?? "ACTIVE",
  gpa:
    student?.gpa !== null && student?.gpa !== undefined
      ? String(student.gpa)
      : "",
});

function validateStudentForm(form: StudentFormState): Record<string, string> {
  const errors: Record<string, string> = {};

  const code = form.studentCode.trim();
  if (!code) {
    errors.studentCode = "Student code is required (e.g. STU-2026-015).";
  } else if (code.length < 3 || code.length > 30) {
    errors.studentCode = "Student code must be between 3 and 30 characters.";
  } else if (!STUDENT_CODE_PATTERN.test(code)) {
    errors.studentCode =
      "Use letters, numbers, hyphens, or underscores only (e.g. STU-2026-015).";
  }

  const firstName = form.firstName.trim();
  if (!firstName) {
    errors.firstName = "First name is required.";
  } else if (firstName.length < 2 || firstName.length > 80) {
    errors.firstName = "First name must be between 2 and 80 characters.";
  } else if (!NAME_PART_PATTERN.test(firstName)) {
    errors.firstName =
      "First name must start with a letter and use valid name characters.";
  }

  const lastName = form.lastName.trim();
  if (!lastName) {
    errors.lastName = "Last name is required.";
  } else if (lastName.length < 2 || lastName.length > 80) {
    errors.lastName = "Last name must be between 2 and 80 characters.";
  } else if (!NAME_PART_PATTERN.test(lastName)) {
    errors.lastName =
      "Last name must start with a letter and use valid name characters.";
  }

  const emailErr = validateEmailField(form.email);
  if (emailErr) {
    errors.email = emailErr;
  }

  const phone = form.phone.trim();
  if (phone !== "") {
    const digitCount = (phone.match(/\d/g) ?? []).length;
    if (!PHONE_PATTERN.test(phone) || digitCount < 7 || digitCount > 15) {
      errors.phone =
        "Enter a valid phone number with 7–15 digits (e.g. +94 77 123 4567).";
    }
  }

  const today = getLocalTodayDate();
  const dob = form.dateOfBirth.trim();
  if (dob !== "") {
    if (dob >= today) {
      errors.dateOfBirth = "Date of birth must be in the past.";
    } else {
      const dobYear = Number(dob.slice(0, 4));
      const currentYear = Number(today.slice(0, 4));
      const approxAge = currentYear - dobYear;
      if (approxAge < 10 || approxAge > 120) {
        errors.dateOfBirth =
          "Enter a realistic date of birth (age between 10 and 120).";
      }
    }
  }

  const enrollDate = form.enrollmentDate.trim();
  if (enrollDate !== "" && dob !== "" && enrollDate <= dob) {
    errors.enrollmentDate = "Enrollment date must be after date of birth.";
  }

  const trimmedGpa = form.gpa.trim();
  if (trimmedGpa !== "") {
    const numericGpa = Number(trimmedGpa);
    if (Number.isNaN(numericGpa) || numericGpa < 0 || numericGpa > 4) {
      errors.gpa = "GPA must be a number between 0.00 and 4.00.";
    } else if (!GPA_PATTERN.test(trimmedGpa)) {
      errors.gpa = "GPA must be between 0.00 and 4.00 with up to 2 decimals.";
    }
  }

  if (form.address.trim().length > 255) {
    errors.address = "Address must not exceed 255 characters.";
  }

  return errors;
}

export function StudentFormModal({
  open,
  student,
  onClose,
  onSaved,
}: StudentFormModalProps) {
  const toast = useToast();
  const isEdit = Boolean(student);
  const [form, setForm] = useState<StudentFormState>(() =>
    getInitialState(student)
  );
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(getInitialState(student, true));
      setHasSubmitted(false);
      setFieldErrors({});
      setFormError(null);
    }
  }, [open, student]);

  const setField = <K extends keyof StudentFormState>(
    key: K,
    value: StudentFormState[K]
  ) => {
    setForm((prev) => {
      const nextForm = { ...prev, [key]: value };
      if (hasSubmitted) {
        const nextValidation = validateStudentForm(nextForm);
        setFieldErrors((prevErrors) => {
          const updated = { ...prevErrors };
          if (nextValidation[key]) {
            updated[key] = nextValidation[key];
          } else {
            delete updated[key];
          }
          if (key === "dateOfBirth" || key === "enrollmentDate") {
            if (nextValidation.enrollmentDate) {
              updated.enrollmentDate = nextValidation.enrollmentDate;
            } else {
              delete updated.enrollmentDate;
            }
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

    const clientErrors = validateStudentForm(form);
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      focusFirstInvalid(clientErrors);
      return;
    }

    setFieldErrors({});
    const payload: StudentPayload = {
      studentCode: form.studentCode.trim().toUpperCase(),
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim() || null,
      dateOfBirth: form.dateOfBirth.trim() || null,
      address: form.address.trim() || null,
      enrollmentDate: form.enrollmentDate.trim() || null,
      status: form.status,
      gpa: form.gpa.trim() !== "" ? Number(form.gpa.trim()) : null,
    };

    setSubmitting(true);
    try {
      if (isEdit && student) {
        await api.put<StudentDto>(`/students/${student.id}`, payload);
        toast.success(
          "Student updated",
          `${payload.firstName} ${payload.lastName} has been updated.`
        );
      } else {
        await api.post<StudentDto>("/students", payload);
        toast.success(
          "Student created",
          `${payload.firstName} ${payload.lastName} was added to the directory.`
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
      title={isEdit ? "Edit Student" : "Add New Student"}
      subtitle={
        isEdit
          ? `Updating profile for ${student?.studentCode}`
          : "Enter student academic profile details below."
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
            form="student-form"
            disabled={submitting}
            className="btn-modern inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-indigo-500 dark:hover:bg-indigo-400"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {isEdit ? "Save Changes" : "Create Student"}
          </button>
        </>
      }
    >
      <form
        id="student-form"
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
              htmlFor="studentCode"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300"
            >
              Student Code <span className="text-rose-500">*</span>
            </label>
            <input
              id="studentCode"
              type="text"
              maxLength={30}
              placeholder="STU-2026-015"
              value={form.studentCode}
              onChange={(e) => setField("studentCode", e.target.value)}
              aria-invalid={Boolean(fieldErrors.studentCode)}
              aria-describedby={
                fieldErrors.studentCode ? "studentCode-error" : undefined
              }
              className={inputClass("studentCode")}
            />
            {fieldErrors.studentCode && (
              <p
                id="studentCode-error"
                role="alert"
                className="mt-1 flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{fieldErrors.studentCode}</span>
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="status"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300"
            >
              Status
            </label>
            <select
              id="status"
              value={form.status}
              onChange={(e) =>
                setField("status", e.target.value as StudentStatus)
              }
              aria-invalid={Boolean(fieldErrors.status)}
              aria-describedby={
                fieldErrors.status ? "status-error" : undefined
              }
              className={inputClass("status")}
            >
              {STUDENT_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
            {fieldErrors.status && (
              <p
                id="status-error"
                role="alert"
                className="mt-1 flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{fieldErrors.status}</span>
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="firstName"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300"
            >
              First Name <span className="text-rose-500">*</span>
            </label>
            <input
              id="firstName"
              type="text"
              maxLength={80}
              placeholder="Amal"
              value={form.firstName}
              onChange={(e) => setField("firstName", e.target.value)}
              aria-invalid={Boolean(fieldErrors.firstName)}
              aria-describedby={
                fieldErrors.firstName ? "firstName-error" : undefined
              }
              className={inputClass("firstName")}
            />
            {fieldErrors.firstName && (
              <p
                id="firstName-error"
                role="alert"
                className="mt-1 flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{fieldErrors.firstName}</span>
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="lastName"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300"
            >
              Last Name <span className="text-rose-500">*</span>
            </label>
            <input
              id="lastName"
              type="text"
              maxLength={80}
              placeholder="Silva"
              value={form.lastName}
              onChange={(e) => setField("lastName", e.target.value)}
              aria-invalid={Boolean(fieldErrors.lastName)}
              aria-describedby={
                fieldErrors.lastName ? "lastName-error" : undefined
              }
              className={inputClass("lastName")}
            />
            {fieldErrors.lastName && (
              <p
                id="lastName-error"
                role="alert"
                className="mt-1 flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{fieldErrors.lastName}</span>
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="email"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300"
            >
              Email Address <span className="text-rose-500">*</span>
            </label>
            <input
              id="email"
              type="email"
              maxLength={160}
              placeholder="amal.silva@student.edu"
              value={form.email}
              onChange={(e) => setField("email", e.target.value)}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? "email-error" : undefined}
              className={inputClass("email")}
            />
            {fieldErrors.email && (
              <p
                id="email-error"
                role="alert"
                className="mt-1 flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{fieldErrors.email}</span>
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="phone"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300"
            >
              Phone
            </label>
            <input
              id="phone"
              type="tel"
              maxLength={30}
              placeholder="+94 77 123 4567"
              value={form.phone}
              onChange={(e) => setField("phone", e.target.value)}
              aria-invalid={Boolean(fieldErrors.phone)}
              aria-describedby={fieldErrors.phone ? "phone-error" : undefined}
              className={inputClass("phone")}
            />
            {fieldErrors.phone && (
              <p
                id="phone-error"
                role="alert"
                className="mt-1 flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{fieldErrors.phone}</span>
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="dateOfBirth"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300"
            >
              Date of Birth
            </label>
            <input
              id="dateOfBirth"
              type="date"
              max={getLocalTodayDate()}
              value={form.dateOfBirth}
              onChange={(e) => setField("dateOfBirth", e.target.value)}
              aria-invalid={Boolean(fieldErrors.dateOfBirth)}
              aria-describedby={
                fieldErrors.dateOfBirth ? "dateOfBirth-error" : undefined
              }
              className={inputClass("dateOfBirth")}
            />
            {fieldErrors.dateOfBirth && (
              <p
                id="dateOfBirth-error"
                role="alert"
                className="mt-1 flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{fieldErrors.dateOfBirth}</span>
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="enrollmentDate"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300"
            >
              Enrollment Date
            </label>
            <input
              id="enrollmentDate"
              type="date"
              value={form.enrollmentDate}
              onChange={(e) => setField("enrollmentDate", e.target.value)}
              aria-invalid={Boolean(fieldErrors.enrollmentDate)}
              aria-describedby={
                fieldErrors.enrollmentDate ? "enrollmentDate-error" : undefined
              }
              className={inputClass("enrollmentDate")}
            />
            {fieldErrors.enrollmentDate && (
              <p
                id="enrollmentDate-error"
                role="alert"
                className="mt-1 flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{fieldErrors.enrollmentDate}</span>
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="gpa"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300"
            >
              GPA (0.00 – 4.00)
            </label>
            <input
              id="gpa"
              type="number"
              step="0.01"
              min="0"
              max="4"
              placeholder="3.75"
              value={form.gpa}
              onChange={(e) => setField("gpa", e.target.value)}
              aria-invalid={Boolean(fieldErrors.gpa)}
              aria-describedby={fieldErrors.gpa ? "gpa-error" : undefined}
              className={inputClass("gpa")}
            />
            {fieldErrors.gpa && (
              <p
                id="gpa-error"
                role="alert"
                className="mt-1 flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{fieldErrors.gpa}</span>
              </p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="address"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300"
            >
              Address
            </label>
            <input
              id="address"
              type="text"
              maxLength={255}
              placeholder="42 Galle Road, Colombo"
              value={form.address}
              onChange={(e) => setField("address", e.target.value)}
              aria-invalid={Boolean(fieldErrors.address)}
              aria-describedby={
                fieldErrors.address ? "address-error" : undefined
              }
              className={inputClass("address")}
            />
            {fieldErrors.address && (
              <p
                id="address-error"
                role="alert"
                className="mt-1 flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{fieldErrors.address}</span>
              </p>
            )}
          </div>
        </div>
      </form>
    </Modal>
  );
}
