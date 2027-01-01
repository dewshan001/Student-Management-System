"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GraduationCap, ShieldAlert } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import type { UserRole } from "@/types/api";

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}

export function ProtectedRoute({
  children,
  allowedRoles,
}: ProtectedRouteProps) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  if (loading) {
    return (
      <div className="liquid-canvas flex min-h-screen items-center justify-center p-6">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-md dark:bg-indigo-500">
            <GraduationCap className="h-6 w-6 animate-pulse" />
          </div>
          <div className="space-y-1">
            <p className="font-display text-sm font-semibold text-slate-800 dark:text-slate-200">
              Verifying session…
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Loading your academic workspace
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center p-6">
        <div className="liquid-glass-panel w-full max-w-md rounded-2xl p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-rose-100 dark:bg-rose-500/15 dark:text-rose-400 dark:ring-rose-500/30">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h1 className="mt-4 font-display text-xl font-bold text-slate-900 dark:text-white">
            Access Denied
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Your account role (
            <span className="font-semibold text-slate-800 dark:text-slate-100">
              {user.role}
            </span>
            ) does not have permission to view this page. Required role:{" "}
            <span className="font-semibold text-indigo-700 dark:text-indigo-300">
              {allowedRoles.join(" or ")}
            </span>
            .
          </p>
          <div className="mt-6">
            <Link
              href="/dashboard"
              className="btn-modern inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-indigo-600 to-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:from-indigo-700 hover:to-sky-700 dark:from-indigo-500 dark:to-sky-500 dark:hover:from-indigo-400 dark:hover:to-sky-400"
            >
              Return to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
