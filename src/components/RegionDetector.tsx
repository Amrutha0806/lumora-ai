import { useEffect, useRef, useState } from "react";
import { localRegionFromResponse } from "@/lib/lumi-intelligence";

// Location is requested only after an explicit button press. Coordinates never go to Lumora's server.
export function RegionDetector({
  label,
  onDetected,
}: {
  label?: string;
  onDetected: (region: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  async function detect() {
    if (busy) return;
    if (!navigator.geolocation) {
      setMessage("Location isn't available here. Choose your region manually.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) =>
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: false,
          timeout: 10000,
          maximumAge: 0,
        }),
      );
      if (!active.current) return;
      const url = new URL("https://api.bigdatacloud.net/data/reverse-geocode-client");
      url.searchParams.set("latitude", String(position.coords.latitude));
      url.searchParams.set("longitude", String(position.coords.longitude));
      url.searchParams.set("localityLanguage", "en");
      const response = await fetch(url, {
        signal: AbortSignal.timeout(10000),
        referrerPolicy: "no-referrer",
      });
      if (!response.ok) throw new Error("Location lookup unavailable");
      const region = localRegionFromResponse(await response.json());
      if (!region) throw new Error("No locality found");
      if (active.current) {
        onDetected(region);
        setMessage("Region found. You can change it below.");
      }
    } catch {
      if (active.current) setMessage("Couldn't detect your region. Enter it manually instead.");
    } finally {
      if (active.current) setBusy(false);
    }
  }
  return (
    <div className="space-y-2 glass rounded-2xl p-3">
      <p className="text-xs text-muted-foreground">
        Optional: detection sends your device coordinates and IP to BigDataCloud to look up a
        region. Lumora keeps only the region name. You can type a region instead.
      </p>
      <button
        type="button"
        onClick={() => void detect()}
        disabled={busy}
        className="w-full rounded-xl py-2 text-sm font-semibold text-primary border border-primary/30 disabled:opacity-50"
      >
        {busy ? "Detecting region…" : label ? "Detect again" : "Detect my region"}
      </button>
      {message && (
        <p role="status" className="text-xs text-muted-foreground">
          {message}
        </p>
      )}
      <input
        aria-label="City or region"
        value={label ?? ""}
        disabled={busy}
        onChange={(e) => onDetected(e.target.value.slice(0, 80))}
        placeholder="Your city, state or region"
        maxLength={80}
        className="w-full glass rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-primary text-sm"
      />
    </div>
  );
}
