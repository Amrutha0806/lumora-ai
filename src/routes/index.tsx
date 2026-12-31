import { requireAuth } from "@/lib/require-auth";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useLumora } from "@/lib/lumora-store";
import { Lumi } from "@/components/Lumi";

export const Route = createFileRoute("/")({
  beforeLoad: requireAuth,
  component: Index,
});

function Index() {
  const { prefs, hydrated } = useLumora();
  const navigate = useNavigate();

  useEffect(() => {
    if (!hydrated) return;
    const t = setTimeout(() => {
      navigate({ to: prefs.onboarded ? "/today" : "/onboarding" });
    }, 700);
    return () => clearTimeout(t);
  }, [prefs.onboarded, hydrated, navigate]);

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center gap-6">
      <Lumi size={140} />
      <div className="text-center">
        <h1 className="text-3xl font-semibold">Lumora ✨</h1>
        <p className="text-sm text-muted-foreground mt-1">a calm place where curiosity grows</p>
      </div>
    </div>
  );
}
