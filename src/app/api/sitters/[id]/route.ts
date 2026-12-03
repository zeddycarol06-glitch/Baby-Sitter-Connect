import { NextResponse } from "next/server";
import { HttpError, withRoute } from "@/server/http";
import { toSitterProfile } from "@/server/mappers";
import { getPrisma } from "@/server/prisma";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  return withRoute(async () => {
    const { id } = await params;
    const sitter = await getPrisma().sitterProfile.findUnique({ where: { id } });
    if (!sitter) throw new HttpError("Sitter not found", 404);
    return NextResponse.json(toSitterProfile(sitter));
  });
}
