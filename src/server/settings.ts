import { DEFAULT_COMMISSION_RATE, SERVICE_FEE_RATE, CURRENCY } from "@/lib/constants";
import { getPrisma } from "@/server/prisma";

export interface PlatformSettingsValues {
  commissionRate: number;
  serviceFeeRate: number;
  currency: string;
  payoutSchedule: "weekly" | "biweekly" | "monthly";
  supportEmail: string;
}

const DEFAULTS: PlatformSettingsValues = {
  commissionRate: DEFAULT_COMMISSION_RATE,
  serviceFeeRate: SERVICE_FEE_RATE,
  currency: CURRENCY,
  payoutSchedule: "weekly",
  supportEmail: "support@babysitterconnect.com",
};

export async function getPlatformSettings(): Promise<PlatformSettingsValues> {
  const settings = await getPrisma().platformSettings.findUnique({ where: { id: "default" } });
  if (!settings) return DEFAULTS;
  return {
    commissionRate: settings.commissionRate,
    serviceFeeRate: settings.serviceFeeRate,
    currency: settings.currency,
    payoutSchedule: settings.payoutSchedule,
    supportEmail: settings.supportEmail,
  };
}
