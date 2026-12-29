type StravaRecord = {
  source: string;
  external_activity_id: string | null;
  raw_data?: unknown;
  strava_reference_id?: string | null;
};

/** Garmin requires attribution wherever its data is shown (Strava API Policy 4.4). */
export function garminDevice(rawData: unknown) {
  const name = rawData && typeof rawData === "object" ? (rawData as { device_name?: unknown }).device_name : undefined;
  return typeof name === "string" && /^garmin\b/i.test(name) ? name : null;
}

/** Link and attribution wording follow the Strava brand guidelines. */
export function StravaAttribution({ activity }: { activity: StravaRecord }) {
  const id = activity.source === "STRAVA" ? activity.external_activity_id : activity.strava_reference_id;
  if (!id || !/^\d+$/.test(id)) return null;
  const device = garminDevice(activity.raw_data);
  return (
    <p className="flex flex-wrap items-center gap-x-3 text-xs text-muted">
      <a className="font-semibold text-[#FC5200] underline" href={`https://www.strava.com/activities/${id}`} rel="noreferrer" target="_blank">
        View on Strava
      </a>
      {activity.strava_reference_id ? <span>From Strava, confirmed by the athlete</span> : null}
      {device ? <span>{device}</span> : null}
    </p>
  );
}

export function PoweredByStrava() {
  return <p className="text-xs text-muted">Powered by Strava</p>;
}
