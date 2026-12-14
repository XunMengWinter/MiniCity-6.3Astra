export const X = [-55, -33, -11, 20, 42, 64],
  Z = [-55, -33, -11, 11, 33, 55];
export const kinds = [
  "空地",
  "住宅",
  "面包房",
  "咖啡馆",
  "餐厅",
  "书店",
  "事务所",
  "工坊",
  "学校",
  "诊所",
  "公园",
  "市政厅",
  "剧院",
];
export const prices = [
  0, 8000, 4800, 5400, 6500, 4600, 10000, 9000, 12000, 11000, 3600, 0, 8500,
];
export const jobs = [
  "",
  "",
  "烘焙师",
  "咖啡师",
  "厨师",
  "店员",
  "设计师",
  "工匠",
  "教师",
  "医生",
  "",
  "市政职员",
  "演员",
];
export const costs = [0, 0, 20, 26, 48, 32, 0, 0, 0, 15, 0, 0, 45];
export const traits = ["勤俭", "外向", "爱睡懒觉", "乐观", "勤奋", "内向"];
export const hobbies = ["散步", "阅读", "烘焙", "听音乐", "尝新菜", "喝咖啡"];
export const weathers = ["晴", "多云", "雨", "暴雨"];
export const clamp = (v, l = 0, h = 100) => Math.max(l, Math.min(h, v));
export const day = (s) => Math.floor(s.t / 1440);
export const season = (s) => Math.floor(day(s) / 7) % 4;
export const date = (t) =>
  "春夏秋冬"[Math.floor(t / 10080) % 4] +
  " " +
  ((Math.floor(t / 1440) % 7) + 1) +
  "日  周" +
  "一二三四五六日"[Math.floor(t / 1440) % 7];
export const time = (t) =>
  [Math.floor(t / 60) % 24, Math.floor(t % 60)]
    .map((n) => String(n).padStart(2, 0))
    .join(":");
export const money = (v) => "¥" + Math.round(v).toLocaleString("en-US");
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const living = (s) => s.people.filter((p) => !p.gone);
export const happy = (p) => Math.round((p.fun * 2 + p.energy + p.food) / 4);
export const average = (a) =>
  Math.round(a.reduce((v, n) => v + n, 0) / Math.max(1, a.length));
export const profession = (s, p) =>
  p.lastJob
    ? p.lastJob
    : p.age < 6
      ? "幼儿"
      : p.age < 18
        ? "学生"
        : p.age >= 65
          ? "退休"
          : jobs[s.lots[p.job]?.k] || "待业";
export const node = (i) => ({ x: X[i % 6], z: Z[Math.floor(i / 6)] });
export const roads = Array.from({ length: 36 }, (_, i) =>
  [i % 6 < 5 && [i, i + 1], i < 30 && [i, i + 6]].filter(Boolean),
).flat();
export const roadName = ([a, b]) =>
  a + 1 === b
    ? ["松山", "桂花", "钟楼", "南岸", "青石", "海滨"][Math.floor(a / 6)] +
      "路 · " +
      ((a % 6) + 1) +
      "段"
    : ["晨光", "银杏", "樱花", "灯塔", "东湖", "朝霞"][a % 6] +
      "街 · " +
      (Math.floor(a / 6) + 1) +
      "段";
const rand = (s) =>
  (s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const pick = (s, a) => a[Math.floor(rand(s) * a.length)];
export function log(s, msg, b, p, q) {
  const e = { t: s.t, msg, b, p: p?.id, q: q?.id, place: s.lots[b]?.name };
  s.news.unshift(e);
  if (s.news.length > 400) {
    (s.archive ??= []).push(s.news.pop());
  }
  for (let obj of [s.lots[b], p, q]) if (obj) obj.history.unshift(e);
}
function site(s, b, k) {
  Object.assign(b, {
    k,
    name:
      k === 11
        ? "钟楼市政厅"
        : k === 10 && b.id === 1
          ? "喷泉广场"
          : k === 0
            ? b.addr + "空地"
            : pick(s, [
                "小森",
                "白帆",
                "橘子",
                "海风",
                "云朵",
                "南枝",
                "晴空",
                "花间",
                "小熊",
                "日光",
                "蓝鲸",
                "木棉",
                "青禾",
                "星月",
                "豆沙",
                "红杉",
              ]) + kinds[k],
    age: 0,
    level: 1,
    owner: null,
    volume: 0,
    balance: 2400,
    sales: 0,
    visits: 0,
    yesterday: 0,
    profit: 0,
    closed: 0,
    style: Math.floor(rand(s) * 1000),
    value: 100,
  });
  s.rev++;
}
function layout(s) {
  function add(x, z, k, face = 1, street = 2, row = 3) {
    let b = {
      id: s.lots.length,
      x,
      z,
      face,
      street,
      row,
      addr:
        ["松山", "桂花", "樱花", "南岸", "青石", "海滨"][row] +
        "路 " +
        (s.lots.length + 1) +
        " 号",
      history: [],
    };
    s.lots.push(b);
    site(s, b, k);
  }
  add(-1, -5, 11, -1, 2, 2);
  add(-1, 3, 10);
  add(6, -5, 5, -1, 2, 2);
  add(6, 2, 3);
  add(-17, 17, 2, -1);
  add(-24, 17, 3, -1, 1);
  add(-17, -5, 4, -1, 2, 2);
  add(-24, -5, 8, -1, 1, 2);
  add(-6, -17, 9, 1, 2, 2);
  add(2, -17, 12, 1, 3, 2);
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 5; j++) {
      if (i === 2 && j === 2) continue;
      for (let f of [-1, 1])
        for (let side of [-1, 1]) {
          if (
            (i === 1 && j === 3 && f === -1) ||
            (i === 1 && j === 2 && f === -1) ||
            (i === 2 && j === 1 && f === 1)
          )
            continue;
          let x = (i === 2 ? -1 : (X[i] + X[i + 1]) / 2) + side * 4,
            z = (j - 2) * 22 + f * 4.7;
          add(
            x,
            z,
            i === 2 && j === 3 && f === -1
              ? 10
              : pick(s, [1, 1, 1, 1, 1, 1, 1, 6, 6, 7, 10, 0, 2, 4, 3, 1, 1]),
            f,
            i + (side > 0 ? 1 : 0),
            j + (f > 0 ? 1 : 0),
          );
        }
    }
}
function home(s) {
  return pick(
    s,
    s.lots.filter(
      (b) =>
        b.k === 1 &&
        s.people.filter((p) => !p.gone && p.home === b.id).length < 5 + b.level,
    ),
  );
}
function work(s, p) {
  if (p.age < 6 || p.age >= 65) return -1;
  const list = s.lots.filter(
    (b) => !b.closed && (p.age < 18 ? b.k === 8 : jobs[b.k]),
  );
  const count = (b) =>
    s.people.filter((q) => !q.gone && q.job === b.id && q.age >= 18).length;
  return (
    list.sort(
      (a, b) =>
        count(a) - count(b) ||
        dist(a, s.lots[p.home]) - dist(b, s.lots[p.home]),
    )[0]?.id ?? -1
  );
}
function spawn(s, h, age, parent) {
  let name;
  do {
    name =
      (parent?.name[0] ||
        pick(s, "林沈许可周朱梁江黎吴汪方陈徐高杨张夏唐陆顾何李陆")) +
      pick(s, "小一子沐云景木芷安亦明语清向晴晚知") +
      pick(s, "满川泉山安然夏阳秋书欣月禾星舟鱼雪远宁乐海");
  } while (name === "林小满" || s.people.some((p) => p.name === name));
  let p = {
    id: s.people.length,
    name,
    age,
    home: h.id,
    at: h.id,
    x: h.x,
    z: h.z,
    trait: pick(s, traits),
    hobby: pick(s, hobbies),
    color: Math.floor(rand(s) * 18),
    hair: Math.floor(rand(s) * 6),
    money: age ? Math.round(800 + rand(s) * 5500) : 0,
    wage: 0,
    energy: 90,
    fun: 80,
    food: 78,
    history: [],
    ties: {},
    parents: [],
    birthday: Math.floor(rand(s) * 28),
    shift: Math.floor(rand(s) * 95) - 45,
    path: [],
    status: "在家休息",
    target: h.id,
    action: "",
    met: {},
    late: 0,
  };
  p.job = work(s, p);
  s.people.push(p);
  return p;
}
export const stops = [13, 14, 15, 16, 22, 21, 20, 19];
export const line = (s) =>
  s.customLine?.length
    ? s.customLine
    : s.express
      ? [7, 8, 9, 10, 16, 22, 21, 20, 19, 13]
      : stops;
export function create(seed = Math.floor(Math.random() * 4294967296)) {
  const s = {
    version: 1,
    seed,
    t: 330,
    rev: 0,
    people: [],
    news: [],
    lots: [],
    buses: [],
    weather: 0,
    auto: true,
    tax: 12,
    budget: 86400,
    service: 2,
    festival: 0,
    upgrades: {},
    traffic: {},
    fares: 0,
    income: 0,
    expenses: 0,
    express: false,
    frequency: 3,
  };
  layout(s);
  if (s.lots.filter((b) => b.k === 1).length < 27) return create(s.seed);
  if (!s.lots.some((b) => !b.k)) site(s, s.lots.at(-1), 0);
  for (let i = 0; i < 156; i++)
    spawn(s, home(s), i === 0 ? 26 : Math.floor(rand(s) * 72) + 5);
  let p = s.people[0];
  Object.assign(p, {
    name: "林小满",
    job: 4,
    money: 3280,
    trait: "勤俭",
    hobby: "烘焙",
  });
  for (let p of s.people) {
    p.history.push({
      t: s.t,
      b: p.home,
      msg: "在" + s.lots[p.home].addr + "安家",
    });
    if (p.job >= 0)
      p.history.unshift({ t: s.t, b: p.job, msg: "加入" + s.lots[p.job].name });
  }
  for (let b of s.lots) if (b.k) log(s, b.name + " 落成", b.id);
  log(s, "晨钟响起，小城开启了新的一天", 0);
  for (; s.t < 510;) tick(s);
  return s;
}
// Roads use junction ids. Upgrades lower travel cost and raise capacity.
export function route(s, a, b, walk = false) {
  let d = { [a]: 0 },
    open = [a],
    prev = {};
  while (open.length) {
    open.sort((x, y) => d[y] - d[x]);
    let n = open.pop();
    if (n === b) break;
    for (let m of [
      n - 6,
      n + 6,
      n % 6 ? n - 1 : -1,
      n % 6 !== 5 ? n + 1 : -1,
    ]) {
      if (m < 0 || m >= 36) continue;
      let r = Math.min(m, n) + "-" + Math.max(m, n);
      if (!walk && s.pedestrian?.[r]) continue;
      let v =
        d[n] + dist(node(n), node(m)) * (!walk && s.upgrades[r] ? 0.67 : 1);
      if (v < (d[m] ?? Infinity)) {
        d[m] = v;
        prev[m] = n;
        open.push(m);
      }
    }
  }
  if (d[b] == null) return null;
  let out = [b];
  while (out[0] !== a) out.unshift(prev[out[0]]);
  return out;
}
export const junction = (b) => b.row * 6 + b.street;
const door = (b) => ({ x: b.x, z: b.z + b.face * (b.id === 1 ? 1 : 3.1) });
function lanes(ids, walk = false) {
  const out = [],
    offset = walk ? 2.92 : 1.04;
  for (let i = 1; i < ids.length; i++) {
    const a = node(ids[i - 1]),
      b = node(ids[i]),
      key = [ids[i - 1], ids[i]].sort((m, n) => m - n).join("-");
    const dx = Math.sign(b.x - a.x),
      dz = Math.sign(b.z - a.z);
    for (let f of [0, 1]) {
      let n = f ? b : a,
        step = f ? -2.65 : 2.65;
      out.push({
        x: n.x - dz * offset + dx * step,
        z: n.z + dx * offset + dz * step,
        key,
        signal: f === 1 ? (dx ? "x" : "z") : null,
      });
    }
  }
  return out;
}
function edge(b, walk) {
  return { x: b.x, z: Z[b.row] - b.face * (walk ? 2.88 : 1.04) };
}
function corner(b, walk) {
  return {
    ...edge(b, walk),
    x: X[b.street] + Math.sign(b.x - X[b.street]) * (walk ? 2.88 : 1.04),
  };
}
export const stopPos = (id) => ({
  x: node(id).x + (id % 6 === 5 ? -3.15 : 3.15),
  z: node(id).z + (id < 6 || (id >= 18 && id < 30) ? 2.95 : -2.95),
});
export function roadPlan(s, pair) {
  let k = pair.join("-");
  s.pedestrian ??= {};
  if (s.pedestrian[k]) {
    delete s.pedestrian[k];
    s.rev++;
    return "已恢复通车";
  }
  s.pedestrian[k] = true;
  if (!route(s, ...pair)) {
    delete s.pedestrian[k];
    return "这条路是唯一通道，需保留通车";
  }
  s.rev++;
  return "已改为步行街，新车次将绕行";
}
function trip(s, p, b, action) {
  let a = s.lots[p.at];
  if (!a || a === b) return;
  const ids = route(s, junction(a), junction(b)),
    far = dist(a, b) > 24;
  const bus =
    far &&
    s.frequency &&
    line(s).includes(ids[0]) &&
    line(s).includes(ids.at(-1)) &&
    ids.length > 1 &&
    (p.id % 3 !== 0 || p.money < 100);
  const atFootStreet = (lot) => {
    const start = junction(lot),
      end = start + Math.sign(lot.x - X[lot.street]);
    return s.pedestrian?.[[start, end].sort((x, y) => x - y).join("-")];
  };
  const car =
    !bus &&
    !atFootStreet(a) &&
    !atFootStreet(b) &&
    p.age >= 18 &&
    ((far && p.id % 3 !== 2) || s.weather >= 2 || p.id % 5 === 1) &&
    p.money > 45;
  p.mode = bus
    ? "公交"
    : car
      ? s.weather >= 2 || p.id % 4 === 0
        ? "出租车"
        : "私家车"
      : "步行";
  const angle = p.stroll?.angle;
  if (a.k !== 10 || angle == null) {
    p.x = door(a).x;
    p.z = door(a).z;
  }
  p.target = b.id;
  p.at = -1;
  p.action = action;
  p.status = "前往" + b.name;
  p.departed = s.t;
  p.stroll = null;
  p.path = [edge(a, !car), corner(a, !car)];
  if (a.id === 1) p.path = [{ x: -4.6, z: 7.9 }, corner(a, !car)];
  if (bus) {
    p.board = ids[0];
    p.exit = ids.at(-1);
    p.path.push(stopPos(p.board));
  } else {
    p.path.push(
      ...lanes(car ? ids : route(s, junction(a), junction(b), true), !car),
      corner(b, !car),
      edge(b, !car),
      door(b),
    );
    if (b.id === 1)
      p.path.splice(-2, 2, { x: -4.6, z: 7.9 }, { x: -4.45, z: 5 });
    if (car) {
      if (p.mode === "出租车") p.money -= 18;
      // Passengers walk between the entrance and curb.
      p.path[0].enter = true;
      p.path.at(-2).park = true;
      p.driving = false;
    }
  }
  // Walk around the fountain to the exit before joining the street.
  if (a.id === 1 && angle != null) {
    const arc = Math.atan2(Math.sin(2.61 - angle), Math.cos(2.61 - angle));
    const steps = Math.ceil(Math.abs(arc) / 0.25),
      radius = 3.55 + (p.id % 4) * 0.19;
    const points = Array.from({ length: steps }, (_, i) => {
      const u = angle + (arc * (i + 1)) / steps;
      return { x: a.x + radius * Math.cos(u), z: a.z + radius * Math.sin(u) };
    });
    p.path.unshift(...points);
  }
}
// Keep a gap to the preceding vehicle, using a snapshot of this minute's lane occupancy.
const queues = new WeakMap();
function advance(s, u, speed) {
  let next = u.path[0];
  if (!next) return;
  if (next.key && u.mode !== "步行") {
    const queue = queues.get(s)?.[next.key];
    if (queue && next.signal) {
      const here = dist(u, next);
      for (const v of queue) {
        if (v.unit === u || v.to.x !== next.x || v.to.z !== next.z) continue;
        const gap = here - v.remaining;
        if (gap > 0 || (gap === 0 && v.unit.id < u.id)) {
          let buffer =
            (u.mode === "公交车" ? 2.1 : 1.31) +
            (v.unit.mode === "公交车" ? 2.1 : 1.31);
          speed = Math.min(speed, Math.max(0, gap - buffer));
        }
      }
      if (speed === 0) return;
    }
    let cap = s.upgrades[next.key] ? 8 : 3;
    let n = s.traffic[next.key] || 1;
    speed *=
      Math.min(1, cap / n) *
      (s.weather === 3 ? 0.54 : s.weather === 2 ? 0.78 : 1) *
      (cap === 8 ? 1.32 : 1);
    if (
      next.signal &&
      dist(u, next) < 1.8 &&
      (next.signal === "x") !== s.t % 12 < 6
    )
      return;
  }
  while (u.path.length) {
    let v = u.path[0],
      l = dist(u, v);
    if (l > 0.01) u.rot = Math.atan2(v.x - u.x, v.z - u.z);
    if (l > speed) {
      u.x += ((v.x - u.x) * speed) / l;
      u.z += ((v.z - u.z) * speed) / l;
      break;
    }
    speed -= l;
    u.x = v.x;
    u.z = v.z;
    u.path.shift();
    if (v.enter) u.driving = true;
    if (v.park) u.driving = false;
  }
}
function alight(s, p, id) {
  let b = s.lots[p.target];
  p.bus = null;
  p.mode = "步行";
  p.path = [
    stopPos(id),
    ...lanes(route(s, id, junction(b), true), true),
    corner(b, true),
    edge(b, true),
    door(b),
  ];
  if (b.id === 1) p.path.splice(-2, 2, { x: -4.6, z: 7.9 }, { x: -4.45, z: 5 });
  p.status = "前往" + b.name;
}
function buses(s, people) {
  let ids = line(s);
  const count = s.t % 1440 >= 330 && s.t % 1440 < 1350 ? s.frequency : 0;
  while (s.buses.length < count) {
    let i = 0;
    while (s.buses.some((b) => b.id === i)) i++;
    let id = ids[Math.floor((i * ids.length) / count)];
    s.buses.push({
      id: i,
      ...node(id),
      stop: id,
      path: [],
      wait: 2,
      mode: "公交车",
      rides: 0,
    });
  }
  for (let bus of s.buses) {
    if (bus.path.length) advance(s, bus, 1.65);
    if (!bus.path.length) {
      for (let p of people) {
        if (
          p.bus === bus.id &&
          (p.exit === bus.stop || bus.id >= count || !ids.includes(p.exit))
        )
          alight(s, p, bus.stop);
        if (
          p.wait &&
          bus.id < count &&
          bus.stop === p.board &&
          ids.includes(p.exit) &&
          people.filter((q) => q.bus === bus.id).length < 18
        ) {
          p.bus = bus.id;
          p.wait = 0;
          p.status = "乘坐 1 路公交";
          bus.rides++;
          let fee = Math.min(2, p.money);
          p.money -= fee;
          s.budget += fee;
          s.fares += fee;
        }
      }
      if (bus.id >= count) continue;
      if (bus.wait-- <= 0) {
        let id = ids[(ids.indexOf(bus.stop) + 1) % ids.length];
        bus.path = lanes(route(s, bus.stop, id));
        bus.stop = id;
        bus.wait = 2;
      }
    }
    for (let p of people)
      if (p.bus === bus.id) {
        p.x = bus.x;
        p.z = bus.z;
      }
  }
  s.buses = s.buses.filter((b) => b.id < count || b.path.length);
}
// A stroll is part of the saved simulation. Visitors head to a free part
// of the path, rest, and continue at a pace determined by their activity.
function stroll(s, p, b) {
  const plaza = b.id === 1;
  if (!p.stroll) {
    p.stroll = {
      angle: plaza ? 2.61 : (b.face * Math.PI) / 2,
      remaining: 4 + (p.id % 13),
      rest: 0,
    };
  }
  let v = p.stroll;
  if (v.rest > 0) {
    v.rest--;
    return;
  }
  if (v.remaining === 0) {
    v.rest = p.status === "晨练" ? 2 : 9 + (p.id % 14);
    v.remaining = 9 + (p.id % 21);
    return;
  }
  v.remaining--;
  let r = plaza ? 3.55 + (p.id % 4) * 0.19 : 1.95;
  let direction = p.id % 2 ? 1 : -1;
  v.angle += (direction * (p.status === "晨练" ? 0.32 : 0.18)) / r;
  p.x = b.x + Math.cos(v.angle) * r;
  p.z = b.z + Math.sin(v.angle) * (plaza ? r : 1.4);
  p.rot = -v.angle + (direction < 0 ? Math.PI : 0);
}
function arrival(s, p) {
  let b = s.lots[p.target];
  p.at = b.id;
  p.mode = "";
  p.driving = false;
  p.status = p.action;
  p.arrived = s.t;
  if (p.departed != null) {
    p.lastTrip = s.t - p.departed;
    p.departed = null;
    if (p.job === b.id) p.commute = p.lastTrip;
  }
  if (p.action === "工作中" || p.action === "上课中") {
    if (p.job !== p.at || b.closed) {
      p.status = "在门口等候";
      return;
    }
    if (s.t % 1440 > start(s, p) + 15) {
      p.late++;
      p.fun = clamp(p.fun - 5);
      if (p.late === 1)
        log(s, p.name + " 第一次迟到，路上耽搁了好一会儿", p.at, p);
    }
  } else if (p.at !== p.home) {
    let cost = costs[b.k];
    if (b.k === 10) {
      p.stroll = null;
      stroll(s, p, b);
    }
    if (
      b.closed ||
      !b.k ||
      p.money < cost ||
      (cost &&
        !s.people.some(
          (q) =>
            !q.gone && q.at === b.id && q.job === b.id && q.status === "工作中",
        ))
    ) {
      p.status = "在门口等候";
      return;
    }
    p.money -= cost;
    b.sales += cost;
    b.balance += cost;
    b.visits++;
    p.fun = clamp(p.fun + (s.festival > s.t && b.id === 1 ? 35 : 20));
    if ([2, 3, 4].includes(b.k)) p.food = 100;
    if (b.k === 9) p.energy = 100;
    if (b.visits === 8) log(s, b.name + " 今天已经迎来八位访客", b.id, p);
    if (rand(s) < 0.18)
      p.history.unshift({
        p: p.id,
        t: s.t,
        b: b.id,
        msg: "来到" + b.name + "，" + p.status,
      });
  }
}
function start(s, p) {
  let k = s.lots[p.job]?.k;
  return (
    (k === 2 ? 390 : k === 4 || k === 12 ? 720 : k === 8 ? 510 : 540) + p.shift
  );
}
function decide(s, p) {
  const m = s.t % 1440,
    b = s.lots[p.at],
    job = s.lots[p.job],
    begin = start(s, p);
  const duty =
    job &&
    !job.closed &&
    (day(s) % 7 < 5 || costs[job.k]) &&
    m >=
      begin -
        Math.min(
          135,
          Math.max(p.trait === "爱睡懒觉" ? 32 : 80, (p.commute || 0) + 8),
        ) &&
    m < begin + (p.age < 18 ? 390 : 500);
  if (duty) {
    let action = p.age < 18 ? "上课中" : "工作中";
    if (p.at !== job.id) trip(s, p, job, action);
    else p.status = action;
    return;
  }
  if (
    m >= 394 + p.shift &&
    m < 550 &&
    s.weather < 2 &&
    p.age >= 18 &&
    p.at === p.home &&
    p.morning !== day(s) &&
    (p.hobby === "散步" || p.trait === "外向" || p.age >= 65 || begin > 640)
  ) {
    p.morning = day(s);
    p.next = s.t + 235;
    trip(s, p, s.lots[1], p.age >= 65 ? "晨练" : "逛早市");
    return;
  }
  let sleep = m < 365 + p.shift || m > 1310 + p.shift;
  if (!sleep && p.age >= 6) {
    if (p.at === 1 && m < 580 && ["晨练", "逛早市"].includes(p.status)) return;
    const morning = m < 470 && p.hobby === "散步" && s.weather < 2,
      free = m >= 590 && m < 1200;
    const festival = s.festival > s.t;
    let friend =
      s.people[
        Object.keys(p.ties).find(
          (i) =>
            !s.people[i].gone &&
            s.people[i].at >= 0 &&
            s.lots[s.people[i].at].k === 10,
        )
      ];
    if (
      p.at !== p.home &&
      !["上课中", "工作中"].includes(p.status) &&
      s.t - p.arrived < (p.status === "在门口等候" ? 15 : 75)
    ) {
      if (
        p.status === "在门口等候" &&
        b.k &&
        s.people.some(
          (q) =>
            !q.gone && q.at === b.id && q.job === b.id && q.status === "工作中",
        )
      )
        arrival(s, p);
      return;
    }
    if ((morning || free || festival) && s.t >= (p.next || 0)) {
      p.next = s.t + 140 + Math.floor(rand(s) * 160);
      let want = festival
        ? 10
        : p.energy < 20
          ? 9
          : morning
            ? 10
            : p.food < 55
              ? pick(s, [2, 3, 4])
              : [10, 5, 2, 12, 4, 3][hobbies.indexOf(p.hobby)];
      if (p.money < (p.trait === "勤俭" ? 1200 : 60)) want = 10;
      if (want === 10 && s.weather >= 2 && !festival)
        want = p.money > 60 ? 12 : -1;
      let places = s.lots.filter(
        (v) =>
          v.k === want &&
          !v.closed &&
          v !== b &&
          (!costs[v.k] ||
            s.people.some(
              (q) =>
                !q.gone &&
                q.at === v.id &&
                q.job === v.id &&
                q.status === "工作中",
            )),
      );
      places.sort((x, y) => dist(x, b) / x.level - dist(y, b) / y.level);
      let dest = festival
        ? s.lots[1]
        : day(s) % 7 >= 5 && friend
          ? s.lots[friend.at]
          : pick(s, places.slice(0, 2));
      if (dest && dest !== b) {
        trip(
          s,
          p,
          dest,
          festival
            ? "参加音乐节"
            : dest.k === 10
              ? "散步赏花"
              : dest.k === 9
                ? "就诊"
                : dest.k === 12
                  ? "看演出"
                  : dest.k === 5
                    ? "选书"
                    : "享用餐点",
        );
        return;
      }
    }
  }
  if (p.at !== p.home) trip(s, p, s.lots[p.home], "在家休息");
  else p.status = sleep ? "睡梦中" : "在家休息";
}
function meet(s, a, b) {
  if (!b || a === b) return;
  let n = (a.met[b.id] || 0) + 1;
  a.met[b.id] = b.met[a.id] = n;
  if (n >= 2 && !a.ties[b.id]) {
    a.ties[b.id] = b.ties[a.id] = "朋友";
    log(
      s,
      a.name + " 和 " + b.name + " 在" + s.lots[a.at].name + " 成了朋友",
      a.at,
      a,
      b,
    );
  }
  if (
    n > 4 &&
    a.age >= 20 &&
    b.age >= 20 &&
    Math.abs(a.age - b.age) < 14 &&
    a.partner == null &&
    b.partner == null &&
    a.ties[b.id] === "朋友" &&
    !a.parents.some((i) => b.parents.includes(i)) &&
    !a.parents.includes(b.id) &&
    !b.parents.includes(a.id)
  ) {
    a.partner = b.id;
    b.partner = a.id;
    a.ties[b.id] = b.ties[a.id] = "恋人";
    a.since = b.since = day(s);
    log(s, a.name + " 和 " + b.name + " 开始交往", a.at, a, b);
  }
}
// Local producers sell a fraction of yesterday's retail turnover in supplies.
// Output requires staffed hours. Unfilled orders go to outside suppliers.
function settleOrders(s, list) {
  const producers = s.lots.filter((b) => b.k === 7 || b.k === 6);
  const capacity = new Map(producers.map((b) => [b.id, 0]));
  for (let p of list)
    if (capacity.has(p.job)) {
      capacity.set(
        p.job,
        capacity.get(p.job) +
          Math.round((p.minutes || 0) * 0.28 * s.lots[p.job].level),
      );
    }
  let demand = 0,
    local = 0;
  for (let b of s.lots) {
    if (!costs[b.k] || !b.sales) continue;
    let order = Math.round(b.sales * 0.16);
    demand += order;
    b.balance -= order;
    b.supply = order;
    for (let seller of producers
      .slice()
      .sort((a, c) => dist(a, b) - dist(c, b))) {
      let paid = Math.min(order, capacity.get(seller.id));
      if (paid) {
        seller.balance += paid;
        seller.sales += paid;
        local += paid;
        order -= paid;
        capacity.set(seller.id, capacity.get(seller.id) - paid);
      }
      if (!order) break;
    }
  }
  s.market = { demand, local };
}
function entrepreneurship(s, list) {
  const empty = s.lots.find((b) => !b.k && b.age > 2);
  if (!empty) return;
  const founder = list
    .filter(
      (p) =>
        p.age >= 21 &&
        p.age < 63 &&
        p.money >= 5400 &&
        [2, 3, 4, 5].includes(s.lots[p.job]?.k) &&
        !s.lots.some((b) => b.owner === p.id),
    )
    .sort((a, b) => b.money - a.money)[0];
  if (!founder) return;
  const kind = s.lots[founder.job].k;
  if (
    s.lots
      .filter((b) => b.k === kind && !b.closed)
      .some((b) => dist(b, empty) < 18)
  )
    return;
  founder.money -= 3600;
  site(s, empty, kind);
  empty.owner = founder.id;
  empty.name = founder.name.slice(1) + "的" + kinds[kind];
  founder.job = empty.id;
  log(
    s,
    founder.name + " 拿出积蓄，在" + empty.addr + "开了自己的" + kinds[kind],
    empty.id,
    founder,
  );
}
function midnight(s, list) {
  let d = day(s);
  if (s.auto) {
    s.weather = pick(s, [0, 0, 0, 1, 1, 2, 3]);
    if (s.weather === 3) log(s, "暴雨来袭，公交和汽车减速通行", 1);
  }
  s.income = s.fares;
  s.fares = 0;
  s.expenses = 40 * s.service + s.frequency * 20;
  s.budget -= s.expenses;
  if (s.budget < 0) s.service = 0;
  settleOrders(s, list);
  for (let b of s.lots) {
    b.age++;
    b.yesterday = b.visits;
    b.visits = 0;
    b.volume = b.sales;
    b.profit = b.sales - (b.supply || 0);
    b.supply = 0;
    b.sales = 0;
    b.value = Math.round(
      80 +
        10 * b.level +
        Math.max(0, 20 - b.age / 10) +
        s.lots.filter((v) => v.k === 10 && dist(b, v) < 19).length * 15 +
        (s.frequency && line(s).includes(junction(b)) ? 14 : 0),
    );
    if (!b.k && b.age > 6 && rand(s) < 0.035) {
      site(s, b, pick(s, [1, 3, 6, 4]));
      log(s, b.name + " 在" + b.addr + "建成", b.id);
    }
    if (b.closed && d - b.closed > 4 && rand(s) < 0.15) {
      site(s, b, pick(s, [2, 4, 5, 6, 7]));
      log(s, b.name + " 在旧址开业", b.id);
    }
    if (b.k && b.age > 180 && b.balance > 1200) {
      b.age = 0;
      b.balance -= 800;
      log(s, b.name + " 完成翻新", b.id);
    }
  }
  for (let p of list) {
    const b = s.lots[p.job],
      h = s.lots[p.home];
    let gross = Math.round(
      (p.minutes || 0) * (p.trait === "勤奋" ? 0.34 : 0.3),
    );
    if (b && gross) {
      let tax = Math.round((gross * s.tax) / 100);
      s.budget += tax;
      s.income += tax;
      p.money += gross - tax;
      if (costs[b.k] && b.k !== 9) {
        b.balance -= gross;
        b.profit -= gross;
      } else if ([6, 7].includes(b.k)) {
        let exports = Math.round(gross * 0.95);
        b.volume += exports;
        b.balance += exports - gross;
        b.profit += exports - gross;
      } else {
        s.budget -= gross;
        s.expenses += gross;
      }
    }
    p.wage = gross;
    p.minutes = 0;
    if (p.age >= 18) {
      p.rent = Math.round(h.value * 0.32);
      p.money = Math.max(0, p.money - p.rent);
    }
    p.aid = s.aid && p.age >= 18 && p.money < 450 && s.budget > 100 ? 60 : 0;
    if (p.aid) {
      p.money += p.aid;
      s.budget -= p.aid;
      s.expenses += p.aid;
    }
    if (p.age >= 65) p.money += 48;
    p.fun = clamp(p.fun + s.service * 3 - (p.money < 80 ? 14 : 5));
    if (d % 28 === p.birthday) {
      p.age++;
      if ([6, 18, 65].includes(p.age)) {
        p.job = work(s, p);
        log(
          s,
          p.name +
            (p.age === 6
              ? " 入学了"
              : p.age === 18
                ? " 毕业了，开始独立生活"
                : " 光荣退休"),
          h.id,
          p,
        );
      }
      if (p.age > 80 && rand(s) < 0.17) {
        depart(s, p, " 走完了 " + p.age + " 年的人生");
        continue;
      }
    }
    if (
      p.age >= 6 &&
      p.age < 65 &&
      (p.job < 0 || (s.lots[p.job]?.owner !== p.id && rand(s) < 0.004))
    ) {
      let id = work(s, p);
      if (id >= 0 && id !== p.job) {
        p.job = id;
        log(s, p.name + " 来到" + s.lots[id].name + "报到", id, p);
      }
    }
    let q = s.people[p.partner];
    if (q && !q.gone && p.id < q.id) {
      if (p.ties[q.id] === "恋人" && d - p.since > 6) {
        p.ties[q.id] = q.ties[p.id] = "伴侣";
        q.home = p.home;
        log(s, p.name + " 和 " + q.name + " 结婚了", p.home, p, q);
      } else if (
        p.ties[q.id] === "伴侣" &&
        p.age < 45 &&
        q.age < 45 &&
        rand(s) < 0.007 &&
        list.length < 260
      ) {
        let baby = spawn(s, h, 0, p);
        baby.parents = [p.id, q.id];
        baby.birthday = d % 28;
        for (let r of [p, q]) {
          baby.ties[r.id] = "父母";
          r.ties[baby.id] = "孩子";
        }
        log(
          s,
          p.name + " 和 " + q.name + " 迎来了宝宝 " + baby.name,
          p.home,
          baby,
          p,
        );
      }
    }
    if (p.money > 6800 && !q && rand(s) < 0.14) {
      let dest = home(s);
      if (
        dest &&
        (dest.value > h.value ||
          (p.job >= 0 &&
            dist(dest, s.lots[p.job]) + 18 < dist(h, s.lots[p.job])))
      ) {
        p.home = dest.id;
        p.money -= 1200;
        log(s, p.name + " 攒够了钱，搬进" + dest.addr, dest.id, p);
      }
    }
    if (p.age >= 18 && p.age < 65 && !p.money && !q && rand(s) < 0.08)
      depart(s, p, " 离开小城去寻找机会");
  }
  for (let b of s.lots)
    if (!b.closed && jobs[b.k]) {
      if (costs[b.k] && b.k !== 9) {
        b.balance -= 38;
        b.profit -= 38;
      }
      if (b.owner != null) {
        let owner = s.people[b.owner];
        if (owner.gone || owner.age >= 65 || b.balance < 0) {
          b.owner = null;
        } else if (b.profit > 0) {
          let share = Math.floor(b.profit / 3);
          owner.money += share;
          b.balance -= share;
        }
      }
      if (b.balance < 0) {
        s.rev++;
        b.closed = d;
        log(s, b.name + " 长期亏损，停止营业", b.id);
        layoff(s, b);
      } else if (b.balance > 4400 && b.level < 3) {
        b.level++;
        b.balance -= 2200;
        s.rev++;
        log(s, b.name + " 扩建至 " + b.level + " 级", b.id);
      }
    }
  entrepreneurship(s, list);
  if (list.length < 220 && rand(s) < 0.42) {
    let h = home(s);
    if (h) {
      let p = spawn(s, h, 20 + Math.floor(rand(s) * 30));
      log(s, p.name + " 搬到了" + h.addr, h.id, p);
    }
  }
}
function depart(s, p, msg) {
  p.gone = day(s);
  p.lastJob = profession(s, p);
  p.lastHome = s.lots[p.home].addr;
  if (p.partner != null) s.people[p.partner].partner = null;
  if (p.age > 80) {
    p.deceased = true;
    let heirs = s.people.filter((q) => !q.gone && q.parents.includes(p.id));
    if (!heirs.length && p.partner != null && !s.people[p.partner].gone)
      heirs = [s.people[p.partner]];
    const share = heirs.length ? Math.floor(p.money / heirs.length) : 0;
    for (let q of heirs) {
      q.money += share;
      p.money -= share;
      log(
        s,
        q.name + " 继承了 " + p.name + " 留下的 " + money(share),
        q.home,
        q,
        p,
      );
    }
  }
  log(s, p.name + msg, p.home, p);
}
function layoff(s, b) {
  for (let p of living(s))
    if (p.job === b.id) {
      p.job = -1;
      p.fun = clamp(p.fun - 16);
      log(s, p.name + " 离开了" + b.name, b.id, p);
    }
}
export function build(s, b, k) {
  let price = k === b.k ? 2200 : k ? prices[k] : 800;
  if (s.budget < price) return "市库余额不足";
  if (b.id < 2 || k === 11) return "保留地标";
  if (k === b.k) {
    if (b.closed) {
      b.closed = 0;
      b.balance = 2200;
      log(s, b.name + " 获得注资，重新营业", b.id);
    } else {
      if (!k || b.level === 3) return "无法继续扩建";
      b.level++;
      log(s, b.name + " 完成翻新扩建", b.id);
    }
    b.age = 0;
    s.rev++;
  } else {
    if (b.k && k) return "请先拆除原建筑";
    if (living(s).some((p) => p.home === b.id))
      return "还有居民在这里生活，暂不能拆除";
    layoff(s, b);
    let old = b.name;
    site(s, b, k);
    log(s, k ? b.name + " 新建落成" : old + " 已拆除", b.id);
  }
  if (k && jobs[k] && !b.closed && !living(s).some((p) => p.job === b.id)) {
    let person = living(s)
      .filter(
        (p) =>
          p.age >= 18 &&
          p.age < 65 &&
          (p.job < 0 ||
            s.people.filter((q) => !q.gone && q.job === p.job).length >= 3),
      )
      .sort((a, b) => a.job - b.job)[0];
    if (person) {
      person.job = b.id;
      log(s, person.name + " 入职" + b.name, b.id, person);
    }
  }
  s.budget -= price;
  return "操作完成";
}
// A stray visits the square. Familiar visitors can earn its trust over days.
function catLife(s, list) {
  const cat = (s.cat ??= { trust: {}, at: 1 });
  let owner = s.people[cat.owner];
  if (owner?.gone) {
    const next =
      list.find((p) => p.parents.includes(owner.id)) || s.people[owner.partner];
    cat.owner = next && !next.gone ? next.id : null;
    cat.trust = {};
    if (cat.owner != null)
      log(s, next.name + " 接过了照料小橘的责任", next.home, next);
    owner = s.people[cat.owner];
  }
  if (owner) {
    cat.at = owner.at === 1 ? 1 : owner.home;
    if (owner.at === cat.at) owner.fun = clamp(owner.fun + 1);
    return;
  }
  cat.at = 1;
  for (const p of list) {
    if (p.at !== 1 || p.age < 18 || p.money < 60 || p.fed === day(s)) continue;
    if (!["散步", "烘焙"].includes(p.hobby) && p.trait !== "外向") continue;
    p.fed = day(s);
    p.money -= 3;
    p.fun = clamp(p.fun + 4);
    const count = (cat.trust[p.id] = (cat.trust[p.id] || 0) + 1);
    if (count === 1)
      p.history.unshift({
        b: 1,
        p: p.id,
        t: s.t,
        msg: "在喷泉边认识了流浪猫小橘，给它买了一点吃的",
      });
    if (count >= 4) {
      cat.owner = p.id;
      log(s, p.name + " 好几次照顾小橘，今天终于把它领回家了", 1, p);
      return;
    }
  }
}
export function tick(s) {
  s.t++;
  const list = living(s);
  if (s.t % 1440 === 0) midnight(s, list);
  s.traffic = {};
  let lanesNow = {};
  queues.set(s, lanesNow);
  for (let u of [...s.buses, ...list]) {
    let to = u.path[0],
      key = to?.key;
    if (key && u.mode !== "步行") {
      s.traffic[key] = (s.traffic[key] || 0) + 1;
      (lanesNow[key] ??= []).push({ unit: u, to, remaining: dist(u, to) });
    }
  }
  buses(s, list);
  const groups = {};
  for (let p of list) {
    if (p.gone) continue;
    if (p.path.length) {
      advance(s, p, p.driving ? 1.85 : 0.61);
      if (!p.path.length) {
        if (p.mode === "公交") {
          p.wait = s.t;
          p.status = "等候 1 路公交";
        } else arrival(s, p);
      }
    } else if (p.wait) {
      if (s.t - p.wait > 100 || !s.frequency || !line(s).includes(p.board)) {
        p.wait = 0;
        alight(s, p, p.board);
      }
    } else if (p.bus == null) {
      if (s.lots[p.at]?.k === 10) stroll(s, p, s.lots[p.at]);
      if ((s.t + p.id) % 6 === 0) decide(s, p);
      if (p.status === "工作中" && p.at === p.job && p.age >= 18)
        p.minutes = (p.minutes || 0) + 1;
      if (s.t % 120 === 0 && p.at >= 0 && p.at !== p.home)
        (groups[p.at] ??= []).push(p);
    }
    if (s.t % 30 === 0) {
      p.food = clamp(p.food + (p.at === p.home ? 7 : -2));
      p.energy = clamp(
        p.energy + (p.status === "睡梦中" ? 7 : p.at === p.home ? 1 : -2),
      );
      p.fun = clamp(
        p.fun +
          (p.status === "睡梦中"
            ? 1
            : p.at < 0 || p.status === "工作中"
              ? -1
              : 0),
      );
    }
  }
  if (s.t % 60 === 0) catLife(s, list);
  for (let group of Object.values(groups))
    if (group.length > 1) meet(s, pick(s, group), pick(s, group));
}
