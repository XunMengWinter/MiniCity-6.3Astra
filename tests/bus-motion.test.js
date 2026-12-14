import { test } from "node:test";
import assert from "node:assert/strict";
import { drawPeople } from "../src/view.js";

function render(bus, alpha) {
  const city = { t: 510, weather: 0, lots: [], people: [], buses: [bus] };
  const targets = [];
  const origins = [];
  const draw = {
    origin: (x, y, z, ang) => origins.push({ x, z, ang }),
    box() {},
    ball() {},
    cyl() {},
    part() {},
    flush() {},
  };
  drawPeople(city, draw, 0, false, targets, alpha);
  const pose = origins[0];
  assert.equal(targets[0].x, pose.x);
  assert.equal(targets[0].z, pose.z);
  return pose;
}

test("公交保留停站计数时仍逐帧前进，进站最后一步也连续", () => {
  const bus = {
    mode: "公交车",
    id: 1,
    wait: 2,
    path: [{ x: 4, z: 6 }],
    prev: { x: 4, z: 3 },
    x: 4,
    z: 4.5,
  };
  for (const alpha of [0, 0.25, 0.5, 0.75, 1])
    assert.deepEqual(render(bus, alpha), { x: 4, z: 3 + 1.5 * alpha, ang: 0 });
  bus.prev = { x: 4, z: 4.5 };
  bus.z = 6;
  bus.path = [];
  bus.wait = 1;
  assert.equal(render(bus, 0.5).z, 5.25);
  bus.prev = { x: 4, z: 6 };
  assert.deepEqual(render(bus, 0.5), { x: 4, z: 6, ang: 0 });
});

test("公交转向跨过 ±π 时沿短弧旋转", () => {
  const bus = {
    mode: "公交车",
    id: 0,
    wait: 2,
    path: [{ x: 0, z: 0 }],
    prev: { x: 0, z: 2, rot: Math.PI - 0.2 },
    x: 0,
    z: 1,
    rot: -Math.PI + 0.2,
  };
  assert.ok(Math.abs(Math.abs(render(bus, 0.5).ang) - Math.PI) < 1e-9);
});
