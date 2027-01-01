"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
  onPageChange: (nextPage: number) => void;
  bordered?: boolean;
}

export function Pagination({
  page,
  size,
  totalElements,
  totalPages,
  first,
  last,
  onPageChange,
  bordered = true,
}: PaginationProps) {
  if (totalElements === 0) return null;

  const start = page * size + 1;
  const end = Math.min((page + 1) * size, totalElements);

  const visiblePages: number[] = [];
  const maxButtons = 5;
  let begin = Math.max(0, page - Math.floor(maxButtons / 2));
  const finish = Math.min(totalPages - 1, begin + maxButtons - 1);
  if (finish - begin + 1 < maxButtons) {
    begin = Math.max(0, finish - maxButtons + 1);
  }
  for (let i = begin; i <= finish; i += 1) {
    visiblePages.push(i);
  }

  return (
    <div
      className={`flex flex-col items-center justify-between gap-3 px-5 py-3.5 sm:flex-row ${
        bordered ? "border-t border-navy-900/10 dark:border-white/10" : ""
      }`}
    >
      <p className="text-xs text-navy-800/65 dark:text-ivory-200/70">
        Showing{" "}
        <span className="font-semibold text-navy-800 dark:text-ivory-50">
          {start}
        </span>{" "}
        to{" "}
        <span className="font-semibold text-navy-800 dark:text-ivory-50">
          {end}
        </span>{" "}
        of{" "}
        <span className="font-semibold text-navy-800 dark:text-ivory-50">
          {totalElements}
        </span>{" "}
        results
      </p>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={first || page <= 0}
          aria-label="Previous page"
          className="btn-modern inline-flex items-center gap-1 rounded-lg border border-navy-900/10 bg-ivory-50/90 px-2.5 py-1.5 text-xs font-medium text-navy-800 transition-colors hover:border-navy-900/20 hover:bg-ivory-100 disabled:cursor-not-allowed disabled:opacity-45 dark:border-white/10 dark:bg-navy-900/75 dark:text-ivory-100 dark:hover:border-white/20 dark:hover:bg-navy-800"
        >
          <ChevronLeft className="h-4 w-4" />
          Prev
        </button>

        <div className="hidden items-center gap-1 sm:flex">
          {visiblePages.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              aria-current={p === page ? "page" : undefined}
              className={`btn-modern min-w-[32px] rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                p === page
                  ? "bg-navy-800 text-ivory-50 shadow-sm dark:bg-navy-500 dark:text-ivory-50"
                  : "border border-navy-900/10 bg-ivory-50/90 text-navy-800 hover:border-navy-900/20 hover:bg-ivory-100 dark:border-white/10 dark:bg-navy-900/75 dark:text-ivory-100 dark:hover:border-white/20 dark:hover:bg-navy-800"
              }`}
            >
              {p + 1}
            </button>
          ))}
        </div>

        <span className="px-2 text-xs font-medium text-navy-800/75 dark:text-ivory-200 sm:hidden">
          {page + 1} / {Math.max(1, totalPages)}
        </span>

        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={last || page + 1 >= totalPages}
          aria-label="Next page"
          className="btn-modern inline-flex items-center gap-1 rounded-lg border border-navy-900/10 bg-ivory-50/90 px-2.5 py-1.5 text-xs font-medium text-navy-800 transition-colors hover:border-navy-900/20 hover:bg-ivory-100 disabled:cursor-not-allowed disabled:opacity-45 dark:border-white/10 dark:bg-navy-900/75 dark:text-ivory-100 dark:hover:border-white/20 dark:hover:bg-navy-800"
        >
          Next
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
