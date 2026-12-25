import { NextRequest, NextResponse } from "next/server";
import { getActingUserId, handleApiError } from "@/lib/http";
import { DocumentService } from "@/lib/service";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const userId = getActingUserId(request);
    const service = new DocumentService();
    const doc = await service.getDocument(userId, id);
    return NextResponse.json({ document: doc });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const userId = getActingUserId(request);
    const body = (await request.json().catch(() => ({}))) as {
      title?: string;
      contentHtml?: string;
    };
    const service = new DocumentService();
    const doc = await service.updateDocument(userId, id, {
      title: body.title,
      contentHtml: body.contentHtml,
    });
    return NextResponse.json({ document: doc });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const userId = getActingUserId(request);
    const service = new DocumentService();
    await service.deleteDocument(userId, id);
    return NextResponse.json({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
