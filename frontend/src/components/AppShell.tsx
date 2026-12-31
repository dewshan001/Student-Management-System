"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, m } from "motion/react";
import {
  BookOpen,
  CreditCard,
  GraduationCap,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { RoleBadge } from "@/components/ui/Badge";
import { SPRING_SNAPPY } from "@/components/ui/MotionPrimitives";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { getInitials } from "@/lib/format";
import type { UserRole } from "@/types/api";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

function getNavItemsForRole(role?: UserRole): NavItem[] {
  if (role === "STUDENT") {
    return [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      { label: "Courses", href: "/courses", icon: BookOpen },
      { label: "Payments", href: "/payments", icon: CreditCard },
    ];
  }

  if (role === "INSTRUCTOR") {
    return [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      { label: "My Students", href: "/students", icon: Users },
      { label: "Courses", href: "/courses", icon: BookOpen },
      { label: "Payments", href: "/payments", icon: CreditCard },
    ];
  }

  if (role === "ADMIN") {
    return [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      { label: "Students", href: "/students", icon: Users },
      { label: "Courses", href: "/courses", icon: BookOpen },
      { label: "Payments", href: "/payments", icon: CreditCard },
      { label: "Users", href: "/users", icon: ShieldCheck },
    ];
  }

  return [{ label: "Dashboard", href: "/dashboard", icon: LayoutDashboard }];
}

interface AppShellProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  headerAction?: React.ReactNode;
}

export function AppShell({
  children,
  title,
  subtitle,
  headerAction,
}: AppShellProps) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [mobileOpen]);

  const visibleNavItems = getNavItemsForRole(user?.role);

  const roleSummary =
    user?.role === "ADMIN"
      ? "Full system administration, course setup, revenue, and RBAC control."
      : user?.role === "INSTRUCTOR"
        ? "Manage your assigned courses, enrolled students, and academic grades."
        : "Track enrolled courses, pay course fees, and view payment receipts.";

  const renderSidebarContent = (idPrefix: string) => (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-slate-200/70 px-5 dark:border-slate-800/80">
        <Link
          href="/"
          className="group flex items-center gap-2.5 focus-visible:outline-none"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-sky-500 text-white shadow-md shadow-indigo-500/25 transition-transform duration-200 group-hover:scale-105">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <span className="block font-display text-sm font-bold tracking-tight text-slate-900 dark:text-white">
              ScholarOS
            </span>
            <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Student Enroll System
            </span>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation menu"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-white/70 hover:text-slate-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Main navigation">
        <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Workspace
        </p>
        {visibleNavItems.map((item) => {
          const isActive =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? "text-indigo-700 dark:text-indigo-300"
                  : "text-slate-600 hover:bg-white/60 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white"
              }`}
            >
              {isActive && (
                <m.span
                  layoutId={`${idPrefix}-active-nav`}
                  transition={SPRING_SNAPPY}
                  className="absolute inset-0 rounded-xl border border-indigo-200/75 bg-gradient-to-r from-indigo-50/95 via-indigo-50/80 to-sky-50/80 shadow-sm dark:border-indigo-400/30 dark:from-indigo-500/20 dark:via-indigo-500/15 dark:to-sky-500/15"
                />
              )}
              <Icon
                className={`relative z-10 h-4 w-4 shrink-0 transition-colors ${
                  isActive
                    ? "text-indigo-600 dark:text-indigo-300"
                    : "text-slate-400 group-hover:text-slate-600 dark:text-slate-400 dark:group-hover:text-slate-200"
                }`}
              />
              <span className="relative z-10">{item.label}</span>
            </Link>
          );
        })}

        <div className="pt-4">
          <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Explore
          </p>
          <Link
            href="/"
            className="group flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-slate-500 transition-colors hover:bg-white/60 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-white"
          >
            <Home className="h-4 w-4 shrink-0 text-slate-400 transition-colors group-hover:text-indigo-600 dark:group-hover:text-indigo-300" />
            <span>Homepage</span>
          </Link>
        </div>
      </nav>

      {user && (
        <div className="border-t border-slate-200/70 p-4 dark:border-slate-800/80">
          <div className="rounded-2xl border border-white/80 bg-white/65 p-3 shadow-sm dark:border-slate-700/70 dark:bg-slate-800/60">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Access Level
              </span>
              <RoleBadge role={user.role} />
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {roleSummary}
            </p>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="aurora-canvas min-h-screen text-slate-900 dark:text-slate-100">
      {/* Desktop fixed frosted glass sidebar */}
      <aside className="glass-sidebar fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        {renderSidebarContent("desktop")}
      </aside>

      {/* Mobile animated glass drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <m.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 bg-slate-950/45 dark:bg-slate-950/70"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />
            <m.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={SPRING_SNAPPY}
              className="glass-sidebar fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] shadow-2xl"
            >
              {renderSidebarContent("mobile")}
            </m.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main content area */}
      <div className="flex min-h-screen flex-col lg:pl-64">
        <header className="glass-topbar sticky top-0 z-20 flex h-16 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="btn-modern rounded-xl border border-white/80 bg-white/80 p-2 text-slate-600 shadow-sm hover:bg-white dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              {title && (
                <h1 className="truncate font-display text-base font-bold text-slate-900 dark:text-white sm:text-lg">
                  {title}
                </h1>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <ThemeToggle variant="surface" />

            {user && (
              <>
                <div className="hidden items-center gap-2.5 rounded-2xl border border-white/80 bg-white/70 px-3 py-1.5 shadow-sm dark:border-slate-700/80 dark:bg-slate-800/75 sm:flex">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-sky-500 text-xs font-bold text-white shadow-sm">
                    {getInitials(user.fullName)}
                  </div>
                  <div className="max-w-[160px] leading-tight">
                    <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {user.fullName}
                    </p>
                    <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {user.email}
                    </p>
                  </div>
                  <RoleBadge role={user.role} />
                </div>

                <div className="sm:hidden">
                  <RoleBadge role={user.role} />
                </div>

                <button
                  type="button"
                  onClick={logout}
                  className="btn-modern inline-flex items-center gap-1.5 rounded-xl border border-white/80 bg-white/80 px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-rose-500/40 dark:hover:bg-rose-500/15 dark:hover:text-rose-300"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div key={pathname} className="animate-reveal">
            {(subtitle || headerAction) && (
              <div className="mb-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                {subtitle ? (
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    {subtitle}
                  </p>
                ) : (
                  <div />
                )}
                {headerAction && (
                  <div className="flex w-full items-center gap-2.5 sm:w-auto">
                    {headerAction}
                  </div>
                )}
              </div>
            )}
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
