"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from "@/hooks/use-notifications";
import { formatRelative } from "@/lib/format";
import { getNotificationBookingIds, getUnseenUnreadNotifications } from "@/lib/notification-live";
import { cn } from "@/lib/utils";
import type { Notification, NotificationType } from "@/types";

const DOT_COLORS: Record<NotificationType, string> = {
  booking: "bg-primary",
  message: "bg-sky-500",
  payment: "bg-emerald-500",
  verification: "bg-amber-500",
  system: "bg-violet-500",
};

const EMPTY_NOTIFICATIONS: Notification[] = [];
const MAX_TOASTS = 3;

export function NotificationBell({ className }: { className?: string }) {
  const { data, isPending } = useNotifications();
  const queryClient = useQueryClient();
  const router = useRouter();
  const markRead = useMarkNotificationRead();
  const markAll = useMarkAllNotificationsRead();
  const notifications = data ?? EMPTY_NOTIFICATIONS;
  const unread = notifications.filter((notification) => !notification.read).length;

  const seenIdsRef = useRef<Set<string> | null>(null);
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    if (!data) return;

    // Seed on the first load so existing unread items don't flood the user.
    if (seenIdsRef.current === null) {
      seenIdsRef.current = new Set(data.map((notification) => notification.id));
      return;
    }

    const seenIds = seenIdsRef.current;
    const unseen = getUnseenUnreadNotifications(data, seenIds);
    for (const notification of data) seenIds.add(notification.id);

    if (unseen.length === 0) return;

    setAnnouncement(
      unseen.length === 1
        ? `New notification: ${unseen[0].title}`
        : `${unseen.length} new notifications`,
    );

    unseen.slice(0, MAX_TOASTS).forEach((notification) => {
      const href = notification.href;
      toast(notification.title, {
        description: notification.body,
        action: href
          ? {
              label: "View",
              onClick: () => router.push(href),
            }
          : undefined,
      });
    });

    if (unseen.length > MAX_TOASTS) {
      toast(`${unseen.length - MAX_TOASTS} more notifications`, {
        description: "Open the notification menu to see everything new.",
      });
    }

    // A new notification usually means the related booking changed state.
    const bookingIds = getNotificationBookingIds(unseen);
    if (bookingIds.length > 0) {
      bookingIds.forEach((bookingId) => {
        void queryClient.invalidateQueries({ queryKey: ["booking", bookingId] });
      });
      void queryClient.invalidateQueries({ queryKey: ["bookings"] });
      void queryClient.invalidateQueries({ queryKey: ["parent-summary"] });
      void queryClient.invalidateQueries({ queryKey: ["sitter-summary"] });
    }

    if (unseen.some((notification) => notification.type === "payment")) {
      void queryClient.invalidateQueries({ queryKey: ["payments"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-payments"] });
    }
  }, [data, queryClient, router]);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className={cn("relative", className)}
            aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
          >
            <Bell className="size-4" />
            {unread > 0 && (
              <span className="bg-primary text-primary-foreground absolute -top-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full text-[10px] font-semibold">
                {unread > 9 ? "9+" : unread}
              </span>
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-[min(22rem,calc(100vw-2rem))] p-0">
          <div className="flex items-center justify-between gap-2 px-3 py-2.5">
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold">Notifications</p>
              <span
                className="text-muted-foreground inline-flex items-center gap-1 text-[11px] font-medium"
                title="Updates automatically"
              >
                <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                Live
              </span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground h-7 text-xs"
              onClick={() => markAll.mutate()}
              disabled={unread === 0 || markAll.isPending}
            >
              <CheckCheck className="size-3.5" />
              Mark all read
            </Button>
          </div>
          <DropdownMenuSeparator className="m-0" />
          <div className="max-h-80 overflow-y-auto">
            {isPending ? (
              <div className="space-y-3 p-3" aria-busy="true">
                {[0, 1, 2].map((index) => (
                  <div key={index} className="bg-muted h-12 animate-pulse rounded-md" />
                ))}
              </div>
            ) : notifications.length === 0 ? (
              <p className="text-muted-foreground px-3 py-8 text-center text-sm">
                You&apos;re all caught up.
              </p>
            ) : (
              notifications.map((notification) => {
                const content = (
                  <div
                    className={cn(
                      "hover:bg-muted/70 flex gap-3 rounded-md px-3 py-2.5 text-left transition-colors",
                      !notification.read && "bg-primary/5",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-1.5 size-2 shrink-0 rounded-full",
                        DOT_COLORS[notification.type],
                      )}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium">{notification.title}</span>
                      <span className="text-muted-foreground mt-0.5 line-clamp-2 block text-xs">
                        {notification.body}
                      </span>
                      <span className="text-muted-foreground/80 mt-1 block text-[11px]">
                        {formatRelative(notification.createdAt)}
                      </span>
                    </span>
                  </div>
                );

                return (
                  <div key={notification.id} className="px-1.5 py-0.5">
                    {notification.href ? (
                      <Link
                        href={notification.href}
                        onClick={() => markRead.mutate(notification.id)}
                        className="block rounded-md"
                      >
                        {content}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        className="block w-full rounded-md"
                        onClick={() => markRead.mutate(notification.id)}
                      >
                        {content}
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>
    </>
  );
}
