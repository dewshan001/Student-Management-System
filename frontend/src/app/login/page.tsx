"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { AuthStageLayout } from "@/components/auth/AuthStageLayout";
import { extractApiError } from "@/lib/api";
import {
  validateEmailField,
  validateLoginPassword,
} from "@/lib/authValidation";

type LoginField = "email" | "password";

interface CampusAccountPreset {
  key: "admin" | "instructor" | "student";
  title: string;
  subtitle: string;
  email: string;
  password: string;
  icon: React.ComponentType<{ className?: string }>;
  cardClass: string;
  activeRing: string;
  iconClass: string;
}

const CAMPUS_ACCOUNTS: CampusAccountPreset[] = [
  {
    key: "admin",
    title: "Registrar & Admin",
    subtitle: "Catalog & Bursar",
    email: "admin@sms.edu",
    password: "Admin@123",
    icon: ShieldCheck,
    cardClass:
      "border-indigo-200/90 bg-indigo-50/70 text-indigo-950 hover:border-indigo-300 hover:bg-indigo-100/80 dark:border-indigo-400/25 dark:bg-indigo-500/10 dark:text-indigo-100 dark:hover:border-indigo-400/45 dark:hover:bg-indigo-500/20",
    activeRing:
      "ring-2 ring-indigo-500/60 border-indigo-400 dark:ring-indigo-400/60 dark:border-indigo-400/70",
    iconClass:
      "bg-indigo-600/10 text-indigo-700 dark:bg-indigo-400/20 dark:text-indigo-300",
  },
  {
    key: "instructor",
    title: "Faculty",
    subtitle: "Rosters & Grades",
    email: "instructor@sms.edu",
    password: "Instructor@123",
    icon: BookOpen,
    cardClass:
      "border-amber-200/90 bg-amber-50/70 text-amber-950 hover:border-amber-300 hover:bg-amber-100/80 dark:border-amber-400/25 dark:bg-amber-500/10 dark:text-amber-100 dark:hover:border-amber-400/45 dark:hover:bg-amber-500/20",
    activeRing:
      "ring-2 ring-amber-500/60 border-amber-400 dark:ring-amber-400/60 dark:border-amber-400/70",
    iconClass:
      "bg-amber-600/10 text-amber-700 dark:bg-amber-400/20 dark:text-amber-300",
  },
  {
    key: "student",
    title: "Student",
    subtitle: "Tuition & Courses",
    email: "student@sms.edu",
    password: "Student@123",
    icon: GraduationCap,
    cardClass:
      "border-emerald-200/90 bg-emerald-50/70 text-emerald-950 hover:border-emerald-300 hover:bg-emerald-100/80 dark:border-emerald-400/25 dark:bg-emerald-500/10 dark:text-emerald-100 dark:hover:border-emerald-400/45 dark:hover:bg-emerald-500/20",
    activeRing:
      "ring-2 ring-emerald-500/60 border-emerald-400 dark:ring-emerald-400/60 dark:border-emerald-400/70",
    iconClass:
      "bg-emerald-600/10 text-emerald-700 dark:bg-emerald-400/20 dark:text-emerald-300",
  },
];

export default function LoginPage() {
  const router = useRouter();
  const { user, loading: authLoading, login } = useAuth();
  const toast = useToast();

  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState<
    CampusAccountPreset["key"] | null
  >(null);

  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<LoginField, string>>
  >({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Preserve ?demo=admin|instructor|student auto-prefill from landing page CTAs
  useEffect(() => {
    if (typeof window === "undefined") return;
    const presetParam = new URLSearchParams(window.location.search)
      .get("demo")
      ?.trim()
      .toLowerCase();
    if (!presetParam) return;

    const matched = CAMPUS_ACCOUNTS.find((acct) => acct.key === presetParam);
    if (matched) {
      setEmail(matched.email);
      setPassword(matched.password);
      setSelectedPreset(matched.key);
      setHasSubmitted(false);
      setFieldErrors({});
      setFormError(null);
    }
  }, []);

  // Auto-redirect authenticated users to their portal dashboard
  useEffect(() => {
    if (!authLoading && user) {
      router.replace("/dashboard");
    }
  }, [authLoading, user, router]);

  const validateSingleField = (
    field: LoginField,
    value: string
  ): string | null => {
    if (field === "email") return validateEmailField(value);
    return validateLoginPassword(value);
  };

  const setSingleFieldError = (field: LoginField, error: string | null) => {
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

  const handleEmailChange = (value: string) => {
    setEmail(value);
    setSelectedPreset(null);
    setFormError(null);
    if (hasSubmitted) {
      setSingleFieldError("email", validateSingleField("email", value));
    }
  };

  const handlePasswordChange = (value: string) => {
    setPassword(value);
    setSelectedPreset(null);
    setFormError(null);
    if (hasSubmitted) {
      setSingleFieldError("password", validateSingleField("password", value));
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

  const applyCampusAccount = (preset: CampusAccountPreset) => {
    setEmail(preset.email);
    setPassword(preset.password);
    setSelectedPreset(preset.key);
    setHasSubmitted(false);
    setFieldErrors({});
    setFormError(null);
    setCapsLockOn(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setHasSubmitted(true);

    const emailErr = validateEmailField(email);
    const passwordErr = validateLoginPassword(password);

    const nextErrors: Partial<Record<LoginField, string>> = {};
    if (emailErr) nextErrors.email = emailErr;
    if (passwordErr) nextErrors.password = passwordErr;

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      if (nextErrors.email) {
        emailRef.current?.focus();
      } else if (nextErrors.password) {
        passwordRef.current?.focus();
      }
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const res = await login({ email: email.trim(), password });
      toast.success("Welcome back", `Signed in as ${res.user.fullName}.`);
      router.replace("/dashboard");
    } catch (err) {
      const extracted = extractApiError(err);
      setFormError(extracted.message);
      if (Object.keys(extracted.fieldErrors).length > 0) {
        const mapped: Partial<Record<LoginField, string>> = {};
        if (extracted.fieldErrors.email) {
          mapped.email = extracted.fieldErrors.email;
        }
        if (extracted.fieldErrors.password) {
          mapped.password = extracted.fieldErrors.password;
        }
        setFieldErrors(mapped);
        if (mapped.email) {
          emailRef.current?.focus();
        } else if (mapped.password) {
          passwordRef.current?.focus();
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const isEmailValid =
    hasSubmitted &&
    !fieldErrors.email &&
    email.trim().length > 0 &&
    validateEmailField(email) === null;

  return (
    <AuthStageLayout
      mode="login"
      eyebrow="Fall 2026 Campus Portal"
      title="Sign in to"
      accentTitle="ScholarOS"
      subtitle="Access your student schedule, faculty rosters, or registrar command center."
      maxWidthClass="max-w-lg"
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

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {/* Email Address */}
          <div>
            <label
              htmlFor="login-email"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200"
            >
              University Email
            </label>
            <div className="relative mt-1.5">
              <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400 dark:text-slate-500">
                <Mail className="h-4 w-4" aria-hidden="true" />
              </span>
              <input
                ref={emailRef}
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                maxLength={160}
                placeholder="you@sms.edu"
                value={email}
                onChange={(e) => handleEmailChange(e.target.value)}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={
                  fieldErrors.email ? "login-email-error" : undefined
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
                id="login-email-error"
                role="alert"
                className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{fieldErrors.email}</span>
              </p>
            )}
          </div>

          {/* Password */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200"
              >
                Password
              </label>
              {capsLockOn && (
                <span
                  role="status"
                  aria-live="polite"
                  className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-300"
                >
                  <AlertTriangle className="h-3 w-3 shrink-0" />
                  Caps Lock is on
                </span>
              )}
            </div>
            <div className="relative mt-1.5">
              <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400 dark:text-slate-500">
                <Lock className="h-4 w-4" aria-hidden="true" />
              </span>
              <input
                ref={passwordRef}
                id="login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                maxLength={100}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => handlePasswordChange(e.target.value)}
                onBlur={handlePasswordBlur}
                onKeyDown={handlePasswordKeyEvent}
                onKeyUp={handlePasswordKeyEvent}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={
                  fieldErrors.password ? "login-password-error" : undefined
                }
                className={`block w-full rounded-xl border bg-white/95 py-2.5 pl-10 pr-11 text-sm text-slate-900 placeholder:text-slate-400 shadow-sm transition-colors focus:bg-white focus:outline-none focus:ring-2 dark:bg-slate-900/85 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-900 ${
                  fieldErrors.password
                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-200 dark:border-rose-500/70 dark:focus:border-rose-400 dark:focus:ring-rose-500/25"
                    : "border-slate-300/90 focus:border-indigo-500 focus:ring-indigo-100 dark:border-slate-700/80 dark:focus:border-indigo-400 dark:focus:ring-indigo-500/25"
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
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
                id="login-password-error"
                role="alert"
                className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{fieldErrors.password}</span>
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-modern glass-sweep mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-600 to-sky-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60 dark:from-indigo-500 dark:via-indigo-500 dark:to-sky-500 dark:shadow-indigo-950/50"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Signing in…
              </>
            ) : (
              <>
                Sign In to Portal
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        {/* Quick Campus Portal Autofill */}
        <div className="border-t border-slate-200/80 pt-5 dark:border-slate-700/70">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Sample Campus Accounts
            </p>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Select to autofill
            </span>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {CAMPUS_ACCOUNTS.map((account) => {
              const Icon = account.icon;
              const isSelected = selectedPreset === account.key;
              return (
                <button
                  key={account.key}
                  type="button"
                  onClick={() => applyCampusAccount(account)}
                  aria-pressed={isSelected}
                  className={`btn-modern group flex flex-col items-start rounded-2xl border p-3 text-left transition-colors ${account.cardClass} ${
                    isSelected ? account.activeRing : ""
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-lg ${account.iconClass}`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    {isSelected && (
                      <CheckCircle2
                        className="h-3.5 w-3.5 shrink-0 opacity-90"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <span className="mt-2.5 text-xs font-bold leading-tight">
                    {account.title}
                  </span>
                  <span className="mt-0.5 text-[11px] leading-tight opacity-80">
                    {account.subtitle}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <p className="text-center text-sm text-slate-600 dark:text-slate-300">
          New to ScholarOS?{" "}
          <Link
            href="/register"
            className="font-semibold text-indigo-600 transition-colors hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
          >
            Create a campus account
          </Link>
        </p>
      </div>
    </AuthStageLayout>
  );
}
