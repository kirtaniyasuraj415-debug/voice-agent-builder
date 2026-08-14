import { NextResponse } from "next/server";
import { AppError, toAppError } from "@/lib/error";

export type ApiErrorBody = {
  error: {
    code: string;
    message: string;
    details?: unknown;
    retryable: boolean;
  };
};

export function jsonOk<T>(data: T, init?: ResponseInit) {
  return NextResponse.json({ data }, init);
}

export function jsonError(error: unknown): NextResponse<ApiErrorBody> {
  const appError: AppError = toAppError(error);
  return NextResponse.json(
    {
      error: {
        code: appError.code,
        message: appError.message,
        details: appError.details,
        retryable: appError.retryable,
      },
    },
    { status: appError.status }
  );
}

export async function readJson<T>(request: Request): Promise<T> {
  try {
    return (await request.json()) as T;
  } catch {
    throw new AppError(
      "VALIDATION_ERROR",
      "Request body must be valid JSON."
    );
  }
}
