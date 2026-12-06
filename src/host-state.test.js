import test from "node:test";
import assert from "node:assert/strict";
import { activityFromIndicator, isVisible, readHostActivity, visibleBounds } from "./host-state.js";

test("only verified native indicator values imply activity", () => {
  assert.equal(activityFromIndicator("working"), "working");
  for (const value of ["approval", "input"]) assert.equal(activityFromIndicator(value), "waiting");
  assert.equal(activityFromIndicator("error"), "error");
  for (const value of [undefined, null, "unread", "suspended", "paused", "scheduled", "activeCall", "recording", "busy", "running", "__proto__"]) {
    assert.equal(activityFromIndicator(value), "idle");
  }
});

function fixture() {
  const doc = { defaultView: { innerWidth: 900, innerHeight: 700, getComputedStyle: node => node.style } };
  function node(x, y, width, height, style = {}, parentElement = null) {
    return {
      ownerDocument: doc, parentElement, isConnected: true,
      style: { display: "block", visibility: "visible", opacity: "1", overflowX: "visible", overflowY: "visible", ...style },
      offsetWidth: width, offsetHeight: height, clientLeft: 0, clientTop: 0, clientWidth: width, clientHeight: height,
      closest: () => null,
      getBoundingClientRect: () => ({ left: x, top: y, right: x + width, bottom: y + height, width, height }),
    };
  }
  return { doc, node };
}

test("clipped sidebar rows cannot provide visible activity", () => {
  const { doc, node } = fixture();
  const panel = node(0, 30, 230, 100, { overflowY: "auto" });
  const row = node(0, 210, 230, 40, {}, panel);
  row.querySelector = () => ({});
  row.getAttribute = name => name === "aria-current" ? "page" : "working";
  doc.querySelectorAll = () => [row];
  assert.equal(visibleBounds(row), null);
  assert.equal(isVisible(row), false);
  assert.deepEqual(readHostActivity(doc), { rows: [], active: undefined, state: "idle" });
});

test("partial clipping intersects independent overflow axes without resizing the source", () => {
  const { node } = fixture();
  const outer = node(100, 70, 300, 260, { overflowX: "hidden" });
  const panel = node(50, 100, 500, 100, { overflowY: "scroll" }, outer);
  const row = node(80, 180, 350, 40, {}, panel);
  assert.deepEqual(visibleBounds(row), { left: 100, top: 180, right: 400, bottom: 200, width: 300, height: 20 });
  assert.equal(row.getBoundingClientRect().width, 350);
  assert.equal(isVisible(row), true);
});

test("clipping respects viewport, borders, scrollbars and transformed scrollports", () => {
  const { node } = fixture();
  const panel = node(20, 10, 440, 240, { overflowX: "clip", overflowY: "auto" });
  Object.assign(panel, { offsetWidth: 220, offsetHeight: 120, clientLeft: 5, clientTop: 5, clientWidth: 200, clientHeight: 100 });
  const row = node(-10, -10, 600, 400, {}, panel);
  assert.deepEqual(visibleBounds(row), { left: 30, top: 20, right: 430, bottom: 220, width: 400, height: 200 });
  const viewportRow = node(870, 680, 100, 80);
  assert.deepEqual(visibleBounds(viewportRow), { left: 870, top: 680, right: 900, bottom: 700, width: 30, height: 20 });
});

test("non-rendered ancestors and hidden rows fail closed", () => {
  const { node } = fixture();
  for (const style of [{ display: "none" }, { opacity: "0" }, { visibility: "hidden" }, { contentVisibility: "hidden" }]) {
    assert.equal(visibleBounds(node(20, 20, 50, 20, {}, node(0, 0, 200, 100, style))), null);
  }
  const hidden = node(20, 20, 50, 20);
  hidden.closest = () => ({});
  assert.equal(visibleBounds(hidden), null);
  const detached = node(20, 20, 50, 20);
  detached.isConnected = false;
  assert.equal(visibleBounds(detached), null);
});
