import assert from "node:assert/strict";
import test from "node:test";

import { dashboardDiagnosticRoute } from "./middleware";

test("only the intended dashboard routes are eligible for diagnostics", () => {
  assert.equal(dashboardDiagnosticRoute("/dashboard/training"), "dashboard.training");
  assert.equal(
    dashboardDiagnosticRoute("/dashboard/training/11111111-2222-4333-8444-555555555555"),
    "dashboard.training.program",
  );
  assert.equal(dashboardDiagnosticRoute("/dashboard/training/new"), null);
  assert.equal(dashboardDiagnosticRoute("/dashboard/training/template"), null);
  assert.equal(
    dashboardDiagnosticRoute("/dashboard/training/11111111-2222-4333-8444-555555555555/progress"),
    null,
  );
  assert.equal(dashboardDiagnosticRoute("/dashboard"), "dashboard");
});
