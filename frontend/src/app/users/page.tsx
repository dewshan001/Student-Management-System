"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Loader2, RefreshCw, Search, ShieldCheck, Users } from "lucide-react";
import api, { extractApiError } from "@/lib/api";
import { formatDate, getInitials, USER_ROLES } from "@/lib/format";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AppShell } from "@/components/AppShell";
import { RoleBadge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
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
    () => ({
      ADMIN: users.filter((u) => u.role === "ADMIN").length,
      INSTRUCTOR: users.filter((u) => u.role === "INSTRUCTOR").length,
      STUDENT: users.filter((u) => u.role === "STUDENT").length,
    }),
    [users]
  );

  return (
    <>
      {/* Role summary strip */}
      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex items-center justify-between rounded-2xl border border-slate-200/90 bg-white px-5 py-4 shadow-card">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Administrators
            </p>
            <p className="mt-1 font-display text-2xl font-bold text-slate-900">
              {roleCounts.ADMIN}
            </p>
          </div>
          <RoleBadge role="ADMIN" />
        </div>
        <div className="flex items-center justify-between rounded-2xl border border-slate-200/90 bg-white px-5 py-4 shadow-card">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Instructors
            </p>
            <p className="mt-1 font-display text-2xl font-bold text-slate-900">
              {roleCounts.INSTRUCTOR}
            </p>
          </div>
          <RoleBadge role="INSTRUCTOR" />
        </div>
        <div className="flex items-center justify-between rounded-2xl border border-slate-200/90 bg-white px-5 py-4 shadow-card">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Students
            </p>
            <p className="mt-1 font-display text-2xl font-bold text-slate-900">
              {roleCounts.STUDENT}
            </p>
          </div>
          <RoleBadge role="STUDENT" />
        </div>
      </div>

      {/* Filters */}
      <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search users by name or email…"
            aria-label="Search users"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div className="flex items-center gap-2.5">
          <select
            aria-label="Filter by role"
            value={roleFilter}
            onChange={(e) =>
              setRoleFilter(e.target.value as "ALL" | UserRole)
            }
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          >
            <option value="ALL">All Roles</option>
            {USER_ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={fetchUsers}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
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
        <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">User</th>
                  <th className="px-4 py-3.5">Role Assignment</th>
                  <th className="px-4 py-3.5">Account Status</th>
                  <th className="px-4 py-3.5">Created</th>
                  <th className="px-5 py-3.5 text-right">Active Access</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((item) => {
                  const isSelf = currentUser?.id === item.id;
                  const roleBusy = Boolean(busyRoleIds[item.id]);
                  const statusBusy = Boolean(busyStatusIds[item.id]);

                  return (
                    <tr
                      key={item.id}
                      className="transition-colors hover:bg-slate-50/80"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-xs font-bold text-indigo-700 ring-1 ring-indigo-100">
                            {getInitials(item.fullName)}
                          </div>
                          <div className="min-w-0">
                            <p className="flex items-center gap-2 font-semibold text-slate-900">
                              <span className="truncate">{item.fullName}</span>
                              {isSelf && (
                                <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                                  You
                                </span>
                              )}
                            </p>
                            <p className="truncate text-xs text-slate-500">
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
                            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400"
                          >
                            {USER_ROLES.map((r) => (
                              <option key={r} value={r}>
                                {r}
                              </option>
                            ))}
                          </select>
                          {roleBusy && (
                            <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
                            item.active
                              ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                              : "bg-rose-50 text-rose-700 ring-rose-200"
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

                      <td className="px-4 py-3.5 text-xs text-slate-500">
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
                          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
                            item.active ? "bg-indigo-600" : "bg-slate-200"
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
          <div className="flex items-center gap-2 border-t border-slate-100 bg-slate-50/60 px-5 py-3 text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 text-indigo-600" />
            <span>
              Your own admin account is locked from accidental self-demotion or
              deactivation.
            </span>
          </div>
        </div>
      )}
    </>
  );
}

export default function UsersPage() {
  return (
    <ProtectedRoute>
      <AppShell
        title="Users & Role Management"
        subtitle="Control system access, assign RBAC roles, and activate or suspend accounts."
      >
        <ProtectedRoute allowedRoles={["ADMIN"]}>
          <UsersManagementContent />
        </ProtectedRoute>
      </AppShell>
    </ProtectedRoute>
  );
}
