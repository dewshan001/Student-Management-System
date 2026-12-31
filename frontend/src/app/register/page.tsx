"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { m } from "motion/react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  User,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { AuthStageLayout } from "@/components/auth/AuthStageLayout";
import { extractApiError } from "@/lib/api";
import {
  evaluatePasswordStrength,
  validateConfirmPassword,
  validateEmailField,
  validateFullNameField,
  validateRegisterPassword,
} from "@/lib/authValidation";
import type { UserRole } from "@/types/api";

type RegisterField = "fullName" | "email" | "password" | "confirmPassword";

interface CampusRoleOption {
  value: UserRole;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  iconClass: string;
  activeBorderClass: string;
}

const CAMPUS_ROLE_OPTIONS: CampusRoleOption[] = [
  {
    value: "STUDENT",
    title: "Student",
    description: "Enroll in courses, pay tuition, and track GPA & receipts.",
    icon: GraduationCap,
    iconClass:
      "bg-emerald-600/15 text-emerald-700 dark:bg-emerald-400/20 dark:text-emerald-300",
    activeBorderClass:
      "border-emerald-500/80 bg-emerald-50/75 dark:border-emerald-400/70 dark:bg-emerald-500/15",
  },
  {
    value: "INSTRUCTOR",
    title: "Faculty",
    description: "Review assigned course rosters and publish student grades.",
    icon: BookOpen,
    iconClass:
      "bg-amber-600/15 text-amber-700 dark:bg-amber-400/20 dark:text-amber-300",
    activeBorderClass:
      "border-amber-500/80 bg-amber-50/75 dark:border-amber-400/70 dark:bg-amber-500/15",
  },
  {
    value: "ADMIN",
    title: "Registrar / Admin",
    description: "Manage courses, tuition ledger, and campus user directory.",
    icon: ShieldCheck,
    iconClass:
      "bg-indigo-600/15 text-indigo-700 dark:bg-indigo-400/20 dark:text-indigo-300",
    activeBorderClass:
      "border-indigo-500/80 bg-indigo-50/75 dark:border-indigo-400/70 dark:bg-indigo-500/15",
  },
];

const STRENGTH_SEGMENT_COLORS: Record<1 | 2 | 3 | 4, string> = {
  1: "bg-rose-500 dark:bg-rose-400",
  2: "bg-amber-500 dark:bg-amber-400",
  3: "bg-sky-500 dark:bg-sky-400",
  4: "bg-emerald-500 dark:bg-emerald-400",
};

const STRENGTH_LABEL_COLORS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: "text-rose-600 dark:text-rose-400",
  1: "text-rose-600 dark:text-rose-400",
  2: "text-amber-700 dark:text-amber-300",
  3: "text-sky-700 dark:text-sky-300",
  4: "text-emerald-700 dark:text-emerald-300",
};

export default function RegisterPage() {
  const router = useRouter();
  const { user, loading: authLoading, register } = useAuth();
  const toast = useToast();

  const fullNameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmPasswordRef = useRef<HTMLInputElement>(null);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState<UserRole>("STUDENT");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);

  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<RegisterField, string>>
  >({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!authLoading && user) {
      router.replace("/dashboard");
    }
  }, [authLoading, user, router]);

  const passwordStrength = evaluatePasswordStrength(password);

  const setSingleFieldError = (field: RegisterField, error: string | null) => {
    setFieldErrors((prev) => {
      if (!error) {
        if (!prev[field]) return prev;
        const next = { ...prev };
        delete next[field];
        return next;
      }
      if (prev[field] === error) return prev;
      return { ...prev, [field]: error };
    });
  };

  const handleFullNameChange = (value: string) => {
    setFullName(value);
    setFormError(null);
    if (hasSubmitted) {
      setSingleFieldError("fullName", validateFullNameField(value));
    }
  };

  const handleEmailChange = (value: string) => {
    setEmail(value);
    setFormError(null);
    if (hasSubmitted) {
      setSingleFieldError("email", validateEmailField(value));
    }
  };

  const handlePasswordChange = (value: string) => {
    setPassword(value);
    setFormError(null);
    if (hasSubmitted) {
      setSingleFieldError("password", validateRegisterPassword(value));
      setSingleFieldError(
        "confirmPassword",
        validateConfirmPassword(value, confirmPassword)
      );
    }
  };

  const handleConfirmPasswordChange = (value: string) => {
    setConfirmPassword(value);
    setFormError(null);
    if (hasSubmitted) {
      setSingleFieldError(
        "confirmPassword",
        validateConfirmPassword(password, value)
      );
    }
  };

  const handlePasswordBlur = () => {
    setCapsLockOn(false);
  };

  const handlePasswordKeyEvent = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (typeof e.getModifierState === "function") {
      setCapsLockOn(e.getModifierState("CapsLock"));
    }
  };

  const focusFirstInvalid = (
    errors: Partial<Record<RegisterField, string>>
  ) => {
    const target = errors.fullName
      ? fullNameRef.current
      : errors.email
        ? emailRef.current
        : errors.password
          ? passwordRef.current
          : errors.confirmPassword
            ? confirmPasswordRef.current
            : null;
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "center" });
      target.focus({ preventScroll: true });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setHasSubmitted(true);

    const nextErrors: Partial<Record<RegisterField, string>> = {};
    const fullNameErr = validateFullNameField(fullName);
    const emailErr = validateEmailField(email);
    const passwordErr = validateRegisterPassword(password);
    const confirmErr = validateConfirmPassword(password, confirmPassword);

    if (fullNameErr) nextErrors.fullName = fullNameErr;
    if (emailErr) nextErrors.email = emailErr;
    if (passwordErr) nextErrors.password = passwordErr;
    if (confirmErr) nextErrors.confirmPassword = confirmErr;

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      focusFirstInvalid(nextErrors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const res = await register({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        role,
      });
      toast.success(
        "Campus account created",
        `Welcome to ScholarOS, ${res.user.fullName}!`
      );
      router.replace("/dashboard");
    } catch (err) {
      const extracted = extractApiError(err);
      setFormError(extracted.message);
      if (Object.keys(extracted.fieldErrors).length > 0) {
        const mapped: Partial<Record<RegisterField, string>> = {};
        if (extracted.fieldErrors.fullName) {
          mapped.fullName = extracted.fieldErrors.fullName;
        }
        if (extracted.fieldErrors.email) {
          mapped.email = extracted.fieldErrors.email;
        }
        if (extracted.fieldErrors.password) {
          mapped.password = extracted.fieldErrors.password;
        }
        if (extracted.fieldErrors.confirmPassword) {
          mapped.confirmPassword = extracted.fieldErrors.confirmPassword;
        }
        setFieldErrors(mapped);
        focusFirstInvalid(mapped);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const validationErrorCount = Object.keys(fieldErrors).length;

  const isFullNameValid =
    hasSubmitted &&
    !fieldErrors.fullName &&
    fullName.trim().length > 0 &&
    validateFullNameField(fullName) === null;

  const isEmailValid =
    hasSubmitted &&
    !fieldErrors.email &&
    email.trim().length > 0 &&
    validateEmailField(email) === null;

  const isConfirmValid =
    confirmPassword.length > 0 &&
    validateConfirmPassword(password, confirmPassword) === null;

  const passwordChecklist = [
    { key: "minLength", label: "8+ characters", met: passwordStrength.checks.minLength },
    { key: "hasUpper", label: "Uppercase letter", met: passwordStrength.checks.hasUpper },
    { key: "hasLower", label: "Lowercase letter", met: passwordStrength.checks.hasLower },
    { key: "hasNumber", label: "Number", met: passwordStrength.checks.hasNumber },
    { key: "hasSpecial", label: "Special symbol", met: passwordStrength.checks.hasSpecial },
  ];

  const activeSegmentColor =
    passwordStrength.score > 0
      ? STRENGTH_SEGMENT_COLORS[passwordStrength.score as 1 | 2 | 3 | 4]
      : "bg-slate-200 dark:bg-slate-800";

  return (
    <AuthStageLayout
      mode="register"
      eyebrow="University Portal Registration"
      title="Create your"
      accentTitle="Campus Account"
      subtitle="Join ScholarOS to enroll in courses, manage class rosters, or oversee academic records."
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-6">
        {formError && (
          <div
            role="alert"
            aria-live="assertive"
            className="flex items-start gap-2.5 rounded-2xl border border-rose-300/90 bg-rose-50/95 px-4 py-3 text-sm font-medium text-rose-800 shadow-sm dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          {/* Full Name & Email */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="reg-fullName"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200"
              >
                Full Name <span className="text-rose-500">*</span>
              </label>
              <div className="relative mt-1.5">
                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400 dark:text-slate-500">
                  <User className="h-4 w-4" aria-hidden="true" />
                </span>
                <input
                  ref={fullNameRef}
                  id="reg-fullName"
                  name="fullName"
                  type="text"
                  maxLength={120}
                  autoComplete="name"
                  placeholder="Amal Silva"
                  value={fullName}
                  onChange={(e) => handleFullNameChange(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.fullName)}
                  aria-describedby={
                    fieldErrors.fullName ? "reg-fullName-error" : undefined
                  }
                  className={`block w-full rounded-xl border bg-white/95 py-2.5 pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 shadow-sm transition-colors focus:bg-white focus:outline-none focus:ring-2 dark:bg-slate-900/85 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-900 ${
                    fieldErrors.fullName
                      ? "border-rose-400 focus:border-rose-500 focus:ring-rose-200 dark:border-rose-500/70 dark:focus:border-rose-400 dark:focus:ring-rose-500/25"
                      : isFullNameValid
                        ? "border-emerald-400/90 focus:border-emerald-500 focus:ring-emerald-100 dark:border-emerald-500/50 dark:focus:border-emerald-400 dark:focus:ring-emerald-500/20"
                        : "border-slate-300/90 focus:border-indigo-500 focus:ring-indigo-100 dark:border-slate-700/80 dark:focus:border-indigo-400 dark:focus:ring-indigo-500/25"
                  }`}
                />
                {isFullNameValid && (
                  <span
                    className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5 text-emerald-600 dark:text-emerald-400"
                    aria-hidden="true"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                  </span>
                )}
              </div>
              {fieldErrors.fullName && (
                <p
                  id="reg-fullName-error"
                  role="alert"
                  className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{fieldErrors.fullName}</span>
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="reg-email"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200"
              >
                University Email <span className="text-rose-500">*</span>
              </label>
              <div className="relative mt-1.5">
                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400 dark:text-slate-500">
                  <Mail className="h-4 w-4" aria-hidden="true" />
                </span>
                <input
                  ref={emailRef}
                  id="reg-email"
                  name="email"
                  type="email"
                  maxLength={160}
                  autoComplete="email"
                  placeholder="amal@university.edu"
                  value={email}
                  onChange={(e) => handleEmailChange(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={
                    fieldErrors.email ? "reg-email-error" : undefined
                  }
                  className={`block w-full rounded-xl border bg-white/95 py-2.5 pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 shadow-sm transition-colors focus:bg-white focus:outline-none focus:ring-2 dark:bg-slate-900/85 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-900 ${
                    fieldErrors.email
                      ? "border-rose-400 focus:border-rose-500 focus:ring-rose-200 dark:border-rose-500/70 dark:focus:border-rose-400 dark:focus:ring-rose-500/25"
                      : isEmailValid
                        ? "border-emerald-400/90 focus:border-emerald-500 focus:ring-emerald-100 dark:border-emerald-500/50 dark:focus:border-emerald-400 dark:focus:ring-emerald-500/20"
                        : "border-slate-300/90 focus:border-indigo-500 focus:ring-indigo-100 dark:border-slate-700/80 dark:focus:border-indigo-400 dark:focus:ring-indigo-500/25"
                  }`}
                />
                {isEmailValid && (
                  <span
                    className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5 text-emerald-600 dark:text-emerald-400"
                    aria-hidden="true"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                  </span>
                )}
              </div>
              {fieldErrors.email && (
                <p
                  id="reg-email-error"
                  role="alert"
                  className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{fieldErrors.email}</span>
                </p>
              )}
            </div>
          </div>

          {/* Password & Confirm Password */}
          <div className="space-y-3">
            {capsLockOn && (
              <div
                role="status"
                aria-live="polite"
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-300"
              >
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                Caps Lock is on
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="reg-password"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200"
                >
                  Password <span className="text-rose-500">*</span>
                </label>
                <div className="relative mt-1.5">
                  <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400 dark:text-slate-500">
                    <Lock className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <input
                    ref={passwordRef}
                    id="reg-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    maxLength={100}
                    autoComplete="new-password"
                    placeholder="Create a strong password"
                    value={password}
                    onChange={(e) => handlePasswordChange(e.target.value)}
                    onBlur={handlePasswordBlur}
                    onKeyDown={handlePasswordKeyEvent}
                    onKeyUp={handlePasswordKeyEvent}
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby={
                      fieldErrors.password
                        ? "reg-password-error reg-password-requirements"
                        : "reg-password-requirements"
                    }
                    className={`block w-full rounded-xl border bg-white/95 py-2.5 pl-10 pr-11 text-sm text-slate-900 placeholder:text-slate-400 shadow-sm transition-colors focus:bg-white focus:outline-none focus:ring-2 dark:bg-slate-900/85 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-900 ${
                      fieldErrors.password
                        ? "border-rose-400 focus:border-rose-500 focus:ring-rose-200 dark:border-rose-500/70 dark:focus:border-rose-400 dark:focus:ring-rose-500/25"
                        : passwordStrength.score === 4 && hasSubmitted
                          ? "border-emerald-400/90 focus:border-emerald-500 focus:ring-emerald-100 dark:border-emerald-500/50 dark:focus:border-emerald-400 dark:focus:ring-emerald-500/20"
                          : "border-slate-300/90 focus:border-indigo-500 focus:ring-indigo-100 dark:border-slate-700/80 dark:focus:border-indigo-400 dark:focus:ring-indigo-500/25"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    aria-pressed={showPassword}
                    className="absolute inset-y-0 right-0 flex items-center rounded-r-xl px-3.5 text-slate-500 transition-colors hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p
                    id="reg-password-error"
                    role="alert"
                    className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
                  >
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{fieldErrors.password}</span>
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="reg-confirm"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200"
                >
                  Confirm Password <span className="text-rose-500">*</span>
                </label>
                <div className="relative mt-1.5">
                  <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400 dark:text-slate-500">
                    <Lock className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <input
                    ref={confirmPasswordRef}
                    id="reg-confirm"
                    name="confirmPassword"
                    type={showConfirm ? "text" : "password"}
                    maxLength={100}
                    autoComplete="new-password"
                    placeholder="Re-enter password"
                    value={confirmPassword}
                    onChange={(e) =>
                      handleConfirmPasswordChange(e.target.value)
                    }
                    onBlur={handlePasswordBlur}
                    onKeyDown={handlePasswordKeyEvent}
                    onKeyUp={handlePasswordKeyEvent}
                    aria-invalid={Boolean(fieldErrors.confirmPassword)}
                    aria-describedby={
                      fieldErrors.confirmPassword
                        ? "reg-confirm-error"
                        : undefined
                    }
                    className={`block w-full rounded-xl border bg-white/95 py-2.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 shadow-sm transition-colors focus:bg-white focus:outline-none focus:ring-2 dark:bg-slate-900/85 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-900 ${
                      isConfirmValid ? "pr-16" : "pr-11"
                    } ${
                      fieldErrors.confirmPassword
                        ? "border-rose-400 focus:border-rose-500 focus:ring-rose-200 dark:border-rose-500/70 dark:focus:border-rose-400 dark:focus:ring-rose-500/25"
                        : isConfirmValid
                          ? "border-emerald-400/90 focus:border-emerald-500 focus:ring-emerald-100 dark:border-emerald-500/50 dark:focus:border-emerald-400 dark:focus:ring-emerald-500/20"
                          : "border-slate-300/90 focus:border-indigo-500 focus:ring-indigo-100 dark:border-slate-700/80 dark:focus:border-indigo-400 dark:focus:ring-indigo-500/25"
                    }`}
                  />
                  {isConfirmValid && (
                    <span
                      className="pointer-events-none absolute inset-y-0 right-10 flex items-center text-emerald-600 dark:text-emerald-400"
                      aria-hidden="true"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowConfirm((prev) => !prev)}
                    aria-label={
                      showConfirm
                        ? "Hide confirm password"
                        : "Show confirm password"
                    }
                    aria-pressed={showConfirm}
                    className="absolute inset-y-0 right-0 flex items-center rounded-r-xl px-3.5 text-slate-500 transition-colors hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100"
                  >
                    {showConfirm ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {fieldErrors.confirmPassword && (
                  <p
                    id="reg-confirm-error"
                    role="alert"
                    className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
                  >
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>{fieldErrors.confirmPassword}</span>
                  </p>
                )}
              </div>
            </div>

            {/* Live 4-Segment Password Strength Meter & 5-Item Checklist */}
            <div
              id="reg-password-requirements"
              className="rounded-2xl border border-slate-200/90 bg-slate-50/85 p-3.5 dark:border-slate-700/70 dark:bg-slate-900/65"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Password Strength
                </span>
                <span
                  aria-live="polite"
                  className={`text-xs font-semibold ${
                    password.length === 0
                      ? "text-slate-500 dark:text-slate-400"
                      : STRENGTH_LABEL_COLORS[passwordStrength.score]
                  }`}
                >
                  {password.length === 0
                    ? "Enter a password"
                    : passwordStrength.label}
                </span>
              </div>

              <div
                className="mt-2 grid grid-cols-4 gap-1.5"
                role="meter"
                aria-label="Password strength"
                aria-valuemin={0}
                aria-valuemax={4}
                aria-valuenow={passwordStrength.score}
                aria-valuetext={
                  password.length === 0 ? "Empty" : passwordStrength.label
                }
              >
                {[1, 2, 3, 4].map((segment) => {
                  const filled =
                    password.length > 0 && passwordStrength.score >= segment;
                  return (
                    <span
                      key={segment}
                      className={`h-1.5 rounded-full transition-colors duration-200 ${
                        filled
                          ? activeSegmentColor
                          : "bg-slate-200/95 dark:bg-slate-700/80"
                      }`}
                    />
                  );
                })}
              </div>

              <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 sm:grid-cols-3">
                {passwordChecklist.map((item) => (
                  <li
                    key={item.key}
                    className={`flex items-center gap-1.5 text-xs transition-colors ${
                      item.met
                        ? "font-medium text-emerald-700 dark:text-emerald-300"
                        : "text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors ${
                        item.met
                          ? "border-emerald-500 bg-emerald-500 text-white dark:border-emerald-400 dark:bg-emerald-500"
                          : "border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-800/80"
                      }`}
                    >
                      {item.met && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                    </span>
                    <span>{item.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Interactive 3-Card Campus Role Selector */}
          <div>
            <span
              id="reg-role-label"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200"
            >
              Campus Portal Role
            </span>
            <div
              role="radiogroup"
              aria-labelledby="reg-role-label"
              className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3"
            >
              {CAMPUS_ROLE_OPTIONS.map((option) => {
                const Icon = option.icon;
                const selected = role === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setRole(option.value)}
                    className={`btn-modern relative flex flex-col items-start overflow-hidden rounded-2xl border p-3.5 text-left transition-colors ${
                      selected
                        ? "border-transparent text-slate-900 dark:text-white"
                        : "border-slate-200/90 bg-white/80 text-slate-700 hover:border-slate-300 hover:bg-white dark:border-slate-700/80 dark:bg-slate-900/60 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-slate-900/85"
                    }`}
                  >
                    {selected && (
                      <m.span
                        layoutId="regRoleIndicator"
                        transition={{
                          type: "spring",
                          stiffness: 420,
                          damping: 32,
                        }}
                        aria-hidden="true"
                        className={`pointer-events-none absolute inset-0 rounded-2xl border-2 shadow-sm ${option.activeBorderClass}`}
                      />
                    )}
                    <div className="relative z-10 flex w-full items-center justify-between gap-2">
                      <span
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-xl ${option.iconClass}`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span
                        aria-hidden="true"
                        className={`inline-flex h-4 w-4 items-center justify-center rounded-full border transition-colors ${
                          selected
                            ? "border-indigo-600 bg-indigo-600 text-white dark:border-indigo-400 dark:bg-indigo-500"
                            : "border-slate-300 bg-white/90 dark:border-slate-600 dark:bg-slate-800"
                        }`}
                      >
                        {selected && (
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        )}
                      </span>
                    </div>
                    <span className="relative z-10 mt-2.5 text-xs font-bold leading-snug text-slate-900 dark:text-white">
                      {option.title}
                    </span>
                    <span className="relative z-10 mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                      {option.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {hasSubmitted && validationErrorCount > 0 && (
            <div
              role="alert"
              aria-live="polite"
              className="flex items-center gap-2 rounded-xl border border-rose-300/90 bg-rose-50/90 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-200"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
              <span>
                Please fix the {validationErrorCount} highlighted{" "}
                {validationErrorCount === 1 ? "field" : "fields"} above before
                creating your account.
              </span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="btn-modern glass-sweep mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-600 to-sky-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60 dark:from-indigo-500 dark:via-indigo-500 dark:to-sky-500 dark:shadow-indigo-950/50"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating campus account…
              </>
            ) : (
              <>
                Create Campus Account
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        <p className="text-center text-sm text-slate-600 dark:text-slate-300">
          Already have a campus account?{" "}
          <Link
            href="/login"
            className="font-semibold text-indigo-600 transition-colors hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
          >
            Sign in
          </Link>
        </p>
      </div>
    </AuthStageLayout>
  );
}
