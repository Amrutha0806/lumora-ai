// Normalize before building a query key; equivalent preferences share one feed.
export function normalizeFeedRegion(mode: string, label?: string) {
  return mode === "global"
    ? ""
    : (label ?? "")
        .replace(/[^\p{L}\p{M}\p{N}\s,.-]/gu, "")
        .trim()
        .slice(0, 80);
}

// Prevent provisional global or intermediate typed regions from using provider quota.
export function feedReady(
  hydrated: boolean,
  onboarded: boolean,
  online: boolean,
  day: string,
  settledRegion: string | null,
  desiredRegion: string,
) {
  return (
    hydrated &&
    onboarded &&
    online &&
    !!day &&
    settledRegion !== null &&
    settledRegion === desiredRegion
  );
}
