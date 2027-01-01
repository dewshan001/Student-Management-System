export const CAMPUS_IMAGES = {
  hero: "/images/campus-hero.jpg",
  seminar: "/images/campus-seminar.jpg",
  courtyard: "/images/campus-courtyard.jpg",
  studentMale: "/images/student-male.jpg",
  studentFemale: "/images/student-female.jpg",
  faculty: "/images/faculty-portrait.jpg",
} as const;

const FEMALE_STUDENT_NAMES = new Set([
  "aisha",
  "dilini",
  "hasini",
  "nethmi",
  "sarah",
  "emma",
  "priya",
  "nisha",
  "kavindi",
  "sanduni",
  "rashmi",
]);

const MALE_STUDENT_NAMES = new Set([
  "amal",
  "shehan",
  "tharindu",
  "kasun",
  "nuwan",
  "ruwan",
  "dineth",
  "kavindu",
  "chamara",
  "john",
  "alex",
]);

const FACULTY_TITLE_PATTERN = /^(dr|prof)\.?\s+/i;

function extractTokens(emailLocal: string, firstName: string): string[] {
  const tokens: string[] = [];
  if (firstName) {
    tokens.push(firstName);
  }
  if (emailLocal) {
    for (const part of emailLocal.split(/[._+\-\d]+/)) {
      if (part) tokens.push(part);
    }
  }
  return tokens;
}

function stableHash(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function getPortraitForPerson(input: {
  email?: string | null;
  name?: string | null;
  role?: string | null;
}): string | null {
  const role = input.role?.trim().toUpperCase() ?? "";
  const email = input.email?.trim().toLowerCase() ?? "";
  const name = input.name?.trim() ?? "";
  const nameLower = name.toLowerCase();
  const firstName = nameLower.split(/\s+/)[0] ?? "";
  const emailLocal = email.includes("@") ? email.split("@")[0] ?? "" : "";

  // Admins always render a crisp initials badge
  if (role === "ADMIN" || email === "admin@sms.edu") {
    return null;
  }

  // Faculty / instructors (checked before student name lists so titles like
  // "Prof. Sanduni ..." or "Dr. Ruwan ..." resolve to the faculty portrait)
  if (
    role === "INSTRUCTOR" ||
    email.includes("instructor") ||
    FACULTY_TITLE_PATTERN.test(name)
  ) {
    return CAMPUS_IMAGES.faculty;
  }

  const tokens = extractTokens(emailLocal, firstName);

  // Female seeded students
  if (tokens.some((token) => FEMALE_STUDENT_NAMES.has(token))) {
    return CAMPUS_IMAGES.studentFemale;
  }

  // Male seeded students & demo student account
  if (
    email === "student@sms.edu" ||
    tokens.some((token) => MALE_STUDENT_NAMES.has(token))
  ) {
    return CAMPUS_IMAGES.studentMale;
  }

  // Deterministic fallback ONLY for seeded campus student domains
  const isSeededDomain =
    email.endsWith("@student.edu") || email.endsWith("@sms.edu");
  if (isSeededDomain && (role === "STUDENT" || email.endsWith("@student.edu"))) {
    const seedKey = email || nameLower;
    return stableHash(seedKey) % 2 === 0
      ? CAMPUS_IMAGES.studentMale
      : CAMPUS_IMAGES.studentFemale;
  }

  // Arbitrary custom names and newly created non-seeded users get crisp initials
  return null;
}
