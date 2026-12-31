export const releaseChannel = import.meta.env.VITE_LUMORA_RELEASE_CHANNEL ?? "";
export const isSampleRelease = releaseChannel === "demo" || releaseChannel === "beta";
export const isPrivatePilot = releaseChannel === "pilot";
