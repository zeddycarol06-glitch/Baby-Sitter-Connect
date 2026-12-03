import { NextResponse } from "next/server";
import { toSitterProfile } from "@/server/mappers";
import { getPrisma } from "@/server/prisma";
import { withRoute } from "@/server/http";

export async function GET(): Promise<NextResponse> {
  return withRoute(async () => {
    const sitters = await getPrisma().sitterProfile.findMany({
      where: { verified: true },
      orderBy: [{ rating: "desc" }, { reviewCount: "desc" }],
      take: 4,
    });
    return NextResponse.json(sitters.map(toSitterProfile));
  });
}
