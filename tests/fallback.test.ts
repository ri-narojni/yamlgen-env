import test from "node:test";
import assert from "node:assert/strict";
import { render, renderStrict } from "../src/render.ts";

test("empty variable uses the fallback", () => {
  const result = render("level: ${LOG_LEVEL:-info}", { env: { LOG_LEVEL: "" } });
  assert.equal(result.output, "level: info");
  assert.deepEqual(result.missing, []);
});

test("strict report stays ok with a fallback", () => {
  const report = renderStrict("level: ${LOG_LEVEL:-info}", { env: {}, strict: true });
  assert.equal(report.ok, true);
  assert.equal(report.output, "level: info");
});
