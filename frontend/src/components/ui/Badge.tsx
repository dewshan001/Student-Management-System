import React from "react";
import type {
  CourseStatus,
  EnrollmentPaymentStatus,
  EnrollmentStatus,
  PaymentStatus,
  StudentStatus,
  UserRole,
} from "@/types/api";

const ROLE_STYLES: Record<UserRole, string> = {
  ADMIN: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  INSTRUCTOR: "bg-amber-50 text-amber-700 ring-amber-200",
  STUDENT: "bg-emerald-50 text-emerald-700 ring-emerald-200",
};

const STUDENT_STATUS_STYLES: Record<
  StudentStatus,
  { badge: string; dot: string }
> = {
  ACTIVE: {
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    dot: "bg-emerald-500",
  },
  INACTIVE: {
    badge: "bg-slate-100 text-slate-700 ring-slate-200",
    dot: "bg-slate-400",
  },
  GRADUATED: {
    badge: "bg-indigo-50 text-indigo-700 ring-indigo-200",
    dot: "bg-indigo-500",
  },
  SUSPENDED: {
    badge: "bg-rose-50 text-rose-700 ring-rose-200",
    dot: "bg-rose-500",
  },
};

const COURSE_STATUS_STYLES: Record<
  CourseStatus,
  { badge: string; dot: string }
> = {
  OPEN: {
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    dot: "bg-emerald-500",
  },
  CLOSED: {
    badge: "bg-amber-50 text-amber-700 ring-amber-200",
    dot: "bg-amber-500",
  },
  ARCHIVED: {
    badge: "bg-slate-100 text-slate-600 ring-slate-200",
    dot: "bg-slate-400",
  },
};

const ENROLLMENT_STATUS_STYLES: Record<
  EnrollmentStatus,
  { badge: string; dot: string }
> = {
  ENROLLED: {
    badge: "bg-indigo-50 text-indigo-700 ring-indigo-200",
    dot: "bg-indigo-500",
  },
  COMPLETED: {
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    dot: "bg-emerald-500",
  },
  DROPPED: {
    badge: "bg-rose-50 text-rose-700 ring-rose-200",
    dot: "bg-rose-500",
  },
};

const PAYMENT_STATUS_STYLES: Record<
  PaymentStatus | EnrollmentPaymentStatus,
  { badge: string; dot: string }
> = {
  PAID: {
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    dot: "bg-emerald-500",
  },
  WAIVED: {
    badge: "bg-sky-50 text-sky-700 ring-sky-200",
    dot: "bg-sky-500",
  },
  PENDING: {
    badge: "bg-amber-50 text-amber-700 ring-amber-200",
    dot: "bg-amber-500",
  },
  FAILED: {
    badge: "bg-rose-50 text-rose-700 ring-rose-200",
    dot: "bg-rose-500",
  },
  REFUNDED: {
    badge: "bg-slate-100 text-slate-700 ring-slate-200",
    dot: "bg-slate-400",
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

export function PaymentStatusBadge({
  status,
  reference,
}: {
  status: PaymentStatus | EnrollmentPaymentStatus;
  reference?: string | null;
}) {
  const style = PAYMENT_STATUS_STYLES[status] ?? PAYMENT_STATUS_STYLES.PENDING;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${style.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      <span>{status}</span>
      {reference && (
        <span className="font-mono text-[11px] opacity-85">· {reference}</span>
      )}
    </span>
  );
}
