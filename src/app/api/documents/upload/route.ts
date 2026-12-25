import { NextRequest, NextResponse } from "next/server";
import { getActingUserId, handleApiError } from "@/lib/http";
import { DocumentService } from "@/lib/service";
import { AppError } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const userId = getActingUserId(request);
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      throw new AppError(400, "MISSING_FILE", "Please attach a .txt, .md, or .docx file to upload.");
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const service = new DocumentService();
    const doc = await service.importDocumentFromFile(userId, file.name, buffer);
    return NextResponse.json({ document: doc }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
