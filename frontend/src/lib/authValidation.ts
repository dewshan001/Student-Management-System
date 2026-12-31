export interface PasswordChecks {
  minLength: boolean;
  hasUpper: boolean;
  hasLower: boolean;
  hasNumber: boolean;
  hasSpecial: boolean;
}

export interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4;
  label: "Too Weak" | "Weak" | "Fair" | "Good" | "Strong";
  checks: PasswordChecks;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const FULL_NAME_PATTERN = /^[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ\s.'-]*$/;
const LETTER_PATTERN = /[A-Za-zÀ-ÖØ-öø-ÿ]/g;

export function validateEmailField(email: string): string | null {
  const trimmed = email.trim();

  if (!trimmed) {
    return "Email address is required.";
  }

  if (trimmed.length > 160) {
    return "Email address must be 160 characters or fewer.";
  }

  if (/\s/.test(trimmed)) {
    return "Email address cannot contain spaces.";
  }

  if (
    trimmed.includes("..") ||
    trimmed.startsWith(".") ||
    trimmed.endsWith(".") ||
    trimmed.includes(".@") ||
    trimmed.includes("@.")
  ) {
    return "Enter a valid email address without consecutive or misplaced dots.";
  }

  if (!EMAIL_PATTERN.test(trimmed)) {
    return "Enter a valid university or personal email address (e.g., name@sms.edu).";
  }

  return null;
}

export function validateLoginPassword(password: string): string | null {
  if (!password) {
    return "Password is required.";
  }

  if (password.length < 6) {
    return "Password must be at least 6 characters.";
  }

  if (password.length > 100) {
    return "Password must be 100 characters or fewer.";
  }

  return null;
}

export function validateFullNameField(fullName: string): string | null {
  const trimmed = fullName.trim();

  if (!trimmed) {
    return "Full name is required.";
  }

  if (trimmed.length < 2) {
    return "Full name must be at least 2 characters.";
  }

  if (trimmed.length > 120) {
    return "Full name must be 120 characters or fewer.";
  }

  if (!FULL_NAME_PATTERN.test(trimmed)) {
    return "Full name must start with a letter and only use letters, spaces, periods, hyphens, or apostrophes.";
  }

  const letters = trimmed.match(LETTER_PATTERN);
  if (!letters || letters.length < 2) {
    return "Full name must contain at least 2 letters.";
  }

  return null;
}

export function evaluatePasswordStrength(password: string): PasswordStrength {
  const checks: PasswordChecks = {
    minLength: password.length >= 8,
    hasUpper: /[A-Z]/.test(password),
    hasLower: /[a-z]/.test(password),
    hasNumber: /\d/.test(password),
    hasSpecial: /[^A-Za-z0-9\s]/.test(password),
  };

  if (!password) {
    return { score: 0, label: "Too Weak", checks };
  }

  const passedCount = Object.values(checks).filter(Boolean).length;

  if (!checks.minLength) {
    if (passedCount <= 1) {
      return { score: 0, label: "Too Weak", checks };
    }
    return { score: 1, label: "Weak", checks };
  }

  if (passedCount <= 2) {
    return { score: 1, label: "Weak", checks };
  }

  if (passedCount === 3) {
    return { score: 2, label: "Fair", checks };
  }

  if (passedCount === 4) {
    return { score: 3, label: "Good", checks };
  }

  return { score: 4, label: "Strong", checks };
}

function formatMissingRequirements(items: string[]): string {
  if (items.length === 1) {
    return items[0];
  }
  if (items.length === 2) {
    return `${items[0]} and ${items[1]}`;
  }
  return `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;
}

export function validateRegisterPassword(password: string): string | null {
  if (!password) {
    return "Password is required.";
  }

  if (password.length > 100) {
    return "Password must be 100 characters or fewer.";
  }

  if (password.trim() !== password) {
    return "Password cannot start or end with a space.";
  }

  const { checks } = evaluatePasswordStrength(password);
  const missing: string[] = [];

  if (!checks.minLength) missing.push("at least 8 characters");
  if (!checks.hasUpper) missing.push("an uppercase letter");
  if (!checks.hasLower) missing.push("a lowercase letter");
  if (!checks.hasNumber) missing.push("a number");
  if (!checks.hasSpecial) missing.push("a special character");

  if (missing.length > 0) {
    return `Password must include ${formatMissingRequirements(missing)}.`;
  }

  return null;
}

export function validateConfirmPassword(
  password: string,
  confirmPassword: string
): string | null {
  if (!confirmPassword) {
    return "Please confirm your password.";
  }

  if (confirmPassword !== password) {
    return "Passwords do not match.";
  }

  return null;
}
