import { useEffect, useState } from "react";

type InstallPrompt = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

function standalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    !!(navigator as Navigator & { standalone?: boolean }).standalone
  );
}

export function InstallLumora() {
  const [installed, setInstalled] = useState(false);
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setInstalled(standalone());
    // Root listener captures the event even before settings is opened.
    setPrompt(window.lumoraInstallPrompt ?? null);
    function onPrompt(event: Event) {
      setPrompt((event as CustomEvent<InstallPrompt>).detail);
    }
    function onInstalled() {
      setInstalled(true);
      setPrompt(null);
    }
    window.addEventListener("lumora-install-ready", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("lumora-install-ready", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function install() {
    if (!prompt || busy) return;
    setBusy(true);
    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      setMessage(
        choice.outcome === "accepted"
          ? "Installation accepted."
          : "You can install whenever you're ready.",
      );
    } catch {
      setMessage("Use your browser's Add to Home screen or Install app option.");
    } finally {
      setPrompt(null);
      window.lumoraInstallPrompt = undefined;
      setBusy(false);
    }
  }
  return (
    <div>
      {installed ? (
        <p className="text-sm">Lumora is open in app mode ✨</p>
      ) : (
        <>
          <p className="text-sm text-muted-foreground mb-2">
            Open Lumora from your phone’s home screen, without searching for the website.
          </p>
          {prompt ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => void install()}
              className="w-full rounded-2xl grad-primary text-primary-foreground font-semibold px-4 py-2 disabled:opacity-50"
            >
              Install Lumora
            </button>
          ) : (
            <p className="text-xs">
              In your browser menu, choose Install app or Add to Home screen (if available).
            </p>
          )}
          {message && (
            <p role="status" className="text-xs mt-2">
              {message}
            </p>
          )}
        </>
      )}
    </div>
  );
}
declare global {
  interface Window {
    lumoraInstallPrompt?: InstallPrompt;
  }
}
