import { test } from "node:test";
import assert from "node:assert/strict";
import {
  create,
  day,
  tick,
  build,
  living,
  route,
  happy,
  line,
  season,
  roadPlan,
  log,
} from "../src/city.js";

function minutes(s, n) {
  for (let i = 0; i < n; i++) tick(s);
}
function sanity(s) {
  assert.ok(Number.isFinite(s.budget));
  assert.equal(new Set(s.buses.map((b) => b.id)).size, s.buses.length);
  for (let p of living(s)) {
    assert.equal(s.lots[p.home].k, 1);
    assert.ok(p.money >= 0 && Number.isFinite(p.money));
    assert.ok(happy(p) >= 0 && happy(p) <= 100);
    assert.ok(Number.isFinite(p.x + p.z));
    if (p.bus != null) assert.ok(s.buses.some((b) => b.id === p.bus));
    if (p.at === -1) assert.ok(p.bus != null || p.path.length || p.wait);
    if (p.partner != null) assert.equal(s.people[p.partner].partner, p.id);
  }
}
test("新城开场已有真实出行、上班和广场活动", () => {
  for (let seed of [1, 42, 677]) {
    let s = create(seed);
    assert.equal(s.lots.length, 100);
    assert.equal(living(s).length, 156);
    assert.ok(s.people.some((p) => p.path.length));
    assert.ok(s.people.some((p) => p.at === 1));
    assert.ok(s.people.some((p) => p.minutes > 0));
    assert.ok(s.lots.some((b) => !b.k));
    sanity(s);
  }
});
test("存档恢复后随机数、日程与账本可复现", () => {
  let s = create(123);
  minutes(s, 521);
  let copy = structuredClone(s);
  minutes(s, 1700);
  minutes(copy, 1700);
  assert.deepEqual(s, copy);
});
test("撤车和改线不丢失乘客", () => {
  const s = create(11);
  for (let i = 0; i < 500 && !s.people.some((p) => p.bus != null); i++) tick(s);
  const riders = s.people.filter((p) => p.bus != null);
  assert.ok(riders.length);
  s.customLine = [0, 3, 27, 24];
  assert.deepEqual(line(s), s.customLine);
  s.frequency = 0;
  minutes(s, 350);
  sanity(s);
  assert.ok(!s.buses.length && riders.every((p) => p.bus == null && !p.wait));
  s.frequency = 6;
  minutes(s, 20);
  assert.equal(s.buses.length, 6);
  for (let i = 0; i < 130; i++) {
    s.frequency = i % 7;
    tick(s);
    sanity(s);
  }
});
test("道路提速影响路径选择", () => {
  let s = create(33);
  s.upgrades = { "0-6": true, "6-7": true };
  assert.deepEqual(route(s, 0, 7), [0, 6, 7]);
  s.upgrades = { "0-1": true, "1-7": true };
  assert.deepEqual(route(s, 0, 7), [0, 1, 7]);
});
test("住宅保护、拆迁失业、建造收费与余额校验", () => {
  let s = create(90),
    cash = s.budget;
  let h = s.lots[s.people[0].home];
  assert.match(build(s, h, 0), /居民/);
  assert.equal(s.budget, cash);
  assert.equal(build(s, s.lots[4], 0), "操作完成");
  assert.equal(s.people[0].job, -1);
  assert.equal(build(s, s.lots[4], 10), "操作完成");
  assert.equal(s.budget, cash - 4400);
  s.budget = 0;
  assert.match(build(s, s.lots[4], 0), /不足/);
  assert.equal(s.lots[4].k, 10);
});
test("实际到岗与工资税影响市库及居民存款", () => {
  let a = create(42),
    b = structuredClone(a);
  b.tax = 35;
  minutes(a, 930);
  minutes(b, 930);
  assert.ok(b.income > a.income);
  assert.ok(b.budget > a.budget);
  assert.ok(b.people.some((p, i) => p.money < a.people[i].money));
  assert.ok(a.lots.some((b) => b.yesterday > 0 && b.profit !== 0));
});
test("两年生活轨迹覆盖季节、家庭、店铺与代际事件", () => {
  let s = create(456),
    seasons = new Set(),
    closures = 0;
  for (let i = 0; i < 56; i++) {
    minutes(s, 1440);
    sanity(s);
    seasons.add(season(s));
    closures += s.lots.filter((b) => b.closed).length;
  }
  assert.equal(day(s), 56);
  assert.equal(seasons.size, 4);
  assert.ok(closures);
  assert.ok(s.people.some((p) => p.parents.length === 2));
  assert.ok(s.people.some((p) => p.ties[p.partner] === "伴侣"));
  assert.ok(
    s.people.some((p) => p.history.some((h) => h.msg.includes("退休"))),
  );
});

test("步行街改变车行路线，不能切断唯一通道", () => {
  const s = create(333);
  assert.match(roadPlan(s, [0, 1]), /步行街/);
  assert.deepEqual(route(s, 0, 1, true), [0, 1]);
  assert.deepEqual(route(s, 0, 1), [0, 6, 7, 1]);
  assert.match(roadPlan(s, [0, 6]), /唯一通道/);
  assert.deepEqual(route(s, 0, 6), [0, 6]);
  roadPlan(s, [0, 1]);
  assert.deepEqual(route(s, 0, 1), [0, 1]);
});

test("采购随营业收入产生，无工时则转为外采", () => {
  const s = create(122);
  minutes(s, 929);
  const copy = structuredClone(s);
  for (let p of copy.people)
    if ([6, 7].includes(copy.lots[p.job]?.k)) p.minutes = 0;
  tick(s);
  tick(copy);
  assert.ok(s.market.demand > 0 && s.market.local > 0);
  assert.equal(s.market.demand, copy.market.demand);
  assert.equal(copy.market.local, 0);
});

test("补助从市库到账，符合条件的成年居民获得补助", () => {
  const a = create(865);
  minutes(a, 929);
  a.people[0].money = 200;
  const b = structuredClone(a);
  b.aid = true;
  tick(a);
  tick(b);
  assert.equal(b.people[0].money - a.people[0].money, 60);
  assert.equal(
    a.budget - b.budget,
    b.people.reduce((sum, p) => sum + (p.aid || 0), 0),
  );
});

test("社区公园落成改变附近地价", () => {
  const s = create(55);
  const b = s.lots.find((b) => !b.k);
  const neighbor = s.lots.find(
    (l) => l.k && Math.hypot(l.x - b.x, l.z - b.z) < 19,
  );
  const copy = structuredClone(s);
  build(copy, copy.lots[b.id], 10);
  minutes(s, 930);
  minutes(copy, 930);
  assert.equal(copy.lots[neighbor.id].value - neighbor.value, 15);
});

test("旧闻归档保留当时地名与人物，支持从个人记录追溯", () => {
  const s = create(133),
    p = s.people[0],
    place = s.lots[4].name;
  log(s, "社区纪念日", 4, p);
  const event = s.news[0];
  for (let i = 0; i < 402; i++) log(s, "第" + i + "条", 1);
  assert.ok(s.archive.includes(event));
  assert.equal(event.p, p.id);
  assert.equal(event.place, place);
  assert.ok(s.lots[4].history.includes(event) && p.history.includes(event));
  assert.equal(s.news.length, 400);
});

test("晴天早市的回访居民可以领养小橘", () => {
  const s = create(42);
  s.auto = false;
  s.weather = 0;
  minutes(s, 8 * 1440);
  const p = s.people[s.cat.owner];
  assert.ok(
    p?.history.some((e) => e.msg.includes("小橘") && e.msg.includes("领回家")),
  );
  assert.ok(s.cat.trust[p.id] >= 4);
});

test("经营亏损导致停业、失业和复业，可查历史", () => {
  const s = create(42);
  minutes(s, 929);
  const b = s.lots[4];
  b.balance = -10000;
  tick(s);
  assert.equal(b.closed, 1);
  assert.equal(living(s).filter((p) => p.job === b.id).length, 0);
  assert.ok(b.history.some((e) => e.msg.includes("停止营业")));
  assert.equal(build(s, b, b.k), "操作完成");
  assert.equal(b.closed, 0);
  assert.ok(living(s).some((p) => p.job === b.id));
});
test("离开广场按步速走到出口，路径绕开喷泉", () => {
  const s = create(42);
  let exits = 0;
  for (let i = 0; i < 180; i++) {
    const group = s.people
      .filter((p) => p.at === 1)
      .map(({ id, x, z }) => ({ id, x, z }));
    tick(s);
    for (const old of group) {
      const p = s.people[old.id];
      if (p.at !== -1) continue;
      exits++;
      assert.ok(Math.hypot(old.x - p.x, old.z - p.z) < 0.7);
      for (const point of p.path.slice(
        0,
        p.path.findIndex((v) => v.z === 7.9),
      ))
        assert.ok(Math.hypot(point.x + 1, point.z - 3) > 3);
    }
  }
  assert.ok(exits > 0);
});
