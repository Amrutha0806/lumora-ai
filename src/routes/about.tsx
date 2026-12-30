import { createFileRoute, Link } from "@tanstack/react-router";
import { Lumi } from "@/components/Lumi";
import { accountRequired } from "@/lib/supabase-config";
import { isSampleRelease } from "@/lib/release-channel";

export const Route = createFileRoute("/about")({
  head: () => ({ meta: [{ title: "About & privacy | Lumora" }] }),
  component: About,
});

function About() {
  return (
    <main className="max-w-md mx-auto min-h-dvh px-5 pt-8 pb-16 space-y-4">
      <Link to="/" className="inline-block text-sm text-primary">
        ← Back to Lumora
      </Link>
      <div className="flex items-center gap-3">
        <Lumi size={64} />
        <div>
          <h1 className="text-2xl font-semibold">About &amp; privacy</h1>
          <p className="text-sm text-muted-foreground">A gentle space for curiosity.</p>
        </div>
      </div>
      <section className="glass rounded-3xl p-5 space-y-2">
        <h2 className="font-semibold">Learning with Lumi</h2>
        <p className="text-sm text-muted-foreground">
          Lumora turns small discoveries into reading cards and a personal knowledge garden.
          {isSampleRelease
            ? " This preview uses educational sample cards and local explanations, not current headlines or live AI."
            : " Sample cards are illustrative; live stories show their original source and publication date. AI explanations can be incomplete or mistaken."}{" "}
          Garden growth measures engagement, not mastery.
        </p>
      </section>
      <section className="glass rounded-3xl p-5 space-y-2">
        <h2 className="font-semibold">Your device and account</h2>
        <p className="text-sm text-muted-foreground">
          Preferences, reading history and saved cards are stored on this browser. Local storage is
          not encrypted by Lumora.
          {accountRequired
            ? " Supabase handles email authentication and stores private backups only when you choose to back up. Restoring is explicit. Signing out does not delete your local or cloud backup."
            : " No account or cloud backup is required in this demo; progress does not automatically move between devices."}
        </p>
        <p className="text-sm text-muted-foreground">
          Reset Lumora in Me to reset local learning progress. To remove local data and notification
          permission, use your browser’s site settings.
          {accountRequired
            ? " Account and cloud-backup deletion are not self-service in this preview; contact the person who invited you before sharing personal data."
            : ""}
        </p>
      </section>
      <section className="glass rounded-3xl p-5 space-y-2">
        <h2 className="font-semibold">Location, reminders and providers</h2>
        <p className="text-sm text-muted-foreground">
          Location is optional. If you explicitly request automatic detection, coordinates and your
          IP go to BigDataCloud to look up a region. Use the manual or global setting to avoid that
          request. Lumora keeps the region label.
        </p>
        <p className="text-sm text-muted-foreground">
          Reminders are optional, device-specific and off until enabled. Notification permission can
          be withdrawn in browser settings.
          {isSampleRelease
            ? " Closed-app push delivery is not enabled in this release."
            : " Background reminders require an approved, separately configured pilot."}
        </p>
        <p className="text-sm text-muted-foreground">
          The host and external font service may process ordinary connection metadata.
          {isSampleRelease
            ? " GNews and Gemini calls are disabled in this release."
            : " In authorized live developer testing, GNews and Gemini process requests; do not enter private details in AI chat."}
        </p>
      </section>
      <p className="text-xs text-muted-foreground text-center">
        Lumora is an early learning project, not a substitute for original reporting.
      </p>
    </main>
  );
}
