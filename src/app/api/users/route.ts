import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/http";
import { DocumentService } from "@/lib/service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const service = new DocumentService();
    const users = await service.listUsers();
    return NextResponse.json({ users });
  } catch (error) {
    return handleApiError(error);
  }
}
