const DAY_MS = 24 * 60 * 60 * 1000;

export type FocusCandidate = { date: string; state: string };

export function addDays(date: string, days: number) {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

export function weekDates(startDate: string) {
  return Array.from({ length: 7 }, (_, index) => addDays(startDate, index));
}

/**
 * The one session an Athlete should see first: something from today or yesterday
 * still waiting to be logged, then today's session, then the next one.
 */
export function pickFocusSession<T extends FocusCandidate>(sessions: T[], today: string): T | null {
  const ordered = [...sessions].sort((a, b) => a.date.localeCompare(b.date));
  const yesterday = addDays(today, -1);
  const waiting = ordered.filter((session) =>
    session.date >= yesterday && session.date <= today
    && ["NOT_CLAIMED", "MISSED", "DRAFT"].includes(session.state));
  return waiting.at(-1)
    ?? ordered.find((session) => session.date === today)
    ?? ordered.find((session) => session.date > today)
    ?? null;
}

/** The newest scored session of the past week, unless it is already in focus. */
export function pickLatestResult<T extends FocusCandidate>(sessions: T[], today: string, focus: T | null): T | null {
  const earliest = addDays(today, -7);
  return sessions
    .filter((session) => session !== focus && session.date >= earliest && session.date <= today
      && ["VERIFIED", "PARTIAL", "REJECTED"].includes(session.state))
    .sort((a, b) => a.date.localeCompare(b.date))
    .at(-1) ?? null;
}
