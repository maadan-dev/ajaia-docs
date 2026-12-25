import { NextRequest, NextResponse } from "next/server";
import { getActingUserId, handleApiError } from "@/lib/http";
import { DocumentService } from "@/lib/service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const userId = getActingUserId(request);
    const service = new DocumentService();
    const workspace = await service.listWorkspace(userId);
    return NextResponse.json(workspace);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const userId = getActingUserId(request);
    const body = (await request.json().catch(() => ({}))) as {
      title?: string;
      contentHtml?: string;
    };
    const service = new DocumentService();
    const doc = await service.createDocument(userId, {
      title: body.title,
      contentHtml: body.contentHtml,
    });
    return NextResponse.json({ document: doc }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
