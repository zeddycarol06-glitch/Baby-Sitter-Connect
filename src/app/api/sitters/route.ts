import type { Prisma } from "@prisma/client";
import { NextResponse, type NextRequest } from "next/server";
import type { SitterWithAvailability } from "@/types";
import { nextAvailableDate, sitterAvailableOn } from "@/server/availability";
import { paginate, parsePageParam, withRoute } from "@/server/http";
import { toSitterProfile } from "@/server/mappers";
import { getPrisma } from "@/server/prisma";

function numberParam(value: string | null): number | undefined {
  if (!value) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  return withRoute(async () => {
    const params = request.nextUrl.searchParams;
    const q = (params.get("q") ?? "").trim();
    const city = (params.get("city") ?? "").trim();
    const date = params.get("date") ?? "";
    const startTime = params.get("startTime") ?? "";
    const endTime = params.get("endTime") ?? "";
    const minRate = numberParam(params.get("minRate"));
    const maxRate = numberParam(params.get("maxRate"));
    const minExperience = numberParam(params.get("minExperience"));
    const minRating = numberParam(params.get("minRating"));
    const language = params.get("language") ?? "";
    const sort = params.get("sort") ?? "recommended";
    const page = parsePageParam(params.get("page"), 1);
    const pageSize = parsePageParam(params.get("pageSize"), 6);

    const where: Prisma.SitterProfileWhereInput = {};
    if (q) {
      where.OR = [
        { displayName: { contains: q, mode: "insensitive" } },
        { headline: { contains: q, mode: "insensitive" } },
        { city: { contains: q, mode: "insensitive" } },
        { bio: { contains: q, mode: "insensitive" } },
      ];
    }
    if (city) {
      where.city = { contains: city.split(",")[0], mode: "insensitive" };
    }
    if (minRate !== undefined || maxRate !== undefined) {
      where.hourlyRate = {
        ...(minRate !== undefined ? { gte: minRate } : {}),
        ...(maxRate !== undefined ? { lte: maxRate } : {}),
      };
    }
    if (minExperience !== undefined) where.experienceYears = { gte: minExperience };
    if (minRating !== undefined) where.rating = { gte: minRating };
    if (language) where.languages = { has: language };

    const records = await getPrisma().sitterProfile.findMany({
      where,
      include: { availability: true },
    });

    let results: SitterWithAvailability[] = records
      .filter((record) =>
        date
          ? sitterAvailableOn(
              record.availability,
              date,
              startTime || undefined,
              endTime || undefined,
            )
          : true,
      )
      .map((record) => ({
        ...toSitterProfile(record),
        nextAvailable: nextAvailableDate(record.availability),
      }));

    switch (sort) {
      case "rating":
        results = results.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
        break;
      case "price_asc":
        results = results.sort((a, b) => a.hourlyRate - b.hourlyRate);
        break;
      case "price_desc":
        results = results.sort((a, b) => b.hourlyRate - a.hourlyRate);
        break;
      case "experience":
        results = results.sort((a, b) => b.experienceYears - a.experienceYears);
        break;
      default:
        results = results.sort((a, b) => {
          const scoreA = a.rating * 10 + a.reviewCount / 40 + (a.verified ? 3 : 0);
          const scoreB = b.rating * 10 + b.reviewCount / 40 + (b.verified ? 3 : 0);
          return scoreB - scoreA;
        });
    }

    return NextResponse.json(paginate(results, page, pageSize));
  });
}
