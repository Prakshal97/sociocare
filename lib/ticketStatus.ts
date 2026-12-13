// Single source of truth for how a ticket's status is labeled/colored across
// the app. "CHECKED_IN" is shown as "In consultation" — the DB enum isn't
// renamed (no migration needed), only the display text.

export type TicketStatus = "WAITING" | "CHECKED_IN" | "COMPLETED" | "NO_SHOW";

export const STATUS_LABELS: Record<TicketStatus, string> = {
  WAITING: "Waiting",
  CHECKED_IN: "In consultation",
  COMPLETED: "Completed",
  NO_SHOW: "No-show",
};

export const STATUS_STYLES: Record<TicketStatus, string> = {
  WAITING: "bg-amber-100 text-amber-800",
  CHECKED_IN: "bg-green-100 text-green-700",
  COMPLETED: "bg-blue-100 text-blue-700",
  NO_SHOW: "bg-red-100 text-red-700",
};
