import type { NotificationType } from "@prisma/client";
import { getPrisma } from "@/server/prisma";

export interface NotificationInput {
  userId: string;
  title: string;
  body: string;
  type: NotificationType;
  href?: string;
}

export async function notify(input: NotificationInput): Promise<void> {
  await getPrisma().notification.create({
    data: {
      userId: input.userId,
      title: input.title,
      body: input.body,
      type: input.type,
      href: input.href,
    },
  });
}

export async function notifyMany(inputs: NotificationInput[]): Promise<void> {
  if (inputs.length === 0) return;
  await getPrisma().notification.createMany({
    data: inputs.map((input) => ({
      userId: input.userId,
      title: input.title,
      body: input.body,
      type: input.type,
      href: input.href,
    })),
  });
}
