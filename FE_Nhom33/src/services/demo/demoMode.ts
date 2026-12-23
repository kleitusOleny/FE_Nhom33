export function isDemoMode(): boolean {
  if (!import.meta.env.DEV) return false;
  if (import.meta.env.VITE_DEMO_MODE === "1") return true;
  return new URLSearchParams(window.location.search).has("demo");
}