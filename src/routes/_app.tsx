import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { BottomNav } from "@/components/BottomNav";

export const Route = createFileRoute("/_app")({
  component: AppShell,
});

function AppShell() {
  return (
    <div className="min-h-dvh">
      <main className="pb-28 safe-top">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  );
}
