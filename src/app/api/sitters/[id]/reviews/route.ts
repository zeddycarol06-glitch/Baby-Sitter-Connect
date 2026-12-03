import { NextResponse } from "next/server";
import { withRoute } from "@/server/http";
import { toReview } from "@/server/mappers";
import { getPrisma } from "@/server/prisma";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  return withRoute(async () => {
    const { id } = await params;
    const reviews = await getPrisma().review.findMany({
      where: { sitterId: id },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(reviews.map(toReview));
  });
}
