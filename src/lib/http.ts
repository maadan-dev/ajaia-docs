import { NextRequest, NextResponse } from "next/server";
import { DEFAULT_USER_ID } from "./seed";
import { AppError } from "./types";

export function getActingUserId(request: NextRequest): string {
  return request.headers.get("x-user-id")?.trim() || DEFAULT_USER_ID;
}

export function handleApiError(error: unknown): NextResponse {
  if (error instanceof AppError) {
    return NextResponse.json(
      { error: { code: error.code, message: error.message } },
      { status: error.status }
    );
  }

  console.error("[API Error]", error);
  return NextResponse.json(
    { error: { code: "INTERNAL_ERROR", message: "An unexpected server error occurred." } },
    { status: 500 }
  );
}
