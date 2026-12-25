import { NextRequest, NextResponse } from "next/server";
import { getActingUserId, handleApiError } from "@/lib/http";
import { DocumentService } from "@/lib/service";
import { AppError, SharePermission } from "@/lib/types";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const userId = getActingUserId(request);
    const body = (await request.json().catch(() => ({}))) as {
      targetUserId?: string;
      permission?: SharePermission;
    };

    if (!body.targetUserId) {
      throw new AppError(400, "MISSING_TARGET_USER", "Please select a user to share with.");
    }

    const service = new DocumentService();
    const doc = await service.shareDocument(
      userId,
      id,
      body.targetUserId,
      body.permission ?? "viewer"
    );
    return NextResponse.json({ document: doc });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const userId = getActingUserId(request);
    const targetUserId = request.nextUrl.searchParams.get("targetUserId")?.trim();

    if (!targetUserId) {
      throw new AppError(400, "MISSING_TARGET_USER", "Missing targetUserId query parameter.");
    }

    const service = new DocumentService();
    const doc = await service.revokeShare(userId, id, targetUserId);
    return NextResponse.json({ document: doc });
  } catch (error) {
    return handleApiError(error);
  }
}
