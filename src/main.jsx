import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Settings,
  Users,
  Smile,
  X,
  Pause,
  Play,
  FastForward,
  Plus,
  Minus,
  Star,
  Cloud,
  CloudRain,
  CloudLightning,
  Moon,
  MapPin,
  Footprints,
  Focus,
  ChevronRight,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  create,
  tick,
  day,
  date,
  time,
  roadPlan,
  living,
  happy,
  average,
  profession,
  money,
  kinds,
  build,
  prices,
  roads,
  roadName,
  node,
  dist,
  log,
  weathers,
  line,
} from "./city.js";
import { view } from "./view.js";
import { slot, sound } from "./storage.js";
import "./style.css";
let s = (await slot("auto").catch(() => null)) || create(),
  rate = 1,
  previous = 1,
  acc = 0,
  panel = "",
  selected = null,
  toast = "",
  expires = 0,
  audio = false,
  detail = null,
  where = null;
let root = createRoot(document.querySelector("#root"));
let c = view(document.querySelector("canvas"), (item, point) => {
  if (c.movie) {
    c.movie = false;
    refresh();
    return;
  }
  if (panel === "建造" && point) {
    let b = s.lots.reduce((a, b) => (dist(point, b) < dist(point, a) ? b : a));
    if (item?.type === "lot") b = s.lots[item.id];
    if ((dist(b, point) < 9 || item?.type === "lot") && b.id >= 2) {
      where = b.id;
      c.selected = { type: "lot", id: b.id };
      refresh();
      return;
    }
  }
  if (item) select(item.type, item.id, false);
  else close();
});
let slow = 0;
function refresh() {
  root.render(<App />);
}
function message(msg) {
  toast = msg;
  expires = performance.now() + 2700;
  refresh();
}
function close() {
  panel = "";
  c.selected = selected = null;
  detail = null;
  c.follow = null;
  refresh();
}
function open(name) {
  close();
  panel = name;
  refresh();
}
function select(type, id, focus = true) {
  panel = type;
  c.selected = selected = { type, id };
  c.follow = null;
  if (focus) c.focus(type, id);
  refresh();
}
function pause() {
  rate = rate ? 0 : previous;
  refresh();
}
function speed(n) {
  previous = rate = n;
  refresh();
}
function follow() {
  if (c.follow) c.follow = null;
  else c.focus(selected.type, selected.id, true);
  refresh();
}
function movie() {
  close();
  c.walk = false;
  c.movie = true;
  c.y = 3;
  refresh();
}
function walk() {
  close();
  if (c.walk) c.reset();
  else
    Object.assign(c, {
      x: -2.65,
      z: 8.4,
      y: 1.75,
      pitch: -0.23,
      yaw: -0.19,
      d: 0,
      walk: true,
      movie: false,
    });
  refresh();
}
function save(auto = false) {
  slot(auto ? "auto" : "manual", s)
    .then(() => {
      if (!auto) message("已保存独立存档");
    })
    .catch(() => message("存档失败，请检查浏览器存储空间"));
}
function replace(state) {
  s = state;
  c.layer = 0;
  s.seed0 = Date.now();
  acc = 0;
  speed(1);
  where = null;
  c.reset();
  close();
  save(true);
}
window.addEventListener("keydown", (e) => {
  if (["INPUT", "SELECT"].includes(e.target.tagName)) {
    if (e.key === "Escape") e.target.blur();
    return;
  }
  if (e.key === "Escape") {
    if (c.movie) c.movie = false;
    else if (c.walk) c.reset();
    else close();
    refresh();
  }
  if (e.code === "Space") {
    e.preventDefault();
    if (!e.repeat) pause();
  }
  if (e.code === "KeyF" && !e.repeat) walk();
  if (e.code === "KeyC" && !e.repeat) {
    if (c.movie) {
      c.movie = false;
      refresh();
    } else movie();
  }
});
setInterval(() => save(true), 30000);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) save(true);
});
window.addEventListener("pagehide", () => save(true));
function Icon({ i }) {
  return (
    <i
      className="art"
      style={{
        backgroundPosition:
          ((i % 4) * 100) / 3 + "% " + Math.floor(i / 4) * 100 + "%",
      }}
    />
  );
}
function HUD({ list }) {
  let W = [
    s.t % 1440 < 360 || s.t % 1440 > 1140 ? Moon : null,
    Cloud,
    CloudRain,
    CloudLightning,
  ][s.weather];
  return (
    <>
      <div className="top">
        <button
          className="logo plate"
          onClick={() => {
            c.reset();
            close();
          }}
          title="回到广场"
        >
          <Icon i={0} />
          <span>
            小小人间<small>MINICITY</small>
          </span>
        </button>
        <div className="plate clock">
          <button className="date" onClick={() => open("市政")}>
            {W ? <W /> : <Icon i={7} />}
            <span>{date(s.t)}</span> <b>{time(s.t)}</b>
          </button>
          <em />
          <button
            title="暂停 · 空格"
            className={!rate ? "on" : ""}
            onClick={() => {
              rate = 0;
              refresh();
            }}
          >
            <Pause fill="currentColor" />
          </button>
          <button
            title="正常速度"
            className={rate === 1 ? "on" : ""}
            onClick={() => speed(1)}
          >
            <Play fill="currentColor" />
          </button>
          <button
            title="快进 · 再点加速"
            className={rate > 1 ? "on fast" : ""}
            onClick={() => speed({ 8: 60, 60: 600, 600: 3600 }[rate] || 8)}
          >
            {rate > 1 ? rate + "×" : <FastForward fill="currentColor" />}
          </button>
        </div>
        <button className="plate stats" onClick={() => open("市政")}>
          <Users fill="#149899" color="#149899" />
          {list.length}
          <em />
          <strong>¥</strong>
          {money(s.budget)}
          <em />
          <Smile
            style={{ background: "#ff7755", borderRadius: "50%" }}
            fill="none"
            color="white"
          />
          {average(list.map(happy))}%
        </button>
        <button
          className="plate gear"
          title="设置与存档"
          onClick={() => open("设置")}
        >
          <Settings fill="#5e3d26" color="#fff3dc" />
        </button>
      </div>
      <nav className="plate">
        {["居民", "日记", "建造", "市政", "图层", "电影"].map((n, i) => (
          <button
            key={n}
            className={panel === n ? "active" : ""}
            onClick={() =>
              i === 5 ? movie() : panel === n ? close() : open(n)
            }
          >
            <Icon i={i + 1} />
            {n}
          </button>
        ))}
      </nav>
      <div className="tools">
        <button
          className="compass plate"
          title="回到广场"
          onClick={() => {
            c.reset();
            close();
          }}
        >
          <div
            style={{ transform: "rotate(" + (-c.yaw * 180) / Math.PI + "deg)" }}
          >
            <span>N</span>
            <span>E</span>
            <span>S</span>
            <span>W</span>
            <i />
          </div>
        </button>
        <div className="plate zoom">
          <button title="拉近" onClick={() => c.zoom(0.76)}>
            <Plus />
          </button>
          <button title="拉远" onClick={() => c.zoom(1.32)}>
            <Minus />
          </button>
        </div>
      </div>
      {c.walk && (
        <button className="plate hint" onClick={walk}>
          WASD 移动 · 拖动转向 · 退出漫步 ×
        </button>
      )}
      {c.layer > 0 && (
        <button
          className="plate layer"
          onClick={() => {
            c.layer = 0;
            refresh();
          }}
        >
          {layers[c.layer]} · 关闭 ×
        </button>
      )}
      {performance.now() < expires && (
        <div className="plate toast">{toast}</div>
      )}
    </>
  );
}
function Person({ id, extra }) {
  let p = s.people[id];
  return (
    <button className="row" onClick={() => select("person", id)}>
      <i
        className="head"
        style={{ background: "hsl(" + p.color * 39 + " 58% 58%)" }}
      >
        {p.name[0]}
      </i>
      <span>
        {p.name}
        {p.star ? " ★" : ""}
        <small>
          {p.age} 岁 · {profession(s, p)}
        </small>
      </span>
      <small>{p.gone ? "已离开" : extra || p.status}</small>
      <ChevronRight />
    </button>
  );
}
function Lot({ id, label }) {
  let b = s.lots[id];
  return b ? (
    <button className="row" onClick={() => select("lot", id)}>
      <MapPin />
      {label} {b.name}
      <small>{b.addr}</small>
    </button>
  ) : null;
}
function Directory({ list }) {
  const [q, search] = useState(""),
    [tab, set] = useState(0);
  const items = [
    list,
    s.people.filter((p) => p.star),
    list.filter((p) => p.at < 0),
    s.people.filter((p) => p.gone),
  ][tab];
  return (
    <>
      <input
        placeholder="搜姓名或职业"
        value={q}
        onChange={(e) => search(e.target.value)}
      />
      <div className="buttons">
        {["全城", "收藏", "出行", "往昔"].map((n, i) => (
          <button
            key={i}
            className={tab === i ? "active" : ""}
            onClick={() => set(i)}
          >
            {n}
          </button>
        ))}
      </div>
      {items
        .filter((p) => p.name.includes(q) || profession(s, p).includes(q))
        .map((p) => (
          <Person key={p.id} id={p.id} />
        ))}
      {!items.length && <p>这里还没有记录</p>}
    </>
  );
}
function History({ arr, city = false }) {
  const [limit, setLimit] = useState(30);
  const [q, search] = useState("");
  const [stars, setStars] = useState(false);
  let entries =
    city && s.archive?.length ? [...arr, ...s.archive.slice().reverse()] : arr;
  if (q || stars)
    entries = entries.filter(
      (e) =>
        (!stars || s.people[e.p]?.star || s.people[e.q]?.star) &&
        (!q ||
          [e.msg, e.place, s.people[e.p]?.name, s.people[e.q]?.name].some(
            (str) => str?.includes(q),
          )),
    );
  return (
    <>
      {city && (
        <>
          <input
            type="search"
            placeholder="搜索居民、场所或事件"
            value={q}
            onChange={(e) => {
              search(e.target.value);
              setLimit(30);
            }}
          />
          <div className="buttons">
            <button
              className={!stars ? "active" : ""}
              onClick={() => setStars(false)}
            >
              全城往事
            </button>
            <button
              className={stars ? "active" : ""}
              onClick={() => setStars(true)}
            >
              收藏居民
            </button>
          </div>
        </>
      )}
      {!entries.length && <p>还没有相关记录</p>}
      {entries.slice(0, limit).map((e, i) => (
        <button
          className="entry"
          key={i}
          onClick={() => {
            detail = e;
            panel = "往事";
            c.follow = null;
            c.selected = { type: "lot", id: e.b };
            c.focus("lot", e.b);
            refresh();
          }}
        >
          <small>
            第 {Math.floor(e.t / 40320) + 1} 年 · {date(e.t)}　{time(e.t)}
          </small>
          {e.msg}
        </button>
      ))}
      {entries.length > limit && (
        <button className="action" onClick={() => setLimit(limit + 30)}>
          更多往事 · 还有 {entries.length - limit} 条
        </button>
      )}
    </>
  );
}
function Profile({ p }) {
  let mood = happy(p),
    wish =
      p.age < 6
        ? "和家人一起出去玩"
        : p.age < 18
          ? "放学后和朋友一起去公园"
          : p.money < 1200
            ? "存一点钱，日子过得宽裕些"
            : p.age >= 65
              ? "和老朋友常聚聚"
              : p.job < 0
                ? "找到一份合适的工作"
                : "搬进更舒适的家";
  return (
    <>
      <h2>
        {p.name}　{p.age} 岁
      </h2>
      <p>
        {profession(s, p)}　·　{p.trait}　·　喜欢{p.hobby}
      </p>
      <div className="buttons">
        {!p.gone && (
          <button className="primary" onClick={follow}>
            <Focus />
            {c.follow ? "停止跟随" : "跟随"}
          </button>
        )}
        <button
          onClick={() => {
            p.star = !p.star;
            refresh();
          }}
        >
          <Star fill={p.star ? "orange" : "none"} />
          {p.star ? "已收藏" : "收藏"}
        </button>
        <button onClick={() => open("居民")}>名册</button>
      </div>
      {p.gone ? (
        <h3>
          第 {p.gone + 1} 天{p.deceased ? "离世" : "离开了小城"}
        </h3>
      ) : (
        <>
          <h3>
            {p.status}{" "}
            {p.at < 0 && !p.wait && p.bus == null ? " · " + p.mode : ""}
          </h3>
          <blockquote>
            「
            {p.energy < 32
              ? "今天真累，想早点回家。"
              : p.wait
                ? "下一班车快来吧，可别迟到了。"
                : p.food < 42
                  ? "想念刚烤好的面包。"
                  : s.weather >= 2
                    ? "等雨停了，就去河边走走吧。"
                    : p.status === "工作中"
                      ? "今天也要把手头的事做好。"
                      : "今天想抽点时间" + p.hobby + "。"}
            」
          </blockquote>
          <p>
            心情 {mood}%　精力 {p.energy}%　饱腹 {p.food}%
          </p>
          <p>心愿 · {wish}</p>
          <p>
            存款 {money(p.money)}　昨日工资 {money(p.wage)}
            <br />
            累计迟到 {p.late} 次
            {p.commute != null ? " · 上次通勤 " + p.commute + " 分钟" : ""}
            {p.rent != null && (
              <>
                <br />
                昨日房租 {money(p.rent)}
                {p.aid ? " · 补助 " + money(p.aid) : ""}
              </>
            )}
          </p>
          {s.cat?.owner === p.id ? (
            <p>家里的猫 · 小橘</p>
          ) : (
            s.cat?.trust[p.id] > 0 && (
              <p>在广场喂过小橘 {s.cat.trust[p.id]} 次</p>
            )
          )}
          {p.bus != null && (
            <button className="action" onClick={() => select("bus", p.bus)}>
              查看 1 路 · {p.bus + 1} 号车
            </button>
          )}
          {p.at < 0 ? (
            <Lot id={p.target} label="目的地" />
          ) : (
            p.at !== p.home &&
            p.at !== p.job && <Lot id={p.at} label="所在地点" />
          )}
        </>
      )}
      {p.gone ? (
        <p>曾住在 {p.lastHome || s.lots[p.home]?.addr}</p>
      ) : (
        <>
          <Lot id={p.home} label="家" />
          <Lot id={p.job} label={p.age < 18 ? "学校" : "单位"} />
          {s.lots
            .filter((b) => b.owner === p.id)
            .map((b) => (
              <Lot key={b.id} id={b.id} label="经营" />
            ))}
        </>
      )}
      <h3>亲友 · {Object.keys(p.ties).length}</h3>
      {Object.entries(p.ties).map(([id, t]) => (
        <Person key={id} id={+id} extra={t} />
      ))}
      <h3>人生轨迹</h3>
      <History arr={p.history} />
      <p>在 {s.lots[p.home]?.addr} 留下生活的足迹</p>
    </>
  );
}
function Building({ b, list }) {
  return (
    <>
      <h2>{b.name}</h2>
      <p>
        {b.addr} · {kinds[b.k]} · {b.level} 级<br />
        建成 {b.age} 天　地价指数 {b.value}
      </p>
      <p>
        {b.closed ? "已停业" : b.k ? "使用中" : "可建设"}　今日到访 {b.visits}{" "}
        人
      </p>
      {b.k !== 1 && b.k !== 10 && b.k !== 0 && (
        <p>
          今日营收 {money(b.sales)}　结余 {money(b.balance)}
          <br />
          昨日营收 {money(b.volume || 0)}　损益 {money(b.profit)}
        </p>
      )}
      {b.owner != null && <Person id={b.owner} extra="店主" />}
      {b.id >= 2 && (
        <button
          className="action"
          onClick={() => {
            where = b.id;
            open("建造");
          }}
        >
          管理地块
        </button>
      )}
      {["在场", "居住", "工作与就读"].map((n, i) => {
        let people = list.filter((p) => [p.at, p.home, p.job][i] === b.id);
        return people.length ? (
          <section key={i}>
            <h3>
              {n} · {people.length}
            </h3>
            {people.map((p) => (
              <Person id={p.id} key={p.id} />
            ))}
          </section>
        ) : null;
      })}
      {s.cat?.at === b.id && (
        <>
          <h3>小橘 · {s.cat.owner != null ? "家猫" : "流浪猫"}</h3>
          {s.cat.owner != null ? (
            <Person id={s.cat.owner} extra="领养人" />
          ) : (
            <p>已有 {Object.keys(s.cat.trust).length} 人喂过它</p>
          )}
        </>
      )}
      <h3>建筑历史</h3>
      <History arr={b.history} />
    </>
  );
}
function RoadPlanner() {
  const [id, choose] = useState(0);
  const pair = roads[id],
    key = pair.join("-"),
    done = s.upgrades[key],
    foot = s.pedestrian?.[key];
  function show(index) {
    const [a, b] = roads[index].map(node);
    choose(index);
    c.selected = null;
    Object.assign(c, {
      x: (a.x + b.x) / 2,
      z: (a.z + b.z) / 2,
      d: 38,
      y: 0,
      pitch: 1.16,
      walk: false,
    });
  }
  return (
    <>
      <h3>道路规划</h3>
      <p>选中路段查看车流或调整用途。新行程将按道路设置重新规划。</p>
      <select
        aria-label="路段"
        value={id}
        onChange={(e) => show(+e.target.value)}
      >
        {roads.map((r, i) => (
          <option key={i} value={i}>
            {roadName(r)}{" "}
            {s.pedestrian?.[r.join("-")]
              ? "步行街"
              : s.upgrades[r.join("-")]
                ? "快速车道"
                : ""}
          </option>
        ))}
      </select>
      <button className="row" onClick={() => show(id)}>
        <MapPin />
        定位路段<small>当前 {s.traffic[key] || 0} 辆车</small>
      </button>
      <div className="buttons">
        <button
          onClick={() => {
            show(id);
            message(roadPlan(s, pair));
          }}
        >
          {foot ? "恢复通车" : "改为步行街"}
        </button>
        {!foot && (
          <button
            disabled={done}
            onClick={() => {
              show(id);
              if (s.budget < 2600) return message("市库余额不足");
              if (confirm("花费 ¥2,600 升级" + roadName(pair) + "？")) {
                s.budget -= 2600;
                s.upgrades[key] = true;
                message("快速车道已开放");
              }
            }}
          >
            {done ? "已升级" : "车道提速 ¥2,600"}
          </button>
        )}
      </div>
    </>
  );
}
function Construction() {
  let b = s.lots[where] || s.lots.find((v) => !v.k) || s.lots[4];
  function apply(k) {
    if (k === 0 && !confirm("拆除" + b.name + "？工作人员将失去岗位。")) return;
    where = b.id;
    message(build(s, b, k));
  }
  return (
    <>
      <p>点击场景或从下方选择地块</p>
      <select
        value={b.id}
        onChange={(e) => {
          where = +e.target.value;
          c.selected = { type: "lot", id: where };
          c.focus("lot", where);
          refresh();
        }}
      >
        {s.lots
          .slice(2)
          .sort((a, b) => a.k - b.k)
          .map((v) => (
            <option key={v.id} value={v.id}>
              {v.name} · {v.addr}
            </option>
          ))}
      </select>
      <button
        className="action"
        onClick={() => {
          c.selected = { type: "lot", id: b.id };
          c.focus("lot", b.id);
        }}
      >
        定位地块
      </button>
      {b.k ? (
        <div className="buttons">
          <button onClick={() => apply(b.k)}>
            {b.closed ? "注资复业" : "翻新扩建"} ¥2,200
          </button>
          <button onClick={() => apply(0)}>拆除 ¥800</button>
        </div>
      ) : (
        kinds.map((k, i) =>
          i !== 11 && i > 0 ? (
            <button className="row" key={i} onClick={() => apply(i)}>
              {k}
              <small>{money(prices[i])}　建造</small>
            </button>
          ) : null,
        )
      )}
      <RoadPlanner />
    </>
  );
}
function LinePlanner() {
  const [draft, setDraft] = useState(null);
  if (!draft)
    return (
      <button className="action" onClick={() => setDraft([...line(s)])}>
        自定义站点与顺序
      </button>
    );
  return (
    <section>
      <p>按行车顺序点选路口，重复点击可移除。末站自动接回首站。上北下南。</p>
      <div className="stops">
        {Array.from({ length: 36 }, (_, id) => (
          <button
            key={id}
            className={draft.includes(id) ? "active" : ""}
            onClick={() => {
              const { x, z } = node(id);
              Object.assign(c, { x, z, d: 33, walk: false });
              setDraft(
                draft.includes(id)
                  ? draft.filter((i) => i !== id)
                  : [...draft, id],
              );
            }}
          >
            {id + 1}
          </button>
        ))}
      </div>
      <p>{draft.map((id) => id + 1).join(" → ")}</p>
      <div className="buttons">
        <button
          disabled={draft.length < 2}
          onClick={() => {
            s.customLine = draft;
            log(
              s,
              "1 路调整为 " + draft.length + " 站，乘客将根据新线路出行",
              1,
            );
            setDraft(null);
            refresh();
          }}
        >
          启用线路
        </button>
        <button onClick={() => setDraft([])}>清空</button>
        <button onClick={() => setDraft(null)}>取消</button>
      </div>
    </section>
  );
}
function Policy({ list }) {
  return (
    <>
      <h2>
        第 {Math.floor(day(s) / 28) + 1} 年 · {date(s.t)}
      </h2>
      <p>
        市库 {money(s.budget)}　人口 {list.length}
        <br />
        昨日税费收入 {money(s.income)}　支出 {money(s.expenses)}
        <br />
        在途 {list.filter((p) => p.at < 0).length} 人　待业{" "}
        {list.filter((p) => profession(s, p) === "待业").length} 人
      </p>
      {s.market && (
        <p>
          昨日商户采购 {money(s.market.demand)}
          <br />
          本地承接 {money(s.market.local)} · 外采{" "}
          {money(s.market.demand - s.market.local)}
        </p>
      )}
      {["工资税率", "公共服务", "公交数量"].map((n, i) => {
        let k = ["tax", "service", "frequency"][i];
        return (
          <label key={k}>
            {n}　{s[k]}
            {i === 0 ? "%" : i === 1 ? " 级" : " 辆"}
            <input
              type="range"
              min="0"
              max={[40, 5, 6][i]}
              value={s[k]}
              onChange={(e) => {
                s[k] = +e.target.value;
                refresh();
              }}
            />
          </label>
        );
      })}
      <small>服务每级每日 ¥40，提升居民心情。每辆公交每日 ¥20。</small>
      <button
        className={"action " + (s.aid ? "active" : "")}
        onClick={() => {
          s.aid = !s.aid;
          refresh();
        }}
      >
        生活补助 · {s.aid ? "已启用" : "已关闭"}
      </button>
      <small>市库充足时，每晚向存款不足 ¥450 的成年居民发放 ¥60。</small>
      <h3>1 路公交 · {line(s).length} 站</h3>
      <div className="buttons">
        {["钟楼环线", "北区延伸线"].map((n, i) => (
          <button
            key={n}
            className={!s.customLine && s.express === !!i ? "active" : ""}
            onClick={() => {
              s.express = !!i;
              s.customLine = null;
              refresh();
            }}
          >
            {n}
          </button>
        ))}
      </div>
      <LinePlanner />
      {s.buses.map((b) => (
        <button className="row" key={b.id} onClick={() => select("bus", b.id)}>
          1 路 · {b.id + 1} 号车
          <small>载客 {list.filter((p) => p.bus === b.id).length} 人</small>
        </button>
      ))}
      <h3>天气 · {weathers[s.weather]}</h3>
      <div className="buttons">
        {[...weathers, "自然"].map((w, i) => (
          <button
            key={w}
            className={
              (i === 4 ? s.auto : !s.auto && s.weather === i) ? "active" : ""
            }
            onClick={() => {
              s.auto = i === 4;
              if (!s.auto) {
                s.weather = i;
                log(s, "天气转为" + w, 1);
              }
              refresh();
            }}
          >
            {w}
          </button>
        ))}
      </div>
      <button
        className="action"
        disabled={s.festival > s.t}
        onClick={() => {
          if (s.budget < 1500) return message("市库余额不足");
          s.budget -= 1500;
          s.festival = s.t + 240;
          log(s, "喷泉广场的音乐节开幕了", 1);
          c.focus("lot", 1);
          refresh();
        }}
      >
        {s.festival > s.t
          ? "音乐节进行中 · " + time(s.festival) + " 结束"
          : "举办广场音乐节 · ¥1,500"}
      </button>
    </>
  );
}
const layers = [
  "原景",
  "道路车流",
  "在场人数",
  "到店热度",
  "地价指数",
  "在场者幸福度",
];
function Options() {
  return (
    <>
      <div className="buttons">
        <button onClick={walk}>
          <Footprints />
          街道漫步
        </button>
        <button
          onClick={() => {
            audio = !audio;
            sound(audio, () => [s, c]);
            refresh();
          }}
        >
          {audio ? <Volume2 /> : <VolumeX />}声音{audio ? "开" : "关"}
        </button>
      </div>
      <h3>画质</h3>
      <div className="buttons">
        {["自动", "流畅", "精细"].map((mode) => (
          <button
            key={mode}
            className={mode === c.quality ? "active" : ""}
            aria-pressed={mode === c.quality}
            onClick={() => {
              c.setQuality(mode);
              refresh();
            }}
          >
            {mode}
          </button>
        ))}
      </div>
      <small>
        流畅模式降低分辨率和雨量，关闭动态阴影。自动模式会在帧率持续偏低时切换到流畅模式。
      </small>
      <h3>时间速度</h3>
      <div className="buttons">
        {[1, 8, 60, 600, 3600].map((n) => (
          <button
            key={n}
            className={rate === n ? "active" : ""}
            onClick={() => speed(n)}
          >
            {n}×
          </button>
        ))}
      </div>
      <p>
        正常速度每秒约 1.5 分钟。每季 7 天，每年 28 天。高速下会跳过部分画面。
      </p>
      <h3>城市存档</h3>
      <p>每 30 秒在本机自动保存。独立存档可用于回到实验前。</p>
      <div className="buttons">
        <button onClick={() => save()}>独立保存</button>
        <button
          onClick={async () => {
            let state;
            try {
              state = await slot("manual");
            } catch {
              return message("无法访问本机存档");
            }
            if (!state) return message("还没有独立存档");
            if (confirm("读取存档并替换当前进度？")) replace(state);
          }}
        >
          读取存档
        </button>
        <button
          onClick={() => {
            if (confirm("开始新城市并替换自动存档？")) replace(create());
          }}
        >
          新城市
        </button>
      </div>
      <h3>探索方式</h3>
      <p>
        左键拖动平移 · 右键拖动旋转
        <br />
        滚轮缩放 · 点击居民、车辆或建筑
        <br />
        WASD 移动 · Q / E 旋转 · 空格暂停
        <br />F 漫步 · C 电影 · Esc 退出
        <br />
        点击左上角城标回到广场
      </p>
    </>
  );
}
function Panel({ list }) {
  let id = selected?.id,
    bus = s.buses.find((b) => b.id === id);
  return (
    <aside className="plate">
      <header>
        {{ person: "居民档案", lot: "建筑详情", bus: "公交车" }[panel] || panel}
        <button onClick={close} title="关闭">
          <X />
        </button>
      </header>
      <article key={panel + id}>
        {panel === "居民" && <Directory list={list} />}
        {panel === "person" && <Profile p={s.people[id]} />}
        {panel === "lot" && <Building b={s.lots[id]} list={list} />}
        {panel === "bus" &&
          (bus ? (
            <>
              <h2>1 路 · {id + 1} 号车</h2>
              <p>
                {bus.path.length ? "开往" : "停靠"} {bus.stop + 1}{" "}
                号站　累计载客 {bus.rides} 人
              </p>
              <button className="action" onClick={follow}>
                {c.follow ? "停止跟随" : "跟随公交"}
              </button>
              {list
                .filter((p) => p.bus === id)
                .map((p) => (
                  <Person key={p.id} id={p.id} />
                ))}
            </>
          ) : (
            <p>本车已收班</p>
          ))}
        {panel === "日记" && <History arr={s.news} city />}
        {panel === "往事" && (
          <>
            <small>
              {date(detail.t)}　{time(detail.t)}
            </small>
            <h2>{detail.msg}</h2>
            {detail.place && <p>当时的地点 · {detail.place}</p>}
            <Lot id={detail.b} />
            {[detail.p, detail.q].map((i) =>
              i != null ? <Person key={i} id={i} /> : null,
            )}
            <button className="action" onClick={() => open("日记")}>
              返回日记
            </button>
          </>
        )}
        {panel === "建造" && <Construction />}
        {panel === "市政" && <Policy list={list} />}
        {panel === "图层" && (
          <>
            <p>
              车流从绿色到红色表示拥堵加深。其余图层中柱子越高、颜色越暖，数值越大。
            </p>
            {layers.map((n, i) => (
              <button
                className={"row " + (c.layer === i ? "active" : "")}
                key={i}
                onClick={() => {
                  c.layer = i;
                  refresh();
                }}
              >
                {n}
              </button>
            ))}
          </>
        )}
        {panel === "设置" && <Options />}
      </article>
    </aside>
  );
}
function App() {
  let list = living(s);
  return c.movie ? null : (
    <>
      <HUD list={list} />
      {panel && <Panel list={list} />}
    </>
  );
}
let last = performance.now();
function frame(now) {
  let dt = Math.min(0.12, (now - last) / 1000);
  last = now;
  if (rate) {
    acc += dt * rate * 1.5;
    let start = performance.now();
    while (acc >= 1) {
      if (acc < 2)
        for (let p of [...s.people, ...s.buses])
          if (!p.gone) p.prev = { x: p.x, z: p.z, rot: p.rot };
      tick(s);
      acc--;
      if (performance.now() - start > 12) {
        acc %= 1;
        break;
      }
    }
  }
  c.draw(s, dt, rate > 60 ? 1 : acc, rate > 0);
  if (now - slow > 200) {
    refresh();
    slow = now;
  }
  requestAnimationFrame(frame);
}
refresh();
requestAnimationFrame(frame);
