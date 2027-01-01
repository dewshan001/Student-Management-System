"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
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
type SampleRoleKey = "student" | "instructor" | "admin";

interface SampleAccountPreset {
  key: SampleRoleKey;
  title: string;
  email: string;
  password: string;
}

const SAMPLE_ACCOUNTS: SampleAccountPreset[] = [
  {
    key: "student",
    title: "Student",
    email: "student@sms.edu",
    password: "Student@123",
  },
  {
    key: "instructor",
    title: "Instructor",
    email: "instructor@sms.edu",
    password: "Instructor@123",
  },
  {
    key: "admin",
    title: "Administrator",
    email: "admin@sms.edu",
    password: "Admin@123",
  },
];

const inputBase =
  "block w-full rounded-md border bg-white py-2.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500";
const inputOk =
  "border-slate-300 focus:border-blue-600 focus:ring-blue-600/30 dark:border-slate-700 dark:focus:border-sky-400 dark:focus:ring-sky-400/30";
const inputBad =
  "border-rose-500 focus:border-rose-500 focus:ring-rose-500/30 dark:border-rose-400";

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
  const [rememberMe, setRememberMe] = useState(false);
  const [showResetHelp, setShowResetHelp] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState<SampleRoleKey | null>(
    null
  );

  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<LoginField, string>>
  >({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Preserve ?demo=admin|instructor|student query param autofill
  useEffect(() => {
    if (typeof window === "undefined") return;
    const presetParam = new URLSearchParams(window.location.search)
      .get("demo")
      ?.trim()
      .toLowerCase();
    if (!presetParam) return;

    const matched = SAMPLE_ACCOUNTS.find((acct) => acct.key === presetParam);
    if (matched) {
      setEmail(matched.email);
      setPassword(matched.password);
      setSelectedPreset(matched.key);
      setHasSubmitted(false);
      setFieldErrors({});
      setFormError(null);
    }
  }, []);

  // Redirect already authenticated users to /dashboard
  useEffect(() => {
    if (!authLoading && user) {
      router.replace("/dashboard");
    }
  }, [authLoading, user, router]);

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
      setSingleFieldError("email", validateEmailField(value));
    }
  };

  const handlePasswordChange = (value: string) => {
    setPassword(value);
    setSelectedPreset(null);
    setFormError(null);
    if (hasSubmitted) {
      setSingleFieldError("password", validateLoginPassword(value));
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

  const applySampleAccount = (preset: SampleAccountPreset) => {
    setSelectedPreset(preset.key);
    setEmail(preset.email);
    setPassword(preset.password);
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

  const activePreset = selectedPreset
    ? SAMPLE_ACCOUNTS.find((acct) => acct.key === selectedPreset) ?? null
    : null;
  const hintPreset = activePreset ?? SAMPLE_ACCOUNTS[0];

  return (
    <AuthStageLayout
      mode="login"
      title="Sign in to your account"
      subtitle="Use your institutional email and password."
    >
      <div
        role="group"
        aria-label="Sample account role"
        className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800"
      >
        {SAMPLE_ACCOUNTS.map((account) => {
          const isSelected = selectedPreset === account.key;
          return (
            <button
              key={account.key}
              type="button"
              aria-pressed={isSelected}
              onClick={() => applySampleAccount(account)}
              className={`rounded-md px-2 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                isSelected
                  ? "bg-white text-blue-900 shadow-sm dark:bg-slate-950 dark:text-sky-300"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
              }`}
            >
              {account.title}
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
        Sample account: {hintPreset.email}
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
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
          <label
            htmlFor="login-email"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
          >
            Email
          </label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              ref={emailRef}
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => handleEmailChange(e.target.value)}
              placeholder="you@sms.edu"
              aria-invalid={fieldErrors.email ? true : undefined}
              aria-describedby={fieldErrors.email ? "login-email-error" : undefined}
              className={`${inputBase} pr-10 ${fieldErrors.email ? inputBad : inputOk}`}
            />
            {isEmailValid && (
              <CheckCircle2
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-600 dark:text-emerald-400"
                aria-hidden="true"
              />
            )}
          </div>
          {fieldErrors.email && (
            <p
              id="login-email-error"
              className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400"
            >
              {fieldErrors.email}
            </p>
          )}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="login-password"
              className="block text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              Password
            </label>
            {capsLockOn && (
              <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                Caps Lock is on
              </span>
            )}
          </div>
          <div className="relative">
            <Lock
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              ref={passwordRef}
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(e) => handlePasswordChange(e.target.value)}
              onKeyDown={handlePasswordKeyEvent}
              onKeyUp={handlePasswordKeyEvent}
              onBlur={handlePasswordBlur}
              placeholder="Enter your password"
              aria-invalid={fieldErrors.password ? true : undefined}
              aria-describedby={
                fieldErrors.password ? "login-password-error" : undefined
              }
              className={`${inputBase} pr-11 ${fieldErrors.password ? inputBad : inputOk}`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded text-slate-500 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:text-slate-400 dark:hover:text-slate-100"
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
              id="login-password-error"
              className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400"
            >
              {fieldErrors.password}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-800 focus:ring-blue-600 dark:border-slate-600 dark:bg-slate-950"
            />
            Remember me
          </label>
          <button
            type="button"
            aria-expanded={showResetHelp}
            onClick={() => setShowResetHelp((v) => !v)}
            className="rounded text-sm font-medium text-blue-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:text-sky-300"
          >
            Forgot password?
          </button>
        </div>
        {showResetHelp && (
          <p
            role="status"
            className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300"
          >
            Contact the registrar to reset your password
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-blue-800 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500 dark:focus-visible:ring-offset-slate-900"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Signing in…
            </>
          ) : (
            "Sign In"
          )}
        </button>
      </form>
    </AuthStageLayout>
  );
}
