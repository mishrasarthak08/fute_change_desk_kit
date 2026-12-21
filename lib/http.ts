// Shared error handling for every API route.
//
// Services throw HttpError(status, code, message). Route handlers wrap their body in
// `handle()`, which turns any error into JSON `{ error, message }` with the right status.
// Unknown errors become a 500 with a generic message; the stack trace is only logged
// on the server, never sent to the browser.
import { NextResponse } from "next/server";
import { ZodError, z } from "zod";

export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

export const unauthorized = () => new HttpError(401, "UNAUTHORIZED", "Please log in.");
export const forbidden = (message = "Your role is not allowed to do this.") =>
  new HttpError(403, "FORBIDDEN", message);
// Used for "does not exist" AND "belongs to another organisation", so the two look the same.
export const notFound = (what = "Resource") => new HttpError(404, "NOT_FOUND", `${what} not found.`);
export const badRequest = (message: string) => new HttpError(400, "BAD_REQUEST", message);
export const conflict = (message: string) => new HttpError(409, "CONFLICT", message);

export function errorResponse(error: unknown) {
  if (error instanceof HttpError) {
    return NextResponse.json({ error: error.code, message: error.message }, { status: error.status });
  }
  if (error instanceof ZodError) {
    return NextResponse.json(
      { error: "BAD_REQUEST", message: z.prettifyError(error) },
      { status: 400 },
    );
  }
  console.error(error);
  return NextResponse.json(
    { error: "INTERNAL", message: "Something went wrong. Please try again." },
    { status: 500 },
  );
}

/** Runs a route handler body and converts thrown errors into JSON responses. */
export async function handle(fn: () => Promise<Response>) {
  try {
    return await fn();
  } catch (error) {
    return errorResponse(error);
  }
}
