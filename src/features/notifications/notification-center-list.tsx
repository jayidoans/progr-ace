import React from "react";

import { formatNotificationTime, type NotificationItem } from "./presentation";

export function NotificationCenterList({
  items,
  busy,
  onOpen,
}: {
  items: NotificationItem[];
  busy: boolean;
  onOpen: (item: NotificationItem) => void;
}) {
  if (items.length === 0) return <p className="py-5 text-sm text-muted">No notifications yet.</p>;
  return items.map((item) => (
    <button
      className={`mt-2 block min-h-11 w-full rounded-xl p-3 text-left text-sm hover:bg-sunken disabled:opacity-60 ${item.read_at ? "bg-surface" : "bg-accent-soft"}`}
      disabled={busy}
      key={item.id}
      onClick={() => onOpen(item)}
      type="button"
    >
      <span className="flex items-start justify-between gap-2"><strong className="font-semibold">{item.title}</strong>{!item.read_at ? <span className="text-xs font-semibold text-accent">Unread</span> : null}</span>
      <span className="mt-1 block leading-5 text-ink">{item.body}</span>
      <time className="mt-2 block text-xs text-muted" dateTime={item.created_at}>{formatNotificationTime(item.created_at)}</time>
    </button>
  ));
}
