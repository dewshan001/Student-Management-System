"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { m } from "motion/react";
import { Loader2, RefreshCw, Search, ShieldCheck, Users } from "lucide-react";
import api, { extractApiError } from "@/lib/api";
import { formatDate, USER_ROLES } from "@/lib/format";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AppShell } from "@/components/AppShell";
import { RoleBadge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import {
  AnimatedNumber,
  PersonAvatar,
} from "@/components/ui/LiquidGlassDefs";
import { EASE_OUT_EXPO } from "@/components/ui/MotionPrimitives";
import { TableSkeleton } from "@/components/ui/Skeleton";
import type { UserDto, UserRole } from "@/types/api";

function UsersManagementContent() {
  const { user: currentUser } = useAuth();
  const toast = useToast();

  const [users, setUsers] = useState<UserDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"ALL" | UserRole>("ALL");
  const [busyRoleIds, setBusyRoleIds] = useState<Record<number, boolean>>({});
  const [busyStatusIds, setBusyStatusIds] = useState<Record<number, boolean>>({});
  const requestIdRef = useRef(0);

  const fetchUsers = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get<UserDto[]>("/users");
      if (requestIdRef.current !== reqId) return;
      setUsers(data);
    } catch (err) {
      if (requestIdRef.current !== reqId) return;
      setError(extractApiError(err).message);
    } finally {
      if (requestIdRef.current === reqId) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void fetchUsers();
  }, [fetchUsers]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      const matchesRole = roleFilter === "ALL" || u.role === roleFilter;
      const matchesQuery =
        !q ||
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q);
      return matchesRole && matchesQuery;
    });
  }, [users, search, roleFilter]);

  const handleRoleChange = async (target: UserDto, nextRole: UserRole) => {
    if (target.role === nextRole) return;
    setBusyRoleIds((prev) => ({ ...prev, [target.id]: true }));
    try {
      const { data } = await api.patch<UserDto>(`/users/${target.id}/role`, {
        role: nextRole,
      });
      setUsers((prev) =>
        prev.map((item) => (item.id === target.id ? data : item))
      );
      toast.success(
        "Role updated",
        `${target.fullName} is now assigned the ${nextRole} role.`
      );
    } catch (err) {
      toast.error("Role update failed", extractApiError(err).message);
    } finally {
      setBusyRoleIds((prev) => {
        const next = { ...prev };
        delete next[target.id];
        return next;
      });
    }
  };

  const handleToggleStatus = async (target: UserDto) => {
    const nextActive = !target.active;
    setBusyStatusIds((prev) => ({ ...prev, [target.id]: true }));
    try {
      const { data } = await api.patch<UserDto>(`/users/${target.id}/status`, {
        active: nextActive,
      });
      setUsers((prev) =>
        prev.map((item) => (item.id === target.id ? data : item))
      );
      toast.success(
        nextActive ? "Account activated" : "Account deactivated",
        `${target.fullName}'s access has been ${nextActive ? "enabled" : "suspended"}.`
      );
    } catch (err) {
      toast.error("Status update failed", extractApiError(err).message);
    } finally {
      setBusyStatusIds((prev) => {
        const next = { ...prev };
        delete next[target.id];
        return next;
      });
    }
  };

  const roleCounts = useMemo(
    () => [
      {
        label: "Administrators",
        role: "ADMIN" as UserRole,
        count: users.filter((u) => u.role === "ADMIN").length,
      },
      {
        label: "Instructors",
        role: "INSTRUCTOR" as UserRole,
        count: users.filter((u) => u.role === "INSTRUCTOR").length,
      },
      {
        label: "Students",
        role: "STUDENT" as UserRole,
        count: users.filter((u) => u.role === "STUDENT").length,
      },
    ],
    [users]
  );

  return (
    <AppShell
      title="Users & Role Management"
      subtitle="Control system access, assign RBAC roles, and activate or suspend accounts."
      headerAction={
        <button
          type="button"
          onClick={fetchUsers}
          disabled={loading}
          className="btn-modern liquid-glass inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-navy-800 hover:bg-ivory-50/90 disabled:opacity-50 dark:text-ivory-100 dark:hover:bg-white/10"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
          />
          Refresh
        </button>
      }
    >
      {/* Role summary strip */}
      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {roleCounts.map((item, idx) => (
          <m.div
            key={item.role}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.28,
              delay: idx * 0.05,
              ease: EASE_OUT_EXPO,
            }}
            className="liquid-glass-card flex items-center justify-between rounded-2xl px-5 py-4"
          >
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-widest text-navy-900/55 dark:text-ivory-200/60">
                {item.label}
              </p>
              <p className="mt-1 font-serif text-2xl font-semibold text-navy-900 dark:text-ivory-50">
                <AnimatedNumber value={item.count} />
              </p>
            </div>
            <RoleBadge role={item.role} />
          </m.div>
        ))}
      </div>

      {/* Filters */}
      <div className="liquid-glass-panel mb-5 flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-900/40 dark:text-ivory-200/45" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search users by name or email…"
            aria-label="Search users"
            className="w-full rounded-xl border border-navy-900/15 bg-ivory-50/85 py-2 pl-10 pr-4 text-sm text-navy-900 placeholder:text-navy-900/40 transition-colors focus:border-navy-600 focus:bg-ivory-50 focus:outline-none focus:ring-2 focus:ring-navy-600/15 dark:border-white/15 dark:bg-navy-900/75 dark:text-ivory-50 dark:placeholder:text-ivory-200/40 dark:focus:border-gold-400/60 dark:focus:bg-navy-900 dark:focus:ring-gold-400/15"
          />
        </div>

        <div className="flex items-center gap-2.5">
          <select
            aria-label="Filter by role"
            value={roleFilter}
            onChange={(e) =>
              setRoleFilter(e.target.value as "ALL" | UserRole)
            }
            className="rounded-xl border border-navy-900/15 bg-ivory-50/85 px-3 py-2 text-sm font-medium text-navy-800 focus:border-navy-600 focus:outline-none focus:ring-2 focus:ring-navy-600/15 dark:border-white/15 dark:bg-navy-900/80 dark:text-ivory-100 dark:focus:border-gold-400/60 dark:focus:ring-gold-400/15"
          >
            <option value="ALL">All Roles</option>
            {USER_ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="mb-5">
          <ErrorBanner message={error} onRetry={fetchUsers} />
        </div>
      )}

      {loading && users.length === 0 ? (
        <TableSkeleton rows={5} cols={5} />
      ) : filteredUsers.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="No matching users"
          description="Try clearing your search or role filter."
        />
      ) : (
        <div className="liquid-glass-panel overflow-hidden rounded-2xl">
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-navy-900/10 bg-ivory-100/75 text-[11px] font-semibold uppercase tracking-widest text-navy-900/55 dark:border-white/10 dark:bg-navy-900/55 dark:text-ivory-200/55">
                  <th className="px-5 py-3.5">User</th>
                  <th className="px-4 py-3.5">Role Assignment</th>
                  <th className="px-4 py-3.5">Account Status</th>
                  <th className="px-4 py-3.5">Created</th>
                  <th className="px-5 py-3.5 text-right">Active Access</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-900/10 dark:divide-white/10">
                {filteredUsers.map((item) => {
                  const isSelf = currentUser?.id === item.id;
                  const roleBusy = Boolean(busyRoleIds[item.id]);
                  const statusBusy = Boolean(busyStatusIds[item.id]);

                  return (
                    <tr
                      key={item.id}
                      className="transition-colors hover:bg-ivory-50/75 dark:hover:bg-white/5"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <PersonAvatar
                            name={item.fullName}
                            email={item.email}
                            role={item.role}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="flex items-center gap-2 font-semibold text-navy-900 dark:text-ivory-50">
                              <span className="truncate">{item.fullName}</span>
                              {isSelf && (
                                <span className="rounded-md bg-gold-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-gold-700 ring-1 ring-inset ring-gold-400/35 dark:bg-gold-500/15 dark:text-gold-400 dark:ring-gold-400/25">
                                  You
                                </span>
                              )}
                            </p>
                            <p className="truncate text-xs text-navy-800/60 dark:text-ivory-200/60">
                              {item.email}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <select
                            aria-label={`Role for ${item.fullName}`}
                            value={item.role}
                            disabled={roleBusy || isSelf}
                            onChange={(e) =>
                              handleRoleChange(item, e.target.value as UserRole)
                            }
                            className="rounded-xl border border-navy-900/15 bg-ivory-50/85 px-3 py-1.5 text-xs font-semibold text-navy-800 focus:border-navy-600 focus:outline-none focus:ring-2 focus:ring-navy-600/15 disabled:cursor-not-allowed disabled:bg-ivory-200/55 disabled:text-navy-900/40 dark:border-white/15 dark:bg-navy-900/80 dark:text-ivory-100 dark:focus:border-gold-400/60 dark:focus:ring-gold-400/15 dark:disabled:bg-navy-900/50 dark:disabled:text-ivory-200/40"
                          >
                            {USER_ROLES.map((r) => (
                              <option key={r} value={r}>
                                {r}
                              </option>
                            ))}
                          </select>
                          {roleBusy && (
                            <Loader2 className="h-4 w-4 animate-spin text-navy-700 dark:text-gold-400" />
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
                            item.active
                              ? "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30"
                              : "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              item.active ? "bg-emerald-500" : "bg-rose-500"
                            }`}
                          />
                          {item.active ? "Active" : "Disabled"}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 text-xs text-navy-800/60 dark:text-ivory-200/60">
                        {formatDate(item.createdAt)}
                      </td>

                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={item.active}
                          aria-label={`Toggle active status for ${item.fullName}`}
                          disabled={statusBusy || isSelf}
                          onClick={() => handleToggleStatus(item)}
                          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:focus-visible:ring-gold-400 dark:focus-visible:ring-offset-navy-950 ${
                            item.active
                              ? "bg-navy-800 dark:bg-gold-500"
                              : "bg-navy-900/20 dark:bg-white/20"
                          }`}
                        >
                          <span
                            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                              item.active ? "translate-x-5" : "translate-x-0.5"
                            }`}
                          />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="divide-y divide-navy-900/10 dark:divide-white/10 md:hidden">
            {filteredUsers.map((item) => {
              const isSelf = currentUser?.id === item.id;
              const roleBusy = Boolean(busyRoleIds[item.id]);
              const statusBusy = Boolean(busyStatusIds[item.id]);

              return (
                <div key={item.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <PersonAvatar
                        name={item.fullName}
                        email={item.email}
                        role={item.role}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 font-semibold text-navy-900 dark:text-ivory-50">
                          <span className="truncate">{item.fullName}</span>
                          {isSelf && (
                            <span className="shrink-0 rounded-md bg-gold-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-gold-700 ring-1 ring-inset ring-gold-400/35 dark:bg-gold-500/15 dark:text-gold-400 dark:ring-gold-400/25">
                              You
                            </span>
                          )}
                        </p>
                        <p className="truncate text-xs text-navy-800/60 dark:text-ivory-200/60">
                          {item.email}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
                        item.active
                          ? "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30"
                          : "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          item.active ? "bg-emerald-500" : "bg-rose-500"
                        }`}
                      />
                      {item.active ? "Active" : "Disabled"}
                    </span>
                  </div>

                  <p className="text-xs text-navy-800/60 dark:text-ivory-200/60">
                    Joined {formatDate(item.createdAt)}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex items-center gap-2">
                      <select
                        aria-label={`Role for ${item.fullName}`}
                        value={item.role}
                        disabled={roleBusy || isSelf}
                        onChange={(e) =>
                          handleRoleChange(item, e.target.value as UserRole)
                        }
                        className="rounded-xl border border-navy-900/15 bg-ivory-50/85 px-3 py-1.5 text-xs font-semibold text-navy-800 focus:border-navy-600 focus:outline-none focus:ring-2 focus:ring-navy-600/15 disabled:cursor-not-allowed disabled:bg-ivory-200/55 disabled:text-navy-900/40 dark:border-white/15 dark:bg-navy-900/80 dark:text-ivory-100 dark:focus:border-gold-400/60 dark:focus:ring-gold-400/15 dark:disabled:bg-navy-900/50 dark:disabled:text-ivory-200/40"
                      >
                        {USER_ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                      {roleBusy && (
                        <Loader2 className="h-4 w-4 animate-spin text-navy-700 dark:text-gold-400" />
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-navy-800/75 dark:text-ivory-200/75">
                        {item.active ? "Access on" : "Access off"}
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={item.active}
                        aria-label={`Toggle active status for ${item.fullName}`}
                        disabled={statusBusy || isSelf}
                        onClick={() => handleToggleStatus(item)}
                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:focus-visible:ring-gold-400 dark:focus-visible:ring-offset-navy-950 ${
                          item.active
                            ? "bg-navy-800 dark:bg-gold-500"
                            : "bg-navy-900/20 dark:bg-white/20"
                        }`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                            item.active ? "translate-x-5" : "translate-x-0.5"
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center gap-2 border-t border-navy-900/10 bg-ivory-100/70 px-5 py-3 text-xs text-navy-800/70 dark:border-white/10 dark:bg-navy-900/55 dark:text-ivory-200/65">
            <ShieldCheck className="h-4 w-4 text-navy-700 dark:text-gold-400" />
            <span>
              Your own admin account is locked from accidental self-demotion or
              deactivation.
            </span>
          </div>
        </div>
      )}
    </AppShell>
  );
}

function RoleAwareUsersPage() {
  const { hasRole } = useAuth();
  if (!hasRole("ADMIN")) {
    return (
      <AppShell
        title="Users & Role Management"
        subtitle="Control system access, assign RBAC roles, and activate or suspend accounts."
      >
        <ProtectedRoute allowedRoles={["ADMIN"]}>{null}</ProtectedRoute>
      </AppShell>
    );
  }
  return <UsersManagementContent />;
}

export default function UsersPage() {
  return (
    <ProtectedRoute>
      <RoleAwareUsersPage />
    </ProtectedRoute>
  );
}
