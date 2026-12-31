"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  ShieldCheck,
  Users,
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
      "border-indigo-200 bg-indigo-50/70 text-indigo-800 hover:bg-indigo-100/80",
  },
  {
    label: "Instructor",
    email: "instructor@sms.edu",
    password: "Instructor@123",
    badge: "My Courses & Grades",
    style:
      "border-amber-200 bg-amber-50/70 text-amber-800 hover:bg-amber-100/80",
  },
  {
    label: "Student",
    email: "student@sms.edu",
    password: "Student@123",
    badge: "Pay & Enroll",
    style:
      "border-emerald-200 bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100/80",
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
    <div className="grid min-h-screen bg-[#F8FAFC] lg:grid-cols-12">
      {/* Left Brand Showcase (Desktop) */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-slate-900 p-12 text-white lg:col-span-5 lg:flex">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-indigo-500/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-indigo-600/20 blur-3xl"
        />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500 text-white shadow-lg">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div>
            <p className="font-display text-lg font-bold tracking-tight">
              ScholarOS
            </p>
            <p className="text-xs text-slate-400">
              Academic Operations Platform
            </p>
          </div>
        </div>

        <div className="relative z-10 space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3 py-1 text-xs font-medium text-indigo-200">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Role-Based Student Management
          </div>
          <h1 className="font-display text-3xl font-bold leading-tight tracking-tight text-white">
            Manage students, courses, and enrollments with clarity.
          </h1>
          <p className="text-sm leading-relaxed text-slate-300">
            Real-time analytics, instant seat-capacity tracking, academic GPA
            monitoring, and secure JWT role-based workflows in one unified
            workspace.
          </p>

          <div className="grid grid-cols-1 gap-3 pt-2">
            <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 p-3.5">
              <Users className="mt-0.5 h-5 w-5 shrink-0 text-indigo-300" />
              <div>
                <p className="text-sm font-semibold text-white">
                  Unified Student Directory
                </p>
                <p className="text-xs text-slate-400">
                  Instant search, status filtering, and one-click enrollment
                  management.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 p-3.5">
              <BookOpen className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
              <div>
                <p className="text-sm font-semibold text-white">
                  Live Course Capacity
                </p>
                <p className="text-xs text-slate-400">
                  Track open seats, roster grades, and department utilization.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 p-3.5">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
              <div>
                <p className="text-sm font-semibold text-white">
                  Granular RBAC Security
                </p>
                <p className="text-xs text-slate-400">
                  Dedicated Admin, Instructor, and Student access boundaries.
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-400">
          Student Enrollment System · Academic SaaS Suite
        </p>
      </div>

      {/* Right Login Card */}
      <div className="flex flex-col items-center justify-center px-4 py-10 sm:px-6 lg:col-span-7 lg:px-12">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center justify-center gap-2.5 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <span className="block font-display text-lg font-bold text-slate-900">
                ScholarOS
              </span>
              <span className="block text-xs text-slate-500">
                Student Enrollment System
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                Sign in to your account
              </h2>
              <p className="mt-1.5 text-sm text-slate-500">
                Enter your university credentials or choose a demo account below.
              </p>
            </div>

            {formError && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700"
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
                  className={`mt-1.5 block w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 ${
                    fieldErrors.email
                      ? "border-rose-300 focus:border-rose-400 focus:ring-rose-200"
                      : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-100"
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
                    className={`block w-full rounded-xl border bg-white py-2.5 pl-3.5 pr-10 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 ${
                      fieldErrors.password
                        ? "border-rose-300 focus:border-rose-400 focus:ring-rose-200"
                        : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-100"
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
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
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
            <div className="mt-6 border-t border-slate-100 pt-5">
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
                    className={`flex flex-col items-start rounded-xl border px-3 py-2 text-left transition-colors ${demo.style}`}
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
