const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function pilotAllowlist(value: string | undefined): string[] {
  // Fail closed on invalid entries rather than partly accepting a malformed allowlist.
  const entries = (value ?? "")
    .split(",")
    .map((v) => v.trim().toLowerCase())
    .filter(Boolean);
  return entries.every((v) => UUID.test(v)) ? [...new Set(entries)] : [];
}

export function verifiedPilotIdentity(
  user: {
    id: string;
    email?: string | null;
    email_confirmed_at?: string | null;
    is_anonymous?: boolean;
  } | null,
  allowlist: string | undefined,
) {
  return Boolean(
    user &&
    !user.is_anonymous &&
    user.email &&
    user.email_confirmed_at &&
    pilotAllowlist(allowlist).includes(user.id.toLowerCase()),
  );
}
