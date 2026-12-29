// The server runs in UTC, so every clock time shown to people names its zone.
const timeZone = "Asia/Jakarta";

const dateTime = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone });
const date = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone });

export const formatWibDateTime = (value: string) => `${dateTime.format(new Date(value))} WIB`;
export const formatWibDate = (value: string) => date.format(new Date(value));
