import { requireAuth } from "@/lib/require-auth";
import { createFileRoute, Outlet } from "@tanstack/react-router";
import { useOnline } from "@/hooks/use-online";
import { accountRequired } from "@/lib/supabase-config";
import { BottomNav } from "@/components/BottomNav";

export const Route = createFileRoute("/_app")({
  beforeLoad: requireAuth,
  component: AppShell,
});

function AppShell() {
  const online = useOnline();
  return (
    <div className="app-shell">
      <main
        id="app-scroll"
        data-scroll-restoration-id="app-scroll"
        className="app-content safe-top"
      >
        {!online && (
          <p
            role="status"
            className="mx-auto max-w-md px-5 pt-2 pb-1 text-xs text-muted-foreground"
          >
            Offline ·{" "}
            {accountRequired
              ? "Reconnect to verify your account and open other pages."
              : "Live services are unavailable. Your device progress stays here."}
          </p>
        )}
        <Outlet />
      </main>
      <BottomNav />
    </div>
  );
}
