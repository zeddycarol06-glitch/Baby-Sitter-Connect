import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import type { ApiErrorBody } from "@/types";

export class HttpError extends Error {
  readonly status: number;
  readonly fieldErrors?: Record<string, string[]>;

  constructor(message: string, status = 400, fieldErrors?: Record<string, string[]>) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export function jsonError(
  message: string,
  status = 400,
  fieldErrors?: Record<string, string[]>,
): NextResponse<ApiErrorBody> {
  return NextResponse.json<ApiErrorBody>({ message, fieldErrors }, { status });
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new HttpError("Invalid request body", 400);
  }
}

export function handleRouteError(error: unknown): NextResponse<ApiErrorBody> {
  if (error instanceof HttpError) {
    return jsonError(error.message, error.status, error.fieldErrors);
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return jsonError("That record already exists", 409);
    }
    if (error.code === "P2025") {
      return jsonError("Record not found", 404);
    }
  }

  if (error instanceof Error && error.message.includes("not configured")) {
    return jsonError(
      "The service is not configured yet. Add the required environment variables and try again.",
      503,
    );
  }

  console.error("[api]", error);
  return jsonError("Something went wrong on our side. Please try again.", 500);
}

export async function withRoute<T>(handler: () => Promise<NextResponse<T>>): Promise<NextResponse<T> | NextResponse<ApiErrorBody>> {
  try {
    return await handler();
  } catch (error) {
    return handleRouteError(error);
  }
}

export function parsePageParam(value: string | null, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback;
}

export function paginate<T>(items: T[], page: number, pageSize: number) {
  const safePage = Math.max(1, page);
  const safeSize = Math.max(1, pageSize);
  const start = (safePage - 1) * safeSize;
  return {
    data: items.slice(start, start + safeSize),
    page: safePage,
    pageSize: safeSize,
    total: items.length,
    totalPages: Math.max(1, Math.ceil(items.length / safeSize)),
  };
}
