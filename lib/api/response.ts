import { NextResponse } from "next/server";

export interface ApiSuccess<T> {
  ok: true;
  data: T;
  requestId: string;
  timestamp: string;
}

export interface ApiError {
  ok: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
  requestId: string;
  timestamp: string;
}

function makeRequestId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `req_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function apiOk<T>(
  data: T,
  options?: { status?: number; cacheSeconds?: number; headers?: HeadersInit }
) {
  const requestId = makeRequestId();
  const headers = new Headers(options?.headers);
  headers.set("X-Request-Id", requestId);

  if (options?.cacheSeconds && options.cacheSeconds > 0) {
    headers.set(
      "Cache-Control",
      `public, s-maxage=${options.cacheSeconds}, stale-while-revalidate=${options.cacheSeconds * 3}`
    );
  } else {
    headers.set("Cache-Control", "no-store");
  }

  return NextResponse.json<ApiSuccess<T>>(
    {
      ok: true,
      data,
      requestId,
      timestamp: new Date().toISOString(),
    },
    { status: options?.status ?? 200, headers }
  );
}

export function apiError(
  code: string,
  message: string,
  status = 400,
  details?: unknown,
  headers?: HeadersInit
) {
  const requestId = makeRequestId();
  const resHeaders = new Headers(headers);
  resHeaders.set("X-Request-Id", requestId);
  resHeaders.set("Cache-Control", "no-store");

  return NextResponse.json<ApiError>(
    {
      ok: false,
      error: { code, message, ...(details !== undefined ? { details } : {}) },
      requestId,
      timestamp: new Date().toISOString(),
    },
    { status, headers: resHeaders }
  );
}
