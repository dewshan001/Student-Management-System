"use client";

import React, { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import api, { extractApiError } from "@/lib/api";
import { getLocalTodayDate, isValidEmail, STUDENT_STATUSES } from "@/lib/format";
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
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(getInitialState(student, true));
      setFieldErrors({});
      setFormError(null);
    }
  }, [open, student]);

  const setField = <K extends keyof StudentFormState>(
    key: K,
    value: StudentFormState[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const validate = (): Record<string, string> => {
    const errors: Record<string, string> = {};
    if (!form.studentCode.trim()) {
      errors.studentCode = "Student code is required (e.g. STU-2026-015).";
    }
    if (!form.firstName.trim()) {
      errors.firstName = "First name is required.";
    }
    if (!form.lastName.trim()) {
      errors.lastName = "Last name is required.";
    }
    if (!form.email.trim()) {
      errors.email = "Email address is required.";
    } else if (!isValidEmail(form.email)) {
      errors.email = "Enter a valid email address.";
    }
    const trimmedGpa = form.gpa.trim();
    if (trimmedGpa !== "") {
      const numericGpa = Number(trimmedGpa);
      if (Number.isNaN(numericGpa) || numericGpa < 0 || numericGpa > 4) {
        errors.gpa = "GPA must be a number between 0.00 and 4.00.";
      } else if (!/^\d(\.\d{1,2})?$/.test(trimmedGpa)) {
        errors.gpa = "GPA must have at most 2 decimal places.";
      }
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

    const payload: StudentPayload = {
      studentCode: form.studentCode.trim(),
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
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="student-form"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {isEdit ? "Save Changes" : "Create Student"}
          </button>
        </>
      }
    >
      <form id="student-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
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
              htmlFor="studentCode"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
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
              className={inputClass("studentCode")}
            />
            {fieldErrors.studentCode && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.studentCode}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="status"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Status
            </label>
            <select
              id="status"
              value={form.status}
              onChange={(e) =>
                setField("status", e.target.value as StudentStatus)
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
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.status}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="firstName"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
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
              className={inputClass("firstName")}
            />
            {fieldErrors.firstName && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.firstName}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="lastName"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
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
              className={inputClass("lastName")}
            />
            {fieldErrors.lastName && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.lastName}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="email"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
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
              className={inputClass("email")}
            />
            {fieldErrors.email && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.email}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="phone"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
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
              className={inputClass("phone")}
            />
            {fieldErrors.phone && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.phone}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="dateOfBirth"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Date of Birth
            </label>
            <input
              id="dateOfBirth"
              type="date"
              value={form.dateOfBirth}
              onChange={(e) => setField("dateOfBirth", e.target.value)}
              className={inputClass("dateOfBirth")}
            />
            {fieldErrors.dateOfBirth && (
              <p className="mt-1 text-xs text-rose-600">
                {fieldErrors.dateOfBirth}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="enrollmentDate"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Enrollment Date
            </label>
            <input
              id="enrollmentDate"
              type="date"
              value={form.enrollmentDate}
              onChange={(e) => setField("enrollmentDate", e.target.value)}
              className={inputClass("enrollmentDate")}
            />
            {fieldErrors.enrollmentDate && (
              <p className="mt-1 text-xs text-rose-600">
                {fieldErrors.enrollmentDate}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="gpa"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              GPA (0.00 - 4.00)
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
              className={inputClass("gpa")}
            />
            {fieldErrors.gpa && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.gpa}</p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="address"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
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
              className={inputClass("address")}
            />
            {fieldErrors.address && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.address}</p>
            )}
          </div>
        </div>
      </form>
    </Modal>
  );
}
