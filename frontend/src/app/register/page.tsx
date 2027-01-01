"use client";

import React, { useEffect, useRef, useState } from "react";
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
  User,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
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
  icon: LucideIcon;
}

const ACCOUNT_ROLE_OPTIONS: AccountRoleOption[] = [
  { value: "STUDENT", title: "Student", icon: GraduationCap },
  { value: "INSTRUCTOR", title: "Instructor", icon: BookOpen },
  { value: "ADMIN", title: "Administrator", icon: Users },
];

const STRENGTH_SEGMENT_COLORS: Record<1 | 2 | 3 | 4, string> = {
  1: "bg-rose-500 dark:bg-rose-400",
  2: "bg-amber-500 dark:bg-amber-400",
  3: "bg-blue-600 dark:bg-sky-400",
  4: "bg-emerald-600 dark:bg-emerald-400",
};

const STRENGTH_LABEL_COLORS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: "text-rose-600 dark:text-rose-400",
  1: "text-rose-600 dark:text-rose-400",
  2: "text-amber-700 dark:text-amber-300",
  3: "text-blue-700 dark:text-sky-300",
  4: "text-emerald-700 dark:text-emerald-300",
};

const inputBase =
  "block w-full rounded-md border bg-white py-2.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500";
const inputOk =
  "border-slate-300 focus:border-blue-600 focus:ring-blue-600/30 dark:border-slate-700 dark:focus:border-sky-400 dark:focus:ring-sky-400/30";
const inputBad =
  "border-rose-500 focus:border-rose-500 focus:ring-rose-500/30 dark:border-rose-400";
const labelCls =
  "mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200";
const errCls = "mt-1 text-xs font-medium text-rose-600 dark:text-rose-400";
const iconCls =
  "pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400";
const eyeCls =
  "absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded text-slate-500 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:text-slate-400 dark:hover:text-slate-100";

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
    const count = ACCOUNT_ROLE_OPTIONS.length;
    let nextIndex: number | null = null;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") {
      nextIndex = (index + 1) % count;
    } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
      nextIndex = (index - 1 + count) % count;
    }
    if (nextIndex === null) return;
    e.preventDefault();
    setRole(ACCOUNT_ROLE_OPTIONS[nextIndex].value);
    roleButtonRefs.current[nextIndex]?.focus();
  };

  const focusFirstInvalid = (errors: Partial<Record<RegisterField, string>>) => {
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
    { key: "minLength", label: "8+ chars", met: passwordStrength.checks.minLength },
    { key: "hasUpper", label: "Uppercase", met: passwordStrength.checks.hasUpper },
    { key: "hasLower", label: "Lowercase", met: passwordStrength.checks.hasLower },
    { key: "hasNumber", label: "Number", met: passwordStrength.checks.hasNumber },
    { key: "hasSpecial", label: "Symbol", met: passwordStrength.checks.hasSpecial },
  ];

  const activeSegmentColor =
    passwordStrength.score > 0
      ? STRENGTH_SEGMENT_COLORS[passwordStrength.score as 1 | 2 | 3 | 4]
      : "";

  return (
    <AuthStageLayout
      mode="register"
      title="Create your account"
      subtitle="Register to access the Academic Portal."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        <div>
          <span id="register-role-label" className={labelCls}>
            Account type
          </span>
          <div
            role="radiogroup"
            aria-labelledby="register-role-label"
            className="grid grid-cols-3 gap-2"
          >
            {ACCOUNT_ROLE_OPTIONS.map((option, index) => {
              const selected = role === option.value;
              const Icon = option.icon;
              return (
                <button
                  key={option.value}
                  ref={(node) => {
                    roleButtonRefs.current[index] = node;
                  }}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setRole(option.value)}
                  onKeyDown={(e) => handleRoleKeyDown(e, index)}
                  className={`flex flex-col items-center gap-1 rounded-md border px-2 py-2.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                    selected
                      ? "border-blue-700 bg-blue-50 text-blue-900 dark:border-sky-400 dark:bg-blue-500/15 dark:text-sky-200"
                      : "border-slate-300 bg-white text-slate-600 hover:border-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:border-slate-500"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {option.title}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="register-name" className={labelCls}>
              Full name
            </label>
            <div className="relative">
              <User className={iconCls} aria-hidden="true" />
              <input
                ref={fullNameRef}
                id="register-name"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(e) => handleFullNameChange(e.target.value)}
                placeholder="Jane Doe"
                aria-invalid={fieldErrors.fullName ? true : undefined}
                aria-describedby={fieldErrors.fullName ? "register-name-error" : undefined}
                className={`${inputBase} pr-9 ${fieldErrors.fullName ? inputBad : inputOk}`}
              />
              {isFullNameValid && (
                <CheckCircle2
                  className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
              )}
            </div>
            {fieldErrors.fullName && (
              <p id="register-name-error" className={errCls}>
                {fieldErrors.fullName}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="register-email" className={labelCls}>
              Email
            </label>
            <div className="relative">
              <Mail className={iconCls} aria-hidden="true" />
              <input
                ref={emailRef}
                id="register-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => handleEmailChange(e.target.value)}
                placeholder="you@sms.edu"
                aria-invalid={fieldErrors.email ? true : undefined}
                aria-describedby={fieldErrors.email ? "register-email-error" : undefined}
                className={`${inputBase} pr-9 ${fieldErrors.email ? inputBad : inputOk}`}
              />
              {isEmailValid && (
                <CheckCircle2
                  className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
              )}
            </div>
            {fieldErrors.email && (
              <p id="register-email-error" className={errCls}>
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="register-password"
                className="block text-sm font-medium text-slate-700 dark:text-slate-200"
              >
                Password
              </label>
              {capsLockOn && (
                <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                  <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                  Caps Lock
                </span>
              )}
            </div>
            <div className="relative">
              <Lock className={iconCls} aria-hidden="true" />
              <input
                ref={passwordRef}
                id="register-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={password}
                onChange={(e) => handlePasswordChange(e.target.value)}
                onKeyDown={handlePasswordKeyEvent}
                onKeyUp={handlePasswordKeyEvent}
                onBlur={handlePasswordBlur}
                placeholder="Create a password"
                aria-invalid={fieldErrors.password ? true : undefined}
                aria-describedby={fieldErrors.password ? "register-password-error" : undefined}
                className={`${inputBase} pr-11 ${fieldErrors.password ? inputBad : inputOk}`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className={eyeCls}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {fieldErrors.password && (
              <p id="register-password-error" className={errCls}>
                {fieldErrors.password}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="register-confirm" className={labelCls}>
              Confirm password
            </label>
            <div className="relative">
              <Lock className={iconCls} aria-hidden="true" />
              <input
                ref={confirmPasswordRef}
                id="register-confirm"
                type={showConfirm ? "text" : "password"}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => handleConfirmPasswordChange(e.target.value)}
                placeholder="Repeat password"
                aria-invalid={fieldErrors.confirmPassword ? true : undefined}
                aria-describedby={
                  fieldErrors.confirmPassword ? "register-confirm-error" : undefined
                }
                className={`${inputBase} pr-16 ${fieldErrors.confirmPassword ? inputBad : inputOk}`}
              />
              {isConfirmValid && (
                <CheckCircle2
                  className="pointer-events-none absolute right-10 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
              )}
              <button
                type="button"
                onClick={() => setShowConfirm((v) => !v)}
                aria-label={showConfirm ? "Hide confirmation" : "Show confirmation"}
                aria-pressed={showConfirm}
                className={eyeCls}
              >
                {showConfirm ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {fieldErrors.confirmPassword && (
              <p id="register-confirm-error" className={errCls}>
                {fieldErrors.confirmPassword}
              </p>
            )}
          </div>
        </div>

        {/* Strength meter */}
        <div className="rounded-md border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/50">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-600 dark:text-slate-300">
              Password strength
            </span>
            <span
              className={`font-semibold ${STRENGTH_LABEL_COLORS[passwordStrength.score]}`}
            >
              {password.length > 0 ? passwordStrength.label : "—"}
            </span>
          </div>
          <div className="mt-2 grid grid-cols-4 gap-1" aria-hidden="true">
            {[1, 2, 3, 4].map((segment) => (
              <span
                key={segment}
                className={`h-1.5 rounded-full transition-colors ${
                  passwordStrength.score >= segment
                    ? activeSegmentColor
                    : "bg-slate-200 dark:bg-slate-700"
                }`}
              />
            ))}
          </div>
          <ul className="mt-2.5 flex flex-wrap gap-1.5" aria-label="Password requirements">
            {passwordRules.map((item) => (
              <li
                key={item.key}
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                  item.met
                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300"
                    : "bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                }`}
              >
                <Check
                  className={`h-3 w-3 stroke-[3] ${item.met ? "" : "opacity-40"}`}
                  aria-hidden="true"
                />
                {item.label}
              </li>
            ))}
          </ul>
        </div>

        {hasSubmitted && validationErrorCount > 0 && (
          <div
            role="alert"
            aria-live="polite"
            className="flex items-center gap-2 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              Please fix the {validationErrorCount} highlighted{" "}
              {validationErrorCount === 1 ? "field" : "fields"} above.
            </span>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-blue-800 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500 dark:focus-visible:ring-offset-slate-900"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Creating account…
            </>
          ) : (
            "Create Account"
          )}
        </button>
      </form>
    </AuthStageLayout>
  );
}
