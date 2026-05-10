/**
 * @fileoverview Sync calendar events to the user's Google Calendar (primary).
 * Requires the user to be signed in with Google so the provider token is available.
 */

import "server-only";

import type { CalendarEvent, CreateEventRequest, EventDateTime } from "@schemas/calendar";
import { type IcsExportRequest, icsExportRequestSchema } from "@schemas/calendar";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/api/route-helpers";
import { GoogleTokenError } from "@/lib/calendar/auth";
import { createEvent, GoogleCalendarApiError } from "@/lib/calendar/google";
import { withApiGuards } from "@/lib/api/factory";

/** Ensure dateTime is a Date so createEvent can call .toISOString(). */
function normalizeDateTime(dt: EventDateTime): EventDateTime {
  const dateTime =
    dt.dateTime instanceof Date
      ? dt.dateTime
      : typeof dt.dateTime === "string"
        ? new Date(dt.dateTime)
        : undefined;
  return {
    ...dt,
    ...(dateTime !== undefined ? { dateTime } : {}),
  };
}

/** Returns true if the date/time has at least one of dateTime or date for Google API. */
function hasValidDateTime(dt: EventDateTime): boolean {
  return Boolean(
    (dt.dateTime instanceof Date || typeof dt.dateTime === "string") || (dt.date && dt.date.length > 0)
  );
}

function toCreateEventRequest(event: CalendarEvent): CreateEventRequest | null {
  const start = normalizeDateTime(event.start);
  const end = normalizeDateTime(event.end);
  if (!hasValidDateTime(start) || !hasValidDateTime(end)) {
    return null;
  }
  return {
    summary: event.summary,
    description: event.description,
    location: event.location,
    start,
    end,
    timeZone: event.start.timeZone ?? event.end.timeZone,
  };
}

export const POST = withApiGuards({
  auth: true,
  degradedMode:
    process.env.NODE_ENV === "development" ? "fail_open" : undefined,
  rateLimit: "calendar:google:sync",
  schema: icsExportRequestSchema,
  telemetry: "calendar.google.sync",
})(async (_req: NextRequest, _context, validated: IcsExportRequest): Promise<NextResponse> => {
  const { createServerLogger } = await import("@/lib/telemetry/logger");
  const log = createServerLogger("api.calendar.google.sync");

  try {
    // Ensure Google provider token exists (user must have signed in with Google)
    const { getGoogleProviderToken } = await import("@/lib/calendar/auth");
    await getGoogleProviderToken();
  } catch (error) {
    if (error instanceof GoogleTokenError) {
      return errorResponse({
        error: "google_token_required",
        reason: error.message,
        status: 403,
      });
    }
    throw error;
  }

  const events = validated.events;
  let synced = 0;

  for (const event of events) {
    const payload = toCreateEventRequest(event);
    if (!payload) {
      log.warn("Skipping event with invalid start/end date", { summary: event.summary });
      return errorResponse({
        error: "invalid_event",
        reason:
          `Event "${event.summary}" has no valid start or end date. Use date (YYYY-MM-DD) or dateTime (ISO).`,
        status: 400,
        extras: { synced },
      });
    }

    try {
      await createEvent(payload, "primary");
      synced += 1;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const isGoogleApiError = err instanceof GoogleCalendarApiError;
      const statusCode = isGoogleApiError ? err.statusCode : undefined;
      log.error("Failed to create event in Google Calendar", {
        summary: event.summary,
        error: message,
        statusCode,
        ...(process.env.NODE_ENV === "development" &&
          isGoogleApiError &&
          err.response != null && { response: err.response }),
      });

      const status =
        statusCode === 401 ? 401 : statusCode === 403 ? 403 : statusCode === 400 ? 400 : 502;
      const reason =
        statusCode === 403
          ? "Calendar access not granted. Please sign in with Google and allow calendar access."
          : statusCode === 401
            ? "Google sign-in expired. Please sign in again with Google."
            : statusCode === 400
              ? "Invalid event data sent to Google Calendar. Check dates and format."
              : "Failed to add some events to Google Calendar. Please try again.";

      return errorResponse({
        error: "calendar_sync_failed",
        reason,
        status,
        extras: { synced, ...(process.env.NODE_ENV === "development" && { detail: message }) },
      });
    }
  }

  return NextResponse.json({ synced }, { status: 200 });
});
