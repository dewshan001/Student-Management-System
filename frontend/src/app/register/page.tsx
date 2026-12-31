"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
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

interface AccountRoleOption {
  value: UserRole;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ACCOUNT_ROLE_OPTIONS: AccountRoleOption[] = [
  {
    value: "STUDENT",
    title: "Student",
    description: "Enroll in courses and track your credits, grades, and GPA.",
    icon: GraduationCap,
  },
  {
    value: "INSTRUCTOR",
    title: "Instructor",
    description: "View students in your assigned courses and manage grades.",
    icon: BookOpen,
  },
  {
    value: "ADMIN",
    title: "Administrator",
    description: "Manage students, courses, enrollments, and user roles.",
    icon: ShieldCheck,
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
  const roleButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);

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

  const handleRoleKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    if (e.key === "ArrowDown" || e.key === "ArrowRight") {
      e.preventDefault();
      const nextIndex = (index + 1) % ACCOUNT_ROLE_OPTIONS.length;
      setRole(ACCOUNT_ROLE_OPTIONS[nextIndex].value);
      roleButtonRefs.current[nextIndex]?.focus();
    } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
      e.preventDefault();
      const prevIndex =
        (index - 1 + ACCOUNT_ROLE_OPTIONS.length) % ACCOUNT_ROLE_OPTIONS.length;
      setRole(ACCOUNT_ROLE_OPTIONS[prevIndex].value);
      roleButtonRefs.current[prevIndex]?.focus();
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
      target.focus();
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
      toast.success("Account created", `Welcome, ${res.user.fullName}!`);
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

  const passwordRules = [
    {
      key: "minLength",
      label: "8+ chars",
      met: passwordStrength.checks.minLength,
    },
    {
      key: "hasUpper",
      label: "Uppercase",
      met: passwordStrength.checks.hasUpper,
    },
    {
      key: "hasLower",
      label: "Lowercase",
      met: passwordStrength.checks.hasLower,
    },
    {
      key: "hasNumber",
      label: "Number",
      met: passwordStrength.checks.hasNumber,
    },
    {
      key: "hasSpecial",
      label: "Symbol",
      met: passwordStrength.checks.hasSpecial,
    },
  ];

  const activeSegmentColor =
    passwordStrength.score > 0
      ? STRENGTH_SEGMENT_COLORS[passwordStrength.score as 1 | 2 | 3 | 4]
      : "bg-slate-200 dark:bg-slate-700";

  const selectedRoleOption =
    ACCOUNT_ROLE_OPTIONS.find((opt) => opt.value === role) ??
    ACCOUNT_ROLE_OPTIONS[0];

  const showcase = (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
        New Account Registration
      </p>

      <h1 className="mt-2.5 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
        Create your campus account
      </h1>

      <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
        Choose your account role to set up the appropriate portal access.
      </p>

      {/* Account Role Selector */}
      <div className="mt-7">
        <span
          id="reg-role-label"
          className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
        >
          Account Role
        </span>

        <div
          role="radiogroup"
          aria-labelledby="reg-role-label"
          className="mt-2.5 space-y-2.5"
        >
          {ACCOUNT_ROLE_OPTIONS.map((option, index) => {
            const Icon = option.icon;
            const selected = role === option.value;

            return (
              <button
                key={option.value}
                ref={(el) => {
                  roleButtonRefs.current[index] = el;
                }}
                type="button"
                role="radio"
                aria-checked={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => setRole(option.value)}
                onKeyDown={(e) => handleRoleKeyDown(e, index)}
                className={`flex w-full items-start gap-3 rounded-lg border px-3.5 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  selected
                    ? "border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600/20 dark:border-indigo-400 dark:bg-indigo-500/10"
                    : "border-slate-200 bg-white hover:border-indigo-300 hover:bg-indigo-50/30 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500/40"
                }`}
              >
                <span
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${
                    selected
                      ? "bg-indigo-600 text-white dark:bg-indigo-500"
                      : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>

                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">
                    {option.title}
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {option.description}
                  </p>
                </div>

                <span
                  aria-hidden="true"
                  className={`mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors ${
                    selected
                      ? "border-indigo-600 bg-indigo-600 text-white dark:border-indigo-400 dark:bg-indigo-500"
                      : "border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-800"
                  }`}
                >
                  {selected && (
                    <span className="h-1.5 w-1.5 rounded-full bg-white" />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <AuthStageLayout mode="register" showcase={showcase}>
      <div className="mx-auto w-full max-w-[540px]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Account details
          </h2>
          <span className="inline-flex items-center rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300">
            Selected role: {selectedRoleOption.title}
          </span>
        </div>

        {formError && (
          <div
            role="alert"
            aria-live="assertive"
            className="mt-5 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400"
              aria-hidden="true"
            />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          {/* Row 1: Full Name & Email Address */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="reg-fullName"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Full Name <span className="text-rose-500">*</span>
              </label>
              <div className="relative mt-1.5">
                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400 dark:text-slate-500">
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
                  className={`block w-full rounded-lg border bg-white py-2.5 pl-9 pr-9 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 ${
                    fieldErrors.fullName
                      ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20 dark:border-rose-500/70 dark:focus:border-rose-400"
                      : isFullNameValid
                        ? "border-emerald-500/80 focus:border-emerald-500 focus:ring-emerald-500/20 dark:border-emerald-500/60"
                        : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20 dark:border-slate-700 dark:focus:border-indigo-400"
                  }`}
                />
                {isFullNameValid && (
                  <span
                    className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-emerald-600 dark:text-emerald-400"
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
                  className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
                >
                  <AlertCircle
                    className="mt-0.5 h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{fieldErrors.fullName}</span>
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="reg-email"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Email Address <span className="text-rose-500">*</span>
              </label>
              <div className="relative mt-1.5">
                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400 dark:text-slate-500">
                  <Mail className="h-4 w-4" aria-hidden="true" />
                </span>
                <input
                  ref={emailRef}
                  id="reg-email"
                  name="email"
                  type="email"
                  maxLength={160}
                  autoComplete="email"
                  placeholder="amal@sms.edu"
                  value={email}
                  onChange={(e) => handleEmailChange(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={
                    fieldErrors.email ? "reg-email-error" : undefined
                  }
                  className={`block w-full rounded-lg border bg-white py-2.5 pl-9 pr-9 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 ${
                    fieldErrors.email
                      ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20 dark:border-rose-500/70 dark:focus:border-rose-400"
                      : isEmailValid
                        ? "border-emerald-500/80 focus:border-emerald-500 focus:ring-emerald-500/20 dark:border-emerald-500/60"
                        : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20 dark:border-slate-700 dark:focus:border-indigo-400"
                  }`}
                />
                {isEmailValid && (
                  <span
                    className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-emerald-600 dark:text-emerald-400"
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
                  className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
                >
                  <AlertCircle
                    className="mt-0.5 h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{fieldErrors.email}</span>
                </p>
              )}
            </div>
          </div>

          {/* Row 2: Password & Confirm Password */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="reg-password"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Password <span className="text-rose-500">*</span>
                </label>
                {capsLockOn && (
                  <span
                    role="status"
                    aria-live="polite"
                    className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300"
                  >
                    <AlertTriangle
                      className="h-2.5 w-2.5 shrink-0"
                      aria-hidden="true"
                    />
                    Caps Lock
                  </span>
                )}
              </div>
              <div className="relative mt-1.5">
                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400 dark:text-slate-500">
                  <Lock className="h-4 w-4" aria-hidden="true" />
                </span>
                <input
                  ref={passwordRef}
                  id="reg-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  maxLength={100}
                  autoComplete="new-password"
                  placeholder="Create a password"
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
                  className={`block w-full rounded-lg border bg-white py-2.5 pl-9 pr-10 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 ${
                    fieldErrors.password
                      ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20 dark:border-rose-500/70 dark:focus:border-rose-400"
                      : passwordStrength.score === 4 && hasSubmitted
                        ? "border-emerald-500/80 focus:border-emerald-500 focus:ring-emerald-500/20 dark:border-emerald-500/60"
                        : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20 dark:border-slate-700 dark:focus:border-indigo-400"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  className="absolute inset-y-0 right-0 flex items-center rounded-r-lg px-3 text-slate-400 transition-colors hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {fieldErrors.password && (
                <p
                  id="reg-password-error"
                  role="alert"
                  className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
                >
                  <AlertCircle
                    className="mt-0.5 h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{fieldErrors.password}</span>
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="reg-confirm"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Confirm Password <span className="text-rose-500">*</span>
              </label>
              <div className="relative mt-1.5">
                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400 dark:text-slate-500">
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
                  onChange={(e) => handleConfirmPasswordChange(e.target.value)}
                  onBlur={handlePasswordBlur}
                  onKeyDown={handlePasswordKeyEvent}
                  onKeyUp={handlePasswordKeyEvent}
                  aria-invalid={Boolean(fieldErrors.confirmPassword)}
                  aria-describedby={
                    fieldErrors.confirmPassword
                      ? "reg-confirm-error"
                      : undefined
                  }
                  className={`block w-full rounded-lg border bg-white py-2.5 pl-9 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 ${
                    isConfirmValid ? "pr-14" : "pr-10"
                  } ${
                    fieldErrors.confirmPassword
                      ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20 dark:border-rose-500/70 dark:focus:border-rose-400"
                      : isConfirmValid
                        ? "border-emerald-500/80 focus:border-emerald-500 focus:ring-emerald-500/20 dark:border-emerald-500/60"
                        : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20 dark:border-slate-700 dark:focus:border-indigo-400"
                  }`}
                />
                {isConfirmValid && (
                  <span
                    className="pointer-events-none absolute inset-y-0 right-9 flex items-center text-emerald-600 dark:text-emerald-400"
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
                  className="absolute inset-y-0 right-0 flex items-center rounded-r-lg px-3 text-slate-400 transition-colors hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200"
                >
                  {showConfirm ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {fieldErrors.confirmPassword && (
                <p
                  id="reg-confirm-error"
                  role="alert"
                  className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
                >
                  <AlertCircle
                    className="mt-0.5 h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{fieldErrors.confirmPassword}</span>
                </p>
              )}
            </div>
          </div>

          {/* Understated Password Requirements Box */}
          <div
            id="reg-password-requirements"
            className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/60"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Password strength
              </span>

              <div className="flex items-center gap-2.5">
                <div
                  className="grid w-24 grid-cols-4 gap-1"
                  role="meter"
                  aria-label="Password strength"
                  aria-valuemin={0}
                  aria-valuemax={4}
                  aria-valuenow={passwordStrength.score}
                  aria-valuetext={
                    password.length === 0
                      ? "Must meet all 5 rules"
                      : passwordStrength.label
                  }
                >
                  {[1, 2, 3, 4].map((segment) => {
                    const filled =
                      password.length > 0 && passwordStrength.score >= segment;
                    return (
                      <span
                        key={segment}
                        className={`h-1.5 rounded-full transition-colors ${
                          filled
                            ? activeSegmentColor
                            : "bg-slate-200 dark:bg-slate-700"
                        }`}
                      />
                    );
                  })}
                </div>

                <span
                  aria-live="polite"
                  className={`text-xs font-medium ${
                    password.length === 0
                      ? "text-slate-500 dark:text-slate-400"
                      : STRENGTH_LABEL_COLORS[passwordStrength.score]
                  }`}
                >
                  {password.length === 0
                    ? "Must meet all 5 rules"
                    : passwordStrength.label}
                </span>
              </div>
            </div>

            <ul className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5">
              {passwordRules.map((item) => (
                <li
                  key={item.key}
                  className={`inline-flex items-center gap-1.5 text-xs transition-colors ${
                    item.met
                      ? "font-medium text-emerald-700 dark:text-emerald-400"
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`inline-flex h-3.5 w-3.5 items-center justify-center rounded-full transition-colors ${
                      item.met
                        ? "bg-emerald-600 text-white dark:bg-emerald-500"
                        : "bg-slate-200 text-slate-400 dark:bg-slate-700 dark:text-slate-500"
                    }`}
                  >
                    <Check className="h-2.5 w-2.5 stroke-[3]" />
                  </span>
                  <span>{item.label}</span>
                </li>
              ))}
            </ul>
          </div>

          {hasSubmitted && validationErrorCount > 0 && (
            <div
              role="alert"
              aria-live="polite"
              className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200"
            >
              <AlertCircle
                className="h-3.5 w-3.5 shrink-0 text-rose-600 dark:text-rose-400"
                aria-hidden="true"
              />
              <span>
                Please fix the {validationErrorCount} highlighted{" "}
                {validationErrorCount === 1 ? "field" : "fields"} above.
              </span>
            </div>
          )}

          {/* Bottom Action Row */}
          <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
            <p className="order-2 text-center text-sm text-slate-600 dark:text-slate-400 sm:order-1 sm:text-left">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-semibold text-indigo-600 transition-colors hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
              >
                Sign in
              </Link>
            </p>

            <button
              type="submit"
              disabled={submitting}
              className="order-1 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-indigo-500 dark:hover:bg-indigo-400 dark:focus-visible:ring-offset-slate-950 sm:order-2 sm:w-auto"
            >
              {submitting ? (
                <>
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                  Creating account…
                </>
              ) : (
                "Create Account"
              )}
            </button>
          </div>
        </form>
      </div>
    </AuthStageLayout>
  );
}
