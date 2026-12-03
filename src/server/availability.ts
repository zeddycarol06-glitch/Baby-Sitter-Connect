import { addDays, format } from "date-fns";
import { timeToMinutes } from "@/lib/format";
import type { Availability } from "@prisma/client";

export function nextAvailableDate(
  slots: Pick<Availability, "dayOfWeek" | "isAvailable">[],
  from = new Date(),
): string | undefined {
  for (let offset = 0; offset < 21; offset += 1) {
    const date = addDays(from, offset);
    const row = slots.find((slot) => slot.dayOfWeek === date.getDay() && slot.isAvailable);
    if (row) return format(date, "yyyy-MM-dd");
  }
  return undefined;
}

export function sitterAvailableOn(
  slots: Pick<Availability, "dayOfWeek" | "startTime" | "endTime" | "isAvailable">[],
  date: string,
  start?: string,
  end?: string,
): boolean {
  const parsed = new Date(`${date}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return true;

  const row = slots.find((slot) => slot.dayOfWeek === parsed.getDay() && slot.isAvailable);
  if (!row) return false;
  if (start && timeToMinutes(start) < timeToMinutes(row.startTime)) return false;
  if (end && row.endTime >= row.startTime && timeToMinutes(end) > timeToMinutes(row.endTime)) {
    return false;
  }
  return true;
}
