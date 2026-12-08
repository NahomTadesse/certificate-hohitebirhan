// Password rules shown live in the UI - the same as the backend (AuthenticationService.passwordProblem).
export const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/;
export const PHONE_PATTERN = /^\+?[0-9]{9,15}$/;

export const passwordRules = (pw: string, personal: string[]) => [
  { key: "len", label: "At least 8 characters", ok: pw.length >= 8 },
  { key: "upper", label: "An uppercase letter", ok: /[A-Z]/.test(pw) },
  { key: "lower", label: "A lowercase letter", ok: /[a-z]/.test(pw) },
  { key: "digit", label: "A number", ok: /[0-9]/.test(pw) },
  { key: "symbol", label: "A symbol (e.g. ! @ # $)", ok: /[^A-Za-z0-9\s]/.test(pw) },
  {
    key: "personal",
    label: "Not your name, email or phone",
    ok: !!pw && !personal.some((p) => p.length >= 4 && pw.toLowerCase().includes(p.toLowerCase())),
  },
];

/** Pulls the "message" out of an API error (JSON body or plain text). */
export const apiErrorMessage = (e: unknown): string | undefined => {
  const msg = (e as { message?: string })?.message;
  try {
    return JSON.parse(msg || "")?.message || msg;
  } catch {
    return msg;
  }
};
