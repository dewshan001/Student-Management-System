export type CalendarEventStatus = "past" | "today" | "upcoming";

export interface AcademicEventDefinition {
  id:
    | "registration-opens"
    | "classes-begin"
    | "add-drop-deadline"
    | "midterm-exams"
    | "final-grades-due";
  isoDate: string; // YYYY-MM-DD
  title: string;
  note: string;
}

export interface ComputedAcademicEvent extends AcademicEventDefinition {
  shortDate: string;
  fullDate: string;
  daysUntil: number;
  status: CalendarEventStatus;
  relativeLabel: string;
  isNext: boolean;
}

export interface TermStatusSummary {
  label: string;
  tone: "open" | "upcoming" | "closed";
}

export interface AcademicNotice {
  id: string;
  isoDate: string;
  formattedDate: string;
  category: "Registration" | "Academic" | "Administration";
  title: string;
  summary: string;
}

export interface AcademicScheduleSnapshot {
  academicYear: string;
  termName: string;
  termStatus: TermStatusSummary;
  nextEvent: ComputedAcademicEvent | null;
  events: ComputedAcademicEvent[];
  notices: AcademicNotice[];
}

export const ACADEMIC_TERM = {
  academicYear: "2026/27",
  termName: "Spring 2027",
} as const;

/**
 * Deterministic initial reference date for SSR hydration safety.
 * Synced to the user's real local calendar date on client mount.
 */
export const DEFAULT_REFERENCE_ISO = "2027-01-01";

const ACADEMIC_EVENTS: readonly AcademicEventDefinition[] = [
  {
    id: "registration-opens",
    isoDate: "2026-12-14",
    title: "Registration opens",
    note: "Course enrollment opens for returning and newly admitted students.",
  },
  {
    id: "classes-begin",
    isoDate: "2027-01-18",
    title: "Classes begin",
    note: "Spring semester lectures and lab sessions commence across faculties.",
  },
  {
    id: "add-drop-deadline",
    isoDate: "2027-02-05",
    title: "Add/Drop deadline",
    note: "Final day to adjust course enrollments without transcript notation.",
  },
  {
    id: "midterm-exams",
    isoDate: "2027-03-15",
    title: "Mid-term exams",
    note: "Mid-term assessments and instructor progress grade window.",
  },
  {
    id: "final-grades-due",
    isoDate: "2027-05-08",
    title: "Final grades due",
    note: "Instructors submit verified final course grades to the registrar.",
  },
] as const;

const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

function parseIsoParts(isoDate: string): { year: number; month: number; day: number } {
  const [y, m, d] = isoDate.split("-").map((part) => Number.parseInt(part, 10));
  return { year: y, month: m, day: d };
}

function toUtcEpochDay(isoDate: string): number {
  const { year, month, day } = parseIsoParts(isoDate);
  return Math.floor(Date.UTC(year, month - 1, day) / 86_400_000);
}

export function toLocalIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatShortIsoDate(isoDate: string): string {
  const { month, day } = parseIsoParts(isoDate);
  const monthLabel = MONTHS_SHORT[month - 1] ?? "";
  return `${monthLabel} ${String(day).padStart(2, "0")}`;
}

export function formatFullIsoDate(isoDate: string): string {
  const { year, month, day } = parseIsoParts(isoDate);
  const monthLabel = MONTHS_SHORT[month - 1] ?? "";
  return `${monthLabel} ${day}, ${year}`;
}

function formatRelativeLabel(daysUntil: number): string {
  if (daysUntil < 0) return "Completed";
  if (daysUntil === 0) return "Today";
  if (daysUntil === 1) return "Tomorrow";
  return `In ${daysUntil} days`;
}

export function getAcademicScheduleSnapshot(
  referenceIsoDate: string = DEFAULT_REFERENCE_ISO
): AcademicScheduleSnapshot {
  const todayDay = toUtcEpochDay(referenceIsoDate);

  let foundNext = false;
  const events: ComputedAcademicEvent[] = ACADEMIC_EVENTS.map((event) => {
    const eventDay = toUtcEpochDay(event.isoDate);
    const daysUntil = eventDay - todayDay;
    const status: CalendarEventStatus =
      daysUntil < 0 ? "past" : daysUntil === 0 ? "today" : "upcoming";
    const isNext = !foundNext && daysUntil >= 0;
    if (isNext) {
      foundNext = true;
    }

    return {
      ...event,
      shortDate: formatShortIsoDate(event.isoDate),
      fullDate: formatFullIsoDate(event.isoDate),
      daysUntil,
      status,
      relativeLabel: formatRelativeLabel(daysUntil),
      isNext,
    };
  });

  const nextEvent = events.find((event) => event.isNext) ?? null;

  const byId = new Map(events.map((event) => [event.id, event]));
  const registrationEvent = byId.get("registration-opens");
  const addDropEvent = byId.get("add-drop-deadline");
  const finalGradesEvent = byId.get("final-grades-due");

  let termStatus: TermStatusSummary;
  if (registrationEvent && registrationEvent.daysUntil > 0) {
    termStatus = { label: "Registration opens soon", tone: "upcoming" };
  } else if (addDropEvent && addDropEvent.daysUntil >= 0) {
    termStatus = { label: "Enrollment open", tone: "open" };
  } else if (finalGradesEvent && finalGradesEvent.daysUntil >= 0) {
    termStatus = { label: "Semester in session", tone: "open" };
  } else {
    termStatus = { label: "Term concluded", tone: "closed" };
  }

  const addDropDateLabel = addDropEvent ? addDropEvent.fullDate : "Feb 5, 2027";
  const classesDateLabel = byId.get("classes-begin")?.fullDate ?? "Jan 18, 2027";
  const midtermDateLabel = byId.get("midterm-exams")?.fullDate ?? "Mar 15, 2027";

  const notices: AcademicNotice[] = [
    {
      id: "spring-registration",
      isoDate: "2026-12-14",
      formattedDate: formatShortIsoDate("2026-12-14"),
      category: "Registration",
      title: `${ACADEMIC_TERM.termName} course enrollment is open`,
      summary: `Students may browse open courses, check live seat availability, and adjust schedules through the Add/Drop deadline on ${addDropDateLabel}.`,
    },
    {
      id: "faculty-roster-check",
      isoDate: "2026-12-22",
      formattedDate: formatShortIsoDate("2026-12-22"),
      category: "Academic",
      title: "Instructor roster verification and grading schedule",
      summary: `Faculty should review assigned course rosters before classes begin on ${classesDateLabel}. Mid-term assessments start ${midtermDateLabel}.`,
    },
    {
      id: "student-id-renewal",
      isoDate: "2026-12-29",
      formattedDate: formatShortIsoDate("2026-12-29"),
      category: "Administration",
      title: "Campus ID renewal and registrar office hours",
      summary:
        "Returning students needing a renewed campus ID or enrollment verification letter may visit the Registrar Desk Monday to Friday, 08:30–16:30.",
    },
  ];

  return {
    academicYear: ACADEMIC_TERM.academicYear,
    termName: ACADEMIC_TERM.termName,
    termStatus,
    nextEvent,
    events,
    notices,
  };
}
