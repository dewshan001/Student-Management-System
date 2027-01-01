"use client";

import React from "react";
import { AlertCircle, RefreshCw } from "lucide-react";

interface ErrorBannerProps {
  message: string;
  onRetry?: () => void;
  title?: string;
}

export function ErrorBanner({
  message,
  onRetry,
  title = "Unable to load data",
}: ErrorBannerProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-rose-200 bg-rose-50/70 p-4 text-rose-700 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-200 sm:flex-row sm:items-center"
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 rounded-lg bg-rose-100 p-1.5 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400">
          <AlertCircle className="h-4 w-4" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-rose-900 dark:text-rose-100">
            {title}
          </h3>
          <p className="mt-0.5 text-sm text-rose-700 dark:text-rose-200">
            {message}
          </p>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="btn-modern inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-700 shadow-sm transition-colors hover:bg-rose-50 dark:border-rose-500/40 dark:bg-slate-900/80 dark:text-rose-200 dark:hover:bg-rose-500/20"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      )}
    </div>
  );
}
