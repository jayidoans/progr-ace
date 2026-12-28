/**
 * Login and registration read their feedback from the URL, which anyone can
 * write. Only these sentences are displayed; add new ones here.
 */
const KNOWN_FEEDBACK = new Set([
  "Enter a valid email address.",
  "Enter your password.",
  "Name must contain at least 2 characters.",
  "Name must contain at most 100 characters.",
  "Password must contain at least 8 characters.",
  "Password must contain at most 72 characters.",
  "Passwords do not match.",
  "Invalid email or password.",
  "We couldn't create your account. Check your details and try again.",
  "Check your email to confirm your account.",
  "Registration is unavailable in the demonstration environment.",
  "Your session expired after 1 hour of inactivity.",
  "The authentication link is invalid or has expired.",
]);

export function authFeedback(value: string | undefined, kind: "error" | "message") {
  if (!value) return null;
  if (KNOWN_FEEDBACK.has(value)) return value;
  return kind === "error" ? "Something went wrong. Please try again." : null;
}
