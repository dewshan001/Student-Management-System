import React from "react";
import type {
  CourseStatus,
  EnrollmentStatus,
  StudentStatus,
  UserRole,
} from "@/types/api";

const ROLE_STYLES: Record<UserRole, string> = {
  ADMIN:
    "bg-navy-50 text-navy-800 ring-navy-200 dark:bg-navy-500/20 dark:text-navy-100 dark:ring-navy-200/30",
  INSTRUCTOR:
    "bg-amber-50 text-amber-800 ring-amber-200/80 dark:bg-gold-500/15 dark:text-gold-400 dark:ring-gold-400/30",
  STUDENT:
    "bg-emerald-50 text-emerald-800 ring-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/30",
};

const STUDENT_STATUS_STYLES: Record<
  StudentStatus,
  { badge: string; dot: string }
> = {
  ACTIVE: {
    badge:
      "bg-emerald-50 text-emerald-800 ring-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/30",
    dot: "bg-emerald-500 dark:bg-emerald-400",
  },
  INACTIVE: {
    badge:
      "bg-ivory-200/80 text-navy-700 ring-navy-900/10 dark:bg-white/10 dark:text-ivory-200 dark:ring-white/15",
    dot: "bg-navy-500/60 dark:bg-ivory-300/70",
  },
  GRADUATED: {
    badge:
      "bg-navy-50 text-navy-800 ring-navy-200 dark:bg-navy-500/20 dark:text-navy-100 dark:ring-navy-200/30",
    dot: "bg-navy-600 dark:bg-navy-200",
  },
  SUSPENDED: {
    badge:
      "bg-rose-50 text-rose-800 ring-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/30",
    dot: "bg-rose-500 dark:bg-rose-400",
  },
};

const COURSE_STATUS_STYLES: Record<
  CourseStatus,
  { badge: string; dot: string }
> = {
  OPEN: {
    badge:
      "bg-emerald-50 text-emerald-800 ring-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/30",
    dot: "bg-emerald-500 dark:bg-emerald-400",
  },
  CLOSED: {
    badge:
      "bg-amber-50 text-amber-800 ring-amber-200/80 dark:bg-gold-500/15 dark:text-gold-400 dark:ring-gold-400/30",
    dot: "bg-gold-500 dark:bg-gold-400",
  },
  ARCHIVED: {
    badge:
      "bg-ivory-200/80 text-navy-700 ring-navy-900/10 dark:bg-white/10 dark:text-ivory-200 dark:ring-white/15",
    dot: "bg-navy-500/60 dark:bg-ivory-300/70",
  },
};

const ENROLLMENT_STATUS_STYLES: Record<
  EnrollmentStatus,
  { badge: string; dot: string }
> = {
  ENROLLED: {
    badge:
      "bg-navy-50 text-navy-800 ring-navy-200 dark:bg-navy-500/20 dark:text-navy-100 dark:ring-navy-200/30",
    dot: "bg-navy-600 dark:bg-navy-200",
  },
  COMPLETED: {
    badge:
      "bg-emerald-50 text-emerald-800 ring-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/30",
    dot: "bg-emerald-500 dark:bg-emerald-400",
  },
  DROPPED: {
    badge:
      "bg-rose-50 text-rose-800 ring-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/30",
    dot: "bg-rose-500 dark:bg-rose-400",
  },
};

export function RoleBadge({ role }: { role: UserRole }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-wide ring-1 ring-inset ${ROLE_STYLES[role]}`}
    >
      {role}
    </span>
  );
}

export function StudentStatusBadge({ status }: { status: StudentStatus }) {
  const style = STUDENT_STATUS_STYLES[status] ?? STUDENT_STATUS_STYLES.INACTIVE;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${style.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {status}
    </span>
  );
}

export function CourseStatusBadge({ status }: { status: CourseStatus }) {
  const style = COURSE_STATUS_STYLES[status] ?? COURSE_STATUS_STYLES.ARCHIVED;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${style.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {status}
    </span>
  );
}

export function EnrollmentStatusBadge({
  status,
}: {
  status: EnrollmentStatus;
}) {
  const style =
    ENROLLMENT_STATUS_STYLES[status] ?? ENROLLMENT_STATUS_STYLES.ENROLLED;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${style.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {status}
    </span>
  );
}
