import "server-only";
import { NextResponse } from "next/server";
import { PaymentError } from "@railor/core";
import { ZodError } from "zod";
import { ApiError, authenticate, rateLimitHeaders, recordUsage, type ApiContext, type PublicApiContext } from "./api-auth";

type Handler<C, P> = (context: C, request: Request, params: P) => Promise<{ status?: number; body: unknown; headers?: Record<string, string> }>;

/**
 * One wrapper for /v1 handlers: bearer auth, the tier's speed limits, usage
 * records, rate-limit headers on every answer, and a single error shape
 * (`{ object: "error", error: { code, message } }`) whatever failed — auth,
 * validation, or a payment rule. `anonymous: true` serves public data to a
 * caller with no key, at the "No key" tier.
 */
export function v1Route<P extends Record<string, string> = Record<string, string>>(endpoint: string, method: string, handler: Handler<PublicApiContext, P>, options: { anonymous: true }): (request: Request, extra: { params: Promise<P> }) => Promise<NextResponse>;
export function v1Route<P extends Record<string, string> = Record<string, string>>(endpoint: string, method: string, handler: Handler<ApiContext, P>, options?: { anonymous?: false }): (request: Request, extra: { params: Promise<P> }) => Promise<NextResponse>;
export function v1Route<P extends Record<string, string> = Record<string, string>>(
  endpoint: string,
  method: string,
  handler: Handler<ApiContext, P> | Handler<PublicApiContext, P>,
  options: { anonymous?: boolean } = {},
) {
  // Next always passes the route context (params is {} on static routes); typed as required so its route-type check passes.
  return async (request: Request, extra: { params: Promise<P> }) => {
    const started = Date.now();
    let context: PublicApiContext | null = null;
    async function record(status: number) {
      try { await recordUsage(context, endpoint, method, status, Date.now() - started); }
      catch (error) {
        // A metrics outage must not obscure an operation that already completed.
        console.error(JSON.stringify({ event: "api_usage_failed", endpoint, requestId: context?.requestId, errorType: error instanceof Error ? error.name : "UnknownError" }));
      }
    }
    try {
      context = options.anonymous ? await authenticate(request, { anonymous: true }) : await authenticate(request);
      const params = ((await extra?.params) ?? {}) as P;
      const { status = 200, body, headers } = await (handler as Handler<PublicApiContext, P>)(context, request, params);
      await record(status);
      return NextResponse.json(typeof body === "object" && body !== null ? { request_id: context.requestId, ...body } : body,
        { status, headers: { ...rateLimitHeaders(context.allowance), ...headers } });
    } catch (error) {
      const { status, code, message, fields, headers } =
        error instanceof ApiError
          ? { status: error.status, code: error.code, message: error.message, fields: undefined, headers: error.headers }
          : error instanceof PaymentError
            ? { status: error.status, code: error.code, message: error.message, fields: undefined, headers: undefined }
            : error instanceof ZodError
              ? { status: 400, code: "invalid_request", message: error.issues[0]?.message ?? "Invalid request.", fields: Object.fromEntries(error.issues.map((i) => [i.path.join("."), i.message])), headers: undefined }
              : { status: 500, code: "internal_error", message: "Railor could not complete this request. Check its status before retrying.", fields: undefined, headers: undefined };
      if (status === 500) console.error(JSON.stringify({ event: "api_request_failed", endpoint, requestId: context?.requestId, errorType: error instanceof Error ? error.name : "UnknownError" }));
      await record(status);
      return NextResponse.json({ object: "error", request_id: context?.requestId, error: { code, message, ...(fields ? { fields } : {}) } },
        { status, headers: headers ?? rateLimitHeaders(context?.allowance) });
    }
  };
}

export async function jsonBody(request: Request): Promise<Record<string, unknown>> {
  try {
    const body = await request.json();
    return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : {};
  } catch {
    throw new ApiError(400, "invalid_json", "Send a JSON object body.");
  }
}

const camel = (key: string) => key.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());

/** Top-level snake_case → camelCase (nested objects like `intent` are normalized by their own schema). */
export function camelTop(body: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(body).map(([k, v]) => [camel(k), v]));
}

/** A JSON answer for routes that call `authenticate` themselves: adds the rate-limit headers, and a 429's Retry-After. */
export function apiJson(context: PublicApiContext | null, body: unknown, init: { status?: number } = {}, error?: unknown) {
  const headers = error instanceof ApiError && error.headers ? error.headers : rateLimitHeaders(context?.allowance);
  return NextResponse.json(body, { ...init, headers });
}
