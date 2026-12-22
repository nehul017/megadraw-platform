export function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(new Date(value)) + " UTC";
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(value));
}

/** "Today, 8:00 PM", "Tomorrow, 9:30 AM" or "Fri 26 Dec, 8:00 PM" in the viewer's time zone. */
export function friendlyDateTime(value: string, now = new Date()) {
  const date = new Date(value);
  const time = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(date);
  const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((dayStart(date) - dayStart(now)) / 86_400_000);
  const day =
    days === 0 ? "Today" :
    days === 1 ? "Tomorrow" :
    days === -1 ? "Yesterday" :
    new Intl.DateTimeFormat("en-GB", {
      weekday: "short", day: "numeric", month: "short",
      ...(date.getFullYear() !== now.getFullYear() && { year: "numeric" }),
    }).format(date);
  return `${day}, ${time}`;
}

export function formatNumber(value: number) {
  return new Intl.NumberFormat("en-GB").format(value);
}

export function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function occupancy(current: number, max: number) {
  if (max <= 0) {
    return 0;
  }
  return Math.min(100, Math.round((current / max) * 100));
}
