export function trackEvent(name: string, params: Record<string, string | number | boolean> = {}) {
  if (typeof window === "undefined") return;
  const w = window as Window & {
    gtag?: (type: string, event: string, params: Record<string, string | number | boolean>) => void;
    clarity?: (type: string, event: string) => void;
  };
  w.gtag?.("event", name, params);
  w.clarity?.("event", name);
}
