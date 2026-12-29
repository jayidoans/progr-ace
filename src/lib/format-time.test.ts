import assert from "node:assert/strict";
import test from "node:test";

import { formatWibDate, formatWibDateTime } from "./format-time";

test("times are shown in WIB, not the server's zone", () => {
  assert.match(formatWibDateTime("2026-12-29T08:08:14Z"), /29 Dec 2026.*15:08 WIB$/);
  assert.equal(formatWibDate("2026-12-31T18:00:00Z"), "1 Jan 2027");
});
