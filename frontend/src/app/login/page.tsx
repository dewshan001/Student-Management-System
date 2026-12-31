"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CreditCard,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { extractApiError } from "@/lib/api";
import { isValidEmail } from "@/lib/format";

const DEMO_ACCOUNTS = [
  {
    label: "Admin",
    email: "admin@sms.edu",
    password: "Admin@123",
    badge: "Full RBAC",
    style:
      "border-indigo-200/90 bg-indigo-50/75 text-indigo-800 hover:bg-indigo-100/85",
  },
  {
    label: "Instructor",
    email: "instructor@sms.edu",
    password: "Instructor@123",
    badge: "My Courses & Grades",
    style:
      "border-amber-200/90 bg-amber-50/75 text-amber-800 hover:bg-amber-100/85",
  },
  {
    label: "Student",
    email: "student@sms.edu",
    password: "Student@123",
    badge: "Pay & Enroll",
    style:
      "border-emerald-200/90 bg-emerald-50/75 text-emerald-800 hover:bg-emerald-100/85",
  },
] as const;

export default function LoginPage() {
  const router = useRouter();
  const { user, loading: authLoading, login } = useAuth();
  const toast = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const demoParam = new URLSearchParams(window.location.search)
      .get("demo")
      ?.trim()
      .toLowerCase();
    if (!demoParam) return;

    const matched = DEMO_ACCOUNTS.find(
      (account) => account.label.toLowerCase() === demoParam
    );
    if (matched) {
      setEmail(matched.email);
      setPassword(matched.password);
      setFieldErrors({});
      setFormError(null);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && user) {
      router.replace("/dashboard");
    }
  }, [authLoading, user, router]);

  const validate = () => {
    const errors: Record<string, string> = {};
    if (!email.trim()) {
      errors.email = "Email address is required.";
    } else if (!isValidEmail(email)) {
      errors.email = "Please enter a valid email address.";
    }
    if (!password) {
      errors.password = "Password is required.";
    }
    return errors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      const res = await login({ email: email.trim(), password });
      toast.success("Welcome back", `Signed in as ${res.user.fullName}.`);
      router.replace("/dashboard");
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

  const applyDemoCredentials = (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setFieldErrors({});
    setFormError(null);
  };

  return (
    <div className="aurora-canvas grid min-h-screen lg:grid-cols-12">
      {/* Left Aurora Glass Showcase (Desktop) */}
      <div className="aurora-hero relative hidden flex-col justify-between overflow-hidden p-12 text-white lg:col-span-5 lg:flex">
        <div className="relative z-10 flex items-center justify-between">
          <Link href="/" className="group flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-sky-400 text-white shadow-lg shadow-indigo-500/30 transition-transform group-hover:scale-105">
              <GraduationCap className="h-6 w-6" />
            </div>
            <div>
              <p className="font-display text-lg font-bold tracking-tight">
                ScholarOS
              </p>
              <p className="text-xs text-slate-300">
                Academic Operations Platform
              </p>
            </div>
          </Link>
        </div>

        <div className="animate-reveal relative z-10 space-y-6">
          <div className="glass-dark inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-medium text-indigo-100">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Role-Based Student Management
          </div>
          <h1 className="font-display text-3xl font-bold leading-tight tracking-tight text-white">
            Manage students, courses, and paid enrollments with clarity.
          </h1>
          <p className="text-sm leading-relaxed text-slate-300">
            Real-time analytics, instant course checkout receipts, scoped
            instructor rosters, and secure JWT role-based access in one frosted
            modern workspace.
          </p>

          <div className="grid grid-cols-1 gap-3 pt-2">
            <div className="glass-dark flex items-start gap-3 rounded-2xl p-3.5">
              <CreditCard className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
              <div>
                <p className="text-sm font-semibold text-white">
                  Paid Course Self-Enrollment
                </p>
                <p className="text-xs text-slate-300">
                  Students pay tuition and unlock verified course enrollment
                  instantly.
                </p>
              </div>
            </div>
            <div className="glass-dark flex items-start gap-3 rounded-2xl p-3.5">
              <BookOpen className="mt-0.5 h-5 w-5 shrink-0 text-sky-300" />
              <div>
                <p className="text-sm font-semibold text-white">
                  Instructor-Scoped Rosters
                </p>
                <p className="text-xs text-slate-300">
                  Faculty see only students enrolled in their assigned classes
                  and manage grades live.
                </p>
              </div>
            </div>
            <div className="glass-dark flex items-start gap-3 rounded-2xl p-3.5">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
              <div>
                <p className="text-sm font-semibold text-white">
                  Granular RBAC Security
                </p>
                <p className="text-xs text-slate-300">
                  Dedicated Admin, Instructor, and Student access boundaries.
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-400">
          ScholarOS · Next.js 15 + Spring Boot + Supabase PostgreSQL
        </p>
      </div>

      {/* Right Frosted Glass Login Card */}
      <div className="flex flex-col items-center justify-center px-4 py-10 sm:px-6 lg:col-span-7 lg:px-12">
        <div className="animate-reveal-delay-1 w-full max-w-md">
          <div className="mb-5 flex items-center justify-between">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition-colors hover:text-indigo-600"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Homepage
            </Link>
            <div className="flex items-center gap-2 lg:hidden">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-sky-500 text-white shadow-sm">
                <GraduationCap className="h-4 w-4" />
              </div>
              <span className="font-display text-sm font-bold text-slate-900">
                ScholarOS
              </span>
            </div>
          </div>

          <div className="glass-panel rounded-3xl p-6 sm:p-8">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                Sign in to your account
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Enter your university credentials or choose a demo account below.
              </p>
            </div>

            {formError && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50/90 px-3.5 py-3 text-sm text-rose-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                >
                  Email Address
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="admin@sms.edu"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, email: "" }));
                  }}
                  className={`mt-1.5 block w-full rounded-xl border bg-white/85 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:bg-white focus:outline-none focus:ring-2 ${
                    fieldErrors.email
                      ? "border-rose-300 focus:border-rose-400 focus:ring-rose-200"
                      : "border-slate-200/90 focus:border-indigo-500 focus:ring-indigo-100"
                  }`}
                />
                {fieldErrors.email && (
                  <p className="mt-1 text-xs text-rose-600">
                    {fieldErrors.email}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                >
                  Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setFieldErrors((prev) => ({ ...prev, password: "" }));
                    }}
                    className={`block w-full rounded-xl border bg-white/85 py-2.5 pl-3.5 pr-10 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:bg-white focus:outline-none focus:ring-2 ${
                      fieldErrors.password
                        ? "border-rose-300 focus:border-rose-400 focus:ring-rose-200"
                        : "border-slate-200/90 focus:border-indigo-500 focus:ring-indigo-100"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 transition-colors hover:text-slate-600"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p className="mt-1 text-xs text-rose-600">
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn-modern glass-sweep mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Signing in…
                  </>
                ) : (
                  <>
                    Sign In
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            {/* Demo Credentials Helper */}
            <div className="mt-6 border-t border-slate-200/70 pt-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Demo Credentials
                </p>
                <span className="text-[11px] text-slate-400">
                  Click to autofill
                </span>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                {DEMO_ACCOUNTS.map((demo) => (
                  <button
                    key={demo.label}
                    type="button"
                    onClick={() =>
                      applyDemoCredentials(demo.email, demo.password)
                    }
                    className={`btn-modern flex flex-col items-start rounded-xl border px-3 py-2 text-left ${demo.style}`}
                  >
                    <span className="text-xs font-bold">{demo.label}</span>
                    <span className="mt-0.5 text-[10px] opacity-80">
                      {demo.badge}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <p className="mt-6 text-center text-sm text-slate-600">
              Don&apos;t have an account?{" "}
              <Link
                href="/register"
                className="font-semibold text-indigo-600 transition-colors hover:text-indigo-700"
              >
                Create account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
