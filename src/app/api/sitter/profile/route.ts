import type { Prisma } from "@prisma/client";
import { NextResponse, type NextRequest } from "next/server";
import { requireSitter } from "@/server/auth";
import { HttpError, readJson, withRoute } from "@/server/http";
import { toSitterProfile } from "@/server/mappers";
import { getPrisma } from "@/server/prisma";

const STRING_FIELDS = [
  "displayName",
  "headline",
  "bio",
  "city",
  "state",
  "currency",
  "photoUrl",
  "coverGradient",
] as const;

const NUMBER_FIELDS = ["experienceYears", "responseTimeHours"] as const;

const ARRAY_FIELDS = ["languages", "skills", "certifications"] as const;

export async function GET(request: NextRequest): Promise<NextResponse> {
  return withRoute(async () => {
    const { sitter } = await requireSitter(request);
    return NextResponse.json(toSitterProfile(sitter));
  });
}

export async function PATCH(request: NextRequest): Promise<NextResponse> {
  return withRoute(async () => {
    const { sitter } = await requireSitter(request);
    const body = (await readJson(request)) as Record<string, unknown>;
    const data: Prisma.SitterProfileUpdateInput = {};

    for (const field of STRING_FIELDS) {
      const value = body[field];
      if (typeof value === "string") data[field] = value;
    }

    for (const field of NUMBER_FIELDS) {
      const value = body[field];
      const parsed = typeof value === "number" ? value : Number(value);
      if (Number.isFinite(parsed)) data[field] = Math.round(parsed);
    }

    for (const field of ARRAY_FIELDS) {
      const value = body[field];
      if (Array.isArray(value)) {
        data[field] = value.filter((item): item is string => typeof item === "string");
      }
    }

    if (body.hourlyRate !== undefined) {
      const rate = Number(body.hourlyRate);
      if (!Number.isFinite(rate) || rate < 0) {
        throw new HttpError("Enter a valid hourly rate", 400);
      }
      data.hourlyRate = Math.round(rate * 100) / 100;
    }

    if (typeof body.dateOfBirth === "string") {
      data.dateOfBirth = body.dateOfBirth || null;
    }

    const updated = await getPrisma().sitterProfile.update({
      where: { id: sitter.id },
      data,
    });
    return NextResponse.json(toSitterProfile(updated));
  });
}
