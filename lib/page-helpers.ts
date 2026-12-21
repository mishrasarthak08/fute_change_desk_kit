// Helpers for server-rendered pages.
import { notFound } from "next/navigation";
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
