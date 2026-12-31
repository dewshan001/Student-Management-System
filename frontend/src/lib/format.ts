import type {
  CourseStatus,
  EnrollmentStatus,
  PaymentMethod,
  PaymentStatus,
  StudentStatus,
  UserRole,
} from "@/types/api";

export const GRADE_OPTIONS = [
  "",
  "A+",
  "A",
  "A-",
  "B+",
  "B",
  "B-",
  "C+",
  "C",
  "C-",
  "D",
  "F",
  "IP",
] as const;

export const STUDENT_STATUSES: StudentStatus[] = [
  "ACTIVE",
  "INACTIVE",
  "GRADUATED",
  "SUSPENDED",
];

export const COURSE_STATUSES: CourseStatus[] = ["OPEN", "CLOSED", "ARCHIVED"];

export const ENROLLMENT_STATUSES: EnrollmentStatus[] = [
  "ENROLLED",
  "COMPLETED",
  "DROPPED",
];

export const USER_ROLES: UserRole[] = ["ADMIN", "INSTRUCTOR", "STUDENT"];

export const PAYMENT_METHODS: PaymentMethod[] = [
  "CARD",
  "ONLINE_WALLET",
  "BANK_TRANSFER",
];

export const PAYMENT_STATUSES: PaymentStatus[] = [
  "PAID",
  "FAILED",
  "REFUNDED",
];

export function getLocalTodayDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatDate(value?: string | null): string {
  if (!value) return "—";
  const parsed = new Date(value.includes("T") ? value : `${value}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatDateTime(value?: string | null): string {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatCurrency(
  amount?: number | null,
  currency = "USD"
): string {
  const numeric =
    amount === null || amount === undefined || Number.isNaN(Number(amount))
      ? 0
      : Number(amount);
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(numeric);
  } catch {
    return `$${numeric.toFixed(2)}`;
  }
}

export function formatPaymentMethod(method: PaymentMethod): string {
  switch (method) {
    case "CARD":
      return "Credit / Debit Card";
    case "ONLINE_WALLET":
      return "Online Wallet";
    case "BANK_TRANSFER":
      return "Bank Transfer";
    default:
      return method;
  }
}

export function formatGpa(gpa?: number | null): string {
  if (gpa === null || gpa === undefined || Number.isNaN(Number(gpa))) {
    return "—";
  }
  return Number(gpa).toFixed(2);
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function getCapacityPercent(enrolled: number, max: number): number {
  if (!max || max <= 0) return 0;
  return Math.min(100, Math.round((enrolled / max) * 100));
}

export function getCapacityBarColor(percent: number): string {
  if (percent >= 90) return "bg-rose-500";
  if (percent >= 70) return "bg-amber-500";
  return "bg-emerald-500";
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}
