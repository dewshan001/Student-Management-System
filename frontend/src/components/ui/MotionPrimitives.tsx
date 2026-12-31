import React from "react";

export const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const SPRING_SNAPPY = {
  type: "spring" as const,
  stiffness: 420,
  damping: 32,
};

export function FadeUp({
  children,
  delay = 0,
  className = "",
  style,
  ...rest
}: React.HTMLAttributes<HTMLDivElement> & { delay?: number }) {
  const mergedStyle =
    delay > 0
      ? { animationDelay: `${Math.round(delay * 1000)}ms`, ...style }
      : style;

  return (
    <div
      className={`animate-reveal ${className}`.trim()}
      style={mergedStyle}
      {...rest}
    >
      {children}
    </div>
  );
}

export function StaggerContainer({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
  staggerDelay?: number;
}) {
  return <div className={className}>{children}</div>;
}

const DELAY_CLASSES = [
  "animate-reveal",
  "animate-reveal-delay-1",
  "animate-reveal-delay-2",
  "animate-reveal-delay-3",
];

export function StaggerItem({
  children,
  className = "",
  index = 0,
}: {
  children: React.ReactNode;
  className?: string;
  index?: number;
}) {
  const revealClass = DELAY_CLASSES[Math.min(index, DELAY_CLASSES.length - 1)];
  return <div className={`${revealClass} ${className}`.trim()}>{children}</div>;
}
