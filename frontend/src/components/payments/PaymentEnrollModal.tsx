"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Building,
  Calendar,
  CheckCircle2,
  CreditCard,
  Loader2,
  Lock,
  Receipt,
  Sparkles,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";
import api, { extractApiError } from "@/lib/api";
import {
  formatCurrency,
  formatDateTime,
  formatPaymentMethod,
} from "@/lib/format";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { Modal } from "@/components/ui/Modal";
import { PaymentStatusBadge } from "@/components/ui/Badge";
import type {
  CourseDto,
  PayAndEnrollRequest,
  PayAndEnrollResponse,
  PaymentMethod,
} from "@/types/api";

interface PaymentEnrollModalProps {
  course: CourseDto | null;
  open: boolean;
  onClose: () => void;
  onSuccess: (response: PayAndEnrollResponse) => void;
}

const METHOD_OPTIONS: {
  id: PaymentMethod;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: "CARD",
    label: "Credit / Debit Card",
    description: "Visa, Mastercard, Amex",
    icon: CreditCard,
  },
  {
    id: "ONLINE_WALLET",
    label: "Online Wallet",
    description: "Instant digital checkout",
    icon: Wallet,
  },
  {
    id: "BANK_TRANSFER",
    label: "Bank Transfer",
    description: "Direct simulated transfer",
    icon: Building,
  },
];

function formatCardNumberInput(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
}

function formatExpiryInput(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

function isExpiryValid(expiry: string): boolean {
  const match = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(expiry.trim());
  if (!match) return false;
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  return year > currentYear || (year === currentYear && month >= currentMonth);
}

export function PaymentEnrollModal({
  course,
  open,
  onClose,
  onSuccess,
}: PaymentEnrollModalProps) {
  const { user } = useAuth();
  const toast = useToast();

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("CARD");
  const [cardHolderName, setCardHolderName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvc, setCvc] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<PayAndEnrollResponse | null>(null);

  useEffect(() => {
    if (open) {
      setPaymentMethod("CARD");
      setCardHolderName(user?.fullName ?? "");
      setCardNumber("");
      setExpiry("");
      setCvc("");
      setFieldErrors({});
      setFormError(null);
      setSubmitting(false);
      setReceipt(null);
    }
  }, [open, course?.id, user?.fullName]);

  if (!course) return null;

  const seatsLeft = Math.max(0, course.maxCapacity - course.enrolledCount);

  const handleFillDemoCard = () => {
    setCardHolderName(user?.fullName || "Amal Silva");
    setCardNumber("4242 4242 4242 4242");
    setExpiry("12/28");
    setCvc("424");
    setFieldErrors({});
    setFormError(null);
  };

  const validate = (): Record<string, string> => {
    const errors: Record<string, string> = {};
    if (paymentMethod === "CARD") {
      if (!cardHolderName.trim()) {
        errors.cardHolderName = "Cardholder name is required.";
      }
      const digits = cardNumber.replace(/\D/g, "");
      if (digits.length !== 16) {
        errors.cardNumber = "Enter a valid 16-digit card number.";
      }
      if (!isExpiryValid(expiry)) {
        errors.expiry = "Enter a valid future expiry (MM/YY).";
      }
      if (!/^\d{3,4}$/.test(cvc.trim())) {
        errors.cvc = "Enter a 3 or 4 digit CVC.";
      }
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

    const payload: PayAndEnrollRequest = {
      courseId: course.id,
      studentId: null,
      paymentMethod,
      ...(paymentMethod === "CARD"
        ? {
            cardHolderName: cardHolderName.trim(),
            cardNumber: cardNumber.replace(/\D/g, ""),
          }
        : {}),
    };

    setSubmitting(true);
    try {
      const { data } = await api.post<PayAndEnrollResponse>(
        "/payments/pay-and-enroll",
        payload
      );
      setReceipt(data);
      toast.success(
        "Enrolled & Paid!",
        `${data.enrollment.courseCode} confirmed · Ref ${data.payment.transactionReference}`
      );
      onSuccess(data);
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

  const inputClass = (field: string) =>
    `mt-1 block w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 ${
      fieldErrors[field]
        ? "border-rose-300 focus:border-rose-400 focus:ring-rose-200"
        : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-100"
    }`;

  return (
    <Modal
      open={open}
      onClose={submitting ? () => undefined : onClose}
      title={receipt ? "Enrollment & Payment Receipt" : "Pay & Enroll in Course"}
      subtitle={
        receipt
          ? "Your tuition payment was processed and your seat is confirmed."
          : "Complete course fee checkout to instantly enroll."
      }
      maxWidthClass="max-w-xl"
      footer={
        receipt ? (
          <button
            type="button"
            onClick={onClose}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 sm:w-auto"
          >
            <CheckCircle2 className="h-4 w-4" />
            Done
          </button>
        ) : (
          <>
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="payment-enroll-form"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Processing…
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4" />
                  Pay {formatCurrency(course.fee)} &amp; Enroll
                </>
              )}
            </button>
          </>
        )
      }
    >
      {receipt ? (
        <div className="space-y-5">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h3 className="mt-3 font-display text-lg font-bold text-emerald-950">
              Enrollment Confirmed!
            </h3>
            <p className="mt-1 text-sm text-emerald-800">
              You are now enrolled in{" "}
              <strong className="font-semibold">
                {receipt.enrollment.courseCode} — {receipt.enrollment.courseTitle}
              </strong>
              .
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <Receipt className="h-4 w-4 text-indigo-600" />
                Payment Receipt
              </div>
              <PaymentStatusBadge status={receipt.payment.status} />
            </div>

            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-slate-500">Transaction Reference</dt>
                <dd className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-bold text-slate-900">
                  {receipt.payment.transactionReference}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-slate-500">Course</dt>
                <dd className="text-right font-semibold text-slate-900">
                  {receipt.enrollment.courseCode} · {receipt.enrollment.courseTitle}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-slate-500">Payment Method</dt>
                <dd className="font-medium text-slate-800">
                  {formatPaymentMethod(receipt.payment.paymentMethod)}
                  {receipt.payment.cardLast4 && (
                    <span className="ml-1.5 font-mono text-xs text-slate-500">
                      •••• {receipt.payment.cardLast4}
                    </span>
                  )}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-slate-500">Paid On</dt>
                <dd className="text-slate-700">
                  {formatDateTime(receipt.payment.paidAt)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-3">
                <dt className="font-semibold text-slate-900">Amount Paid</dt>
                <dd className="font-display text-xl font-bold text-emerald-700">
                  {formatCurrency(
                    receipt.payment.amount,
                    receipt.payment.currency
                  )}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      ) : (
        <form
          id="payment-enroll-form"
          onSubmit={handleSubmit}
          className="space-y-5"
          noValidate
        >
          {/* Course Summary Banner */}
          <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50/90 via-white to-slate-50 p-4">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-indigo-600 px-2.5 py-0.5 font-mono text-xs font-bold text-white">
                    {course.courseCode}
                  </span>
                  <span className="rounded-lg bg-white px-2 py-0.5 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">
                    {course.credits} credits
                  </span>
                </div>
                <h3 className="mt-2 font-display text-base font-bold text-slate-900">
                  {course.title}
                </h3>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <UserCheck className="h-3.5 w-3.5 text-slate-400" />
                    {course.instructorName}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                    {course.semester}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5 text-slate-400" />
                    {seatsLeft} {seatsLeft === 1 ? "seat" : "seats"} left
                  </span>
                </div>
              </div>

              <div className="shrink-0 rounded-xl border border-indigo-200/80 bg-white px-4 py-2.5 text-left shadow-sm sm:text-right">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Course Fee
                </span>
                <span className="font-display text-xl font-bold text-indigo-700">
                  {formatCurrency(course.fee)}
                </span>
              </div>
            </div>
          </div>

          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{formError}</span>
            </div>
          )}

          {/* Payment Method Selector */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Select Payment Method
            </p>
            <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {METHOD_OPTIONS.map((option) => {
                const Icon = option.icon;
                const selected = paymentMethod === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => {
                      setPaymentMethod(option.id);
                      setFieldErrors({});
                      setFormError(null);
                    }}
                    className={`flex flex-col items-start rounded-xl border p-3 text-left transition-all ${
                      selected
                        ? "border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600"
                        : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 ${
                        selected ? "text-indigo-600" : "text-slate-400"
                      }`}
                    />
                    <span
                      className={`mt-2 text-xs font-bold ${
                        selected ? "text-indigo-900" : "text-slate-800"
                      }`}
                    >
                      {option.label}
                    </span>
                    <span className="mt-0.5 text-[11px] text-slate-500">
                      {option.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Method Details */}
          {paymentMethod === "CARD" ? (
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                  <Lock className="h-3.5 w-3.5 text-emerald-600" />
                  <span>
                    Simulated payment gateway — no real card is charged.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleFillDemoCard}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Fill Demo Card
                </button>
              </div>

              <div>
                <label
                  htmlFor="pay-cardholder"
                  className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                >
                  Cardholder Name <span className="text-rose-500">*</span>
                </label>
                <input
                  id="pay-cardholder"
                  type="text"
                  autoComplete="cc-name"
                  placeholder="Amal Silva"
                  value={cardHolderName}
                  onChange={(e) => {
                    setCardHolderName(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, cardHolderName: "" }));
                  }}
                  className={inputClass("cardHolderName")}
                />
                {fieldErrors.cardHolderName && (
                  <p className="mt-1 text-xs text-rose-600">
                    {fieldErrors.cardHolderName}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="pay-card-number"
                  className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                >
                  Card Number <span className="text-rose-500">*</span>
                </label>
                <input
                  id="pay-card-number"
                  type="text"
                  inputMode="numeric"
                  autoComplete="cc-number"
                  placeholder="4242 4242 4242 4242"
                  maxLength={19}
                  value={cardNumber}
                  onChange={(e) => {
                    setCardNumber(formatCardNumberInput(e.target.value));
                    setFieldErrors((prev) => ({ ...prev, cardNumber: "" }));
                  }}
                  className={`${inputClass("cardNumber")} font-mono tracking-wider`}
                />
                {fieldErrors.cardNumber && (
                  <p className="mt-1 text-xs text-rose-600">
                    {fieldErrors.cardNumber}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="pay-expiry"
                    className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                  >
                    Expiry (MM/YY) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="pay-expiry"
                    type="text"
                    inputMode="numeric"
                    autoComplete="cc-exp"
                    placeholder="12/28"
                    maxLength={5}
                    value={expiry}
                    onChange={(e) => {
                      setExpiry(formatExpiryInput(e.target.value));
                      setFieldErrors((prev) => ({ ...prev, expiry: "" }));
                    }}
                    className={`${inputClass("expiry")} font-mono`}
                  />
                  {fieldErrors.expiry && (
                    <p className="mt-1 text-xs text-rose-600">
                      {fieldErrors.expiry}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="pay-cvc"
                    className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                  >
                    CVC <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="pay-cvc"
                    type="text"
                    inputMode="numeric"
                    autoComplete="cc-csc"
                    placeholder="424"
                    maxLength={4}
                    value={cvc}
                    onChange={(e) => {
                      setCvc(e.target.value.replace(/\D/g, "").slice(0, 4));
                      setFieldErrors((prev) => ({ ...prev, cvc: "" }));
                    }}
                    className={`${inputClass("cvc")} font-mono`}
                  />
                  {fieldErrors.cvc && (
                    <p className="mt-1 text-xs text-rose-600">
                      {fieldErrors.cvc}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-sm text-slate-600">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
                  {paymentMethod === "ONLINE_WALLET" ? (
                    <Wallet className="h-4 w-4" />
                  ) : (
                    <BookOpen className="h-4 w-4" />
                  )}
                </div>
                <div>
                  <p className="font-semibold text-slate-900">
                    {paymentMethod === "ONLINE_WALLET"
                      ? "Instant Online Wallet Checkout"
                      : "Simulated Bank Transfer Confirmation"}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    {paymentMethod === "ONLINE_WALLET"
                      ? "Click the button below to authorize this simulated digital wallet payment of "
                      : "Click the button below to record a simulated bank transfer of "}
                    <strong className="font-semibold text-slate-800">
                      {formatCurrency(course.fee)}
                    </strong>{" "}
                    and immediately confirm your seat in {course.courseCode}.
                  </p>
                </div>
              </div>
            </div>
          )}
        </form>
      )}
    </Modal>
  );
}
