import { NextResponse } from "next/server";

export const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Source",
};

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json(data, { status, headers: CORS_HEADERS });
}

export function jsonError(message: string, status = 400, details?: unknown) {
  return NextResponse.json(
    { error: message, ...(details ? { details } : {}) },
    { status, headers: CORS_HEADERS }
  );
}

export function corsOptions() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

/** Short edge-cache for public read-only endpoints (menu/store/branches). */
export function jsonCached<T>(data: T, sMaxAge = 20, swr = 120) {
  return NextResponse.json(data, {
    status: 200,
    headers: {
      ...CORS_HEADERS,
      "Cache-Control": `public, max-age=5, s-maxage=${sMaxAge}, stale-while-revalidate=${swr}`,
    },
  });
}
