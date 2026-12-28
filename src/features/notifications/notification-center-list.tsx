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
  if (items.length === 0) return <p className="px-4 py-8 text-center font-serif text-lg text-muted">No notifications yet.</p>;
  return (
    <ul className="divide-y divide-line">
      {items.map((item) => (
        <li key={item.id}>
          <button
            className="flex w-full gap-3 px-4 py-3 text-left text-sm hover:bg-sunken disabled:opacity-60"
            disabled={busy}
            onClick={() => onOpen(item)}
            type="button"
          >
            <span aria-hidden="true" className={`mt-1.5 size-2 shrink-0 rounded-full ${item.read_at ? "bg-transparent" : "bg-accent"}`} />
            <span className="min-w-0 flex-1">
              <strong className={item.read_at ? "block font-medium" : "block font-semibold"}>{item.title}</strong>
              {!item.read_at ? <span className="sr-only">Unread</span> : null}
              <span className="mt-0.5 block leading-5 text-muted">{item.body}</span>
              <time className="mt-1 block text-xs text-muted" dateTime={item.created_at}>{formatNotificationTime(item.created_at)}</time>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
