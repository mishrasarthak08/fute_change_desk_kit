// Helpers for server-rendered pages.
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { normalise, NOT_STATED } from "@/lib/ai/rule-parser";
import { HttpError } from "@/lib/http";

/** Runs a service call; a 404 HttpError shows the not-found page instead of crashing. */
export async function orNotFound<T>(promise: Promise<T>): Promise<T> {
  try {
    return await promise;
  } catch (error) {
    if (error instanceof HttpError && error.status === 404) notFound();
    throw error;
  }
}

export function formatDate(date: Date) {
  return date.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }) + " UTC";
}

// ---- Read-only display helpers for the UI (no data access, no business rules) ----

export function formatDay(date: Date) {
  return date.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

export function formatShortDate(date: Date) {
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
}

export function formatTime(date: Date) {
  return date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) + " UTC";
}

/** "just now", "5 min ago", "3 h ago", "2 days ago", then the date. */
export function relativeTime(date: Date, now = new Date()) {
  const minutes = Math.round((now.getTime() - date.getTime()) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days} ${days === 1 ? "day" : "days"} ago`;
  return formatShortDate(date);
}

/** Groups items by UTC calendar day, keeping their order. */
export function groupByDay<T>(items: T[], dateOf: (item: T) => Date) {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const key = formatDay(dateOf(item));
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return [...groups];
}

/**
 * "Unread" alerts are the ones newer than the last time this browser opened /alerts.
 * The time is kept in a cookie per user (a UI preference, not data: there is no read/unread
 * table in use, see README "Known limitations").
 */
export const alertsSeenCookie = (userId: string) => `cd_alerts_seen_${userId}`;

export async function alertsSeenAt(userId: string): Promise<Date> {
  const value = (await cookies()).get(alertsSeenCookie(userId))?.value;
  const date = value ? new Date(value) : new Date(0);
  return Number.isNaN(date.getTime()) ? new Date(0) : date;
}

/**
 * The trust panel's checks for one change, recomputed for display from the stored quotes and
 * the two document texts. Same comparison as lib/ai/verify.ts (normalised, case-insensitive);
 * it changes nothing in the database.
 */
export function trustChecks(
  change: { oldValue: string; newValue: string; evidenceOld: string; evidenceNew: string },
  oldText: string,
  newText: string,
) {
  const found = (quote: string, text: string, value: string) =>
    value === NOT_STATED || (normalise(quote).length > 0 && normalise(text).includes(normalise(quote)));
  const valueIn = (quote: string, value: string) => value === NOT_STATED || normalise(quote).includes(normalise(value));
  return {
    quoteInOld: found(change.evidenceOld, oldText, change.oldValue),
    quoteInNew: found(change.evidenceNew, newText, change.newValue),
    valueInQuote: valueIn(change.evidenceOld, change.oldValue) && valueIn(change.evidenceNew, change.newValue),
  };
}
