import React from "react";

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="liquid-glass-panel flex flex-col items-center justify-center rounded-2xl border border-dashed border-navy-900/15 px-6 py-12 text-center dark:border-white/15">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-50 text-navy-700 ring-1 ring-navy-200/80 dark:bg-navy-500/20 dark:text-gold-400 dark:ring-gold-400/25">
        {icon}
      </div>
      <h3 className="mt-4 font-serif text-lg font-semibold tracking-tight text-navy-800 dark:text-ivory-50">
        {title}
      </h3>
      <p className="mt-1 max-w-sm text-sm text-navy-800/65 dark:text-ivory-200/70">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
