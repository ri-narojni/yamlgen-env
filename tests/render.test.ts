import test from "node:test";
import assert from "node:assert/strict";
import { checkLayout, findPlaceholders } from "../src/parser.ts";
import { namesInTemplate, render, renderStrict } from "../src/render.ts";

test("finds placeholders with line numbers", () => {
  const found = findPlaceholders("a: ${ONE}\nb: ${TWO}\n");
  assert.equal(found.length, 2);
  assert.equal(found[0]?.name, "ONE");
  assert.equal(found[1]?.line, 2);
});

test("reads fallback text after the colon dash", () => {
  const found = findPlaceholders("url: ${RPC_URL:-https://rpc.backup:8545}");
  assert.equal(found[0]?.fallback, "https://rpc.backup:8545");
});

test("renders values from the provided env", () => {
  const result = render("url: ${RPC_URL}", { env: { RPC_URL: "https://rpc.internal:8545" } });
  assert.equal(result.output, "url: https://rpc.internal:8545");
  assert.deepEqual(result.missing, []);
  assert.deepEqual(result.used, ["RPC_URL"]);
});

test("fallback covers an unset variable", () => {
  const result = render("url: ${RPC_URL:-https://rpc.backup:8545}", { env: {} });
  assert.equal(result.output, "url: https://rpc.backup:8545");
});

test("empty values fall through to the fallback", () => {
  const result = render("tag: ${TAG:-stable}", { env: { TAG: "" } });
  assert.equal(result.output, "tag: stable");
});

test("missing variables are reported once", () => {
  const result = render("${TAG}\n${TAG}\n${OTHER}", { env: {} });
  assert.deepEqual(result.missing, ["TAG", "OTHER"]);
});

test("strict mode fails on a missing variable", () => {
  const report = renderStrict("tag: ${TAG}", { env: {}, strict: true });
  assert.equal(report.ok, false);
  assert.deepEqual(report.missing, ["TAG"]);
});

test("non-strict mode keeps the placeholder", () => {
  const report = renderStrict("tag: ${TAG}", { env: {}, strict: false });
  assert.equal(report.ok, true);
  assert.match(report.output, /\$\{TAG\}/);
});

test("layout check flags tabs and odd indentation", () => {
  const messages = checkLayout("root:\n\ttabbed: 1\n   odd: 2\n").map((issue) => issue.message);
  assert.ok(messages.includes("tab character"));
  assert.ok(messages.includes("indent is not a multiple of two"));
});

test("layout check flags duplicate top-level keys", () => {
  const issues = checkLayout("service: a\nservice: b\n");
  assert.equal(issues.length, 1);
  assert.match(issues[0]?.message ?? "", /duplicate top-level key service/);
});

test("namesInTemplate keeps first-seen order", () => {
  assert.deepEqual(namesInTemplate("${B} ${A} ${B}"), ["B", "A"]);
});
