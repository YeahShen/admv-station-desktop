import assert from "node:assert/strict";
import test from "node:test";
import { greet } from "../src/greet.js";

test("greet 返回问候语", () => {
  assert.equal(greet("web"), "Hello, web!");
});
