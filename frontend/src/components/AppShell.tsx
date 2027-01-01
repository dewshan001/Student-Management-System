"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, m } from "motion/react";
import {
  BookOpen,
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
import { PersonAvatar } from "@/components/ui/LiquidGlassDefs";
import { SPRING_SNAPPY } from "@/components/ui/MotionPrimitives";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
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
    ];
  }

  if (role === "INSTRUCTOR") {
    return [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      { label: "My Students", href: "/students", icon: Users },
      { label: "Courses", href: "/courses", icon: BookOpen },
    ];
  }

  if (role === "ADMIN") {
    return [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      { label: "Students", href: "/students", icon: Users },
      { label: "Courses", href: "/courses", icon: BookOpen },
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
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [mobileOpen]);

  const visibleNavItems = getNavItemsForRole(user?.role);

  const roleSummary =
    user?.role === "ADMIN"
      ? "Full system administration, course setup, and role-based access."
      : user?.role === "INSTRUCTOR"
        ? "Manage your assigned courses, enrolled students, and academic grades."
        : "Browse available courses, enroll directly, and track your GPA and grades.";

  const renderSidebarContent = (idPrefix: string) => (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-navy-900/10 px-5 dark:border-white/10">
        <Link
          href="/"
          className="group flex items-center gap-2.5 focus-visible:outline-none"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-800 text-gold-400 shadow-md shadow-navy-900/20 ring-1 ring-inset ring-gold-400/25 transition-transform duration-200 group-hover:scale-105 dark:bg-navy-600 dark:text-gold-400">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <span className="block font-serif text-base font-semibold tracking-tight text-navy-900 dark:text-ivory-50">
              SMS Portal
            </span>
            <span className="block text-[11px] font-medium text-navy-900/55 dark:text-ivory-200/60">
              Student Management System
            </span>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation menu"
          className="rounded-lg p-1.5 text-navy-900/50 hover:bg-ivory-50/80 hover:text-navy-900 dark:text-ivory-200/60 dark:hover:bg-white/10 dark:hover:text-ivory-50 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Main navigation">
        <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-widest text-navy-900/45 dark:text-ivory-200/45">
          Workspace
        </p>
        {visibleNavItems.map((item) => {
          const isActive =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          const activeLayoutId =
            idPrefix === "desktop" ? "sidebarActive" : "sidebarActiveMobile";

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? "text-white dark:text-white"
                  : "text-navy-800/75 hover:bg-ivory-50/75 hover:text-navy-900 dark:text-ivory-200/75 dark:hover:bg-white/10 dark:hover:text-ivory-50"
              }`}
            >
              {isActive && (
                <m.span
                  layoutId={activeLayoutId}
                  transition={SPRING_SNAPPY}
                  className="absolute inset-0 rounded-xl bg-navy-800 text-white shadow-sm shadow-navy-900/20 ring-1 ring-inset ring-gold-400/20 dark:bg-navy-600/90 dark:text-white dark:ring-gold-400/25"
                />
              )}
              <Icon
                className={`relative z-10 h-4 w-4 shrink-0 transition-colors ${
                  isActive
                    ? "text-gold-400"
                    : "text-navy-800/45 group-hover:text-navy-800 dark:text-ivory-200/50 dark:group-hover:text-gold-400"
                }`}
              />
              <span className="relative z-10">{item.label}</span>
            </Link>
          );
        })}

        <div className="pt-4">
          <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-widest text-navy-900/45 dark:text-ivory-200/45">
            Explore
          </p>
          <Link
            href="/"
            className="group flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-navy-800/70 transition-colors hover:bg-ivory-50/75 hover:text-navy-900 dark:text-ivory-200/70 dark:hover:bg-white/10 dark:hover:text-ivory-50"
          >
            <Home className="h-4 w-4 shrink-0 text-navy-800/45 transition-colors group-hover:text-navy-800 dark:text-ivory-200/50 dark:group-hover:text-gold-400" />
            <span>Homepage</span>
          </Link>
        </div>
      </nav>

      {user && (
        <div className="border-t border-navy-900/10 p-4 dark:border-white/10">
          <div className="liquid-glass-card rounded-2xl p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-widest text-navy-900/55 dark:text-ivory-200/55">
                Access Level
              </span>
              <RoleBadge role={user.role} />
            </div>
            <p className="mt-2 text-xs leading-relaxed text-navy-800/75 dark:text-ivory-200/75">
              {roleSummary}
            </p>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="liquid-canvas min-h-screen text-navy-900 dark:text-ivory-50">
      {/* Desktop fixed frosted Liquid Glass sidebar */}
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
              className="fixed inset-0 bg-navy-950/50 dark:bg-navy-950/75"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />
            <m.aside
              role="dialog"
              aria-modal="true"
              aria-label="Navigation menu"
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
        <header className="glass-topbar sticky top-0 z-20 flex h-16 items-center justify-between gap-3 px-4 sm:gap-4 sm:px-5 lg:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="btn-modern liquid-glass shrink-0 rounded-xl p-2 text-navy-800 hover:bg-ivory-50/90 dark:text-ivory-100 dark:hover:bg-white/10 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0 flex-1">
              {title && (
                <h1 className="truncate font-serif text-xl font-semibold tracking-tight text-navy-900 dark:text-ivory-50 sm:text-2xl">
                  {title}
                </h1>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5 lg:gap-3">
            <ThemeToggle variant="surface" />

            {user && (
              <>
                <div className="liquid-glass hidden items-center gap-2 rounded-2xl px-2 py-1.5 sm:flex md:gap-2.5 md:px-2.5">
                  <PersonAvatar
                    name={user.fullName}
                    email={user.email}
                    role={user.role}
                    size="sm"
                  />
                  <div className="max-w-[120px] leading-tight md:max-w-[160px]">
                    <p className="truncate text-xs font-semibold text-navy-900 dark:text-ivory-50">
                      {user.fullName}
                    </p>
                    <p className="truncate text-[11px] text-navy-900/55 dark:text-ivory-200/60">
                      {user.email}
                    </p>
                  </div>
                  <RoleBadge role={user.role} />
                </div>

                <div className="flex items-center gap-1.5 sm:hidden">
                  <PersonAvatar
                    name={user.fullName}
                    email={user.email}
                    role={user.role}
                    size="xs"
                  />
                  <RoleBadge role={user.role} />
                </div>

                <button
                  type="button"
                  onClick={logout}
                  className="btn-modern liquid-glass inline-flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold text-navy-800 hover:border-rose-200 hover:bg-rose-50/90 hover:text-rose-700 dark:text-ivory-100 dark:hover:border-rose-500/40 dark:hover:bg-rose-500/15 dark:hover:text-rose-300 md:px-3"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </>
            )}
          </div>
        </header>

        <main className="w-full flex-1 px-5 py-6 sm:px-8 lg:px-10 xl:px-12">
          <m.div
            key={pathname}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.22 }}
          >
            {(subtitle || headerAction) && (
              <div className="mb-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                {subtitle ? (
                  <p className="text-sm text-navy-800/70 dark:text-ivory-200/70">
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
          </m.div>
        </main>
      </div>
    </div>
  );
}
