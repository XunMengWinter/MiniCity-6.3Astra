import * as T from "three";
import { batch, landscape, wind } from "./models.js";
import {
  X,
  Z,
  line,
  node,
  clamp,
  season,
  happy,
  average,
  dist,
} from "./city.js";
const colors = [
  0xff563d, 0x3385bf, 0xffb625, 0x14ad9a, 0xf2669b, 0x927ce7, 0xf58336,
  0xf9edc8, 0x385477,
];
const hair = [0x472618, 0x252434, 0x924c23, 0x602f1c, 0xffbe50, 0x39302a];
export const car = (p) =>
  p.at < 0 && p.driving && ["私家车", "出租车"].includes(p.mode);

// A bus keeps its dwell counter en route, and clears its path on arrival.
// Interpolate even the final step into the stop, independently of both fields.
function busPose(bus, alpha) {
  const prev = bus.prev ?? bus;
  const angle = bus.rot ?? 0;
  const turn = angle - (prev.rot ?? angle);
  return {
    x: T.MathUtils.lerp(prev.x, bus.x, alpha),
    z: T.MathUtils.lerp(prev.z, bus.z, alpha),
    ang: angle - (1 - alpha) * Math.atan2(Math.sin(turn), Math.cos(turn)),
  };
}

export function drawPeople(s, d, elapsed, night, targets, alpha, walker) {
  const { box, ball, cyl, part, origin, flush } = d,
    rain = s.weather >= 2;
  function vehicle(v, bus = false) {
    let long = bus ? 3.95 : 2.35,
      w = bus ? 1.72 : 1.32,
      c = bus || v.mode === "出租车" ? 0xffb724 : colors[v.id % 9];
    box(bus ? 0x159e98 : c, 0, 0.51, 0, w, 0.55, long);
    box(
      0x264050,
      0,
      bus ? 1.18 : 0.85,
      0,
      w - 0.1,
      bus ? 0.97 : 0.53,
      bus ? long - 0.12 : 1.52,
    );
    box(
      bus ? 0xffe6aa : c,
      0,
      bus ? 1.71 : 1.14,
      0,
      w - 0.08,
      0.14,
      bus ? long : 1.48,
    );
    if (v.mode === "出租车") box(0xfffce2, 0, 1.3, 0, 0.64, 0.22, 0.32);
    for (let a of [-1, 1]) {
      for (let z of bus
        ? [-1.8, -1.2, -0.45, 0.37, 1.2, 1.8]
        : [-0.68, 0, 0.68])
        box(
          c,
          a * (w / 2 - 0.04),
          bus ? 1.19 : 0.88,
          z,
          0.09,
          bus ? 0.93 : 0.53,
          0.082,
        );
      for (let j of [-1, 1]) {
        cyl(
          0x242333,
          a * w * 0.48,
          0.3,
          j * long * 0.31,
          0.54,
          0.18,
          0.54,
          0,
          0,
          1.57,
        );
        cyl(
          0xcac4b8,
          a * w * 0.545,
          0.3,
          j * long * 0.31,
          0.26,
          0.03,
          0.26,
          0,
          0,
          1.57,
        );
        part(
          "box",
          j === 1 ? 0xffffc2 : 0xff3528,
          a * 0.42,
          0.53,
          j * (long / 2),
          0.32,
          0.18,
          0.07,
          0,
          0,
          0,
          "glow",
        );
      }
      if (rain || night)
        part(
          "ao",
          0xffffff,
          a * 0.44,
          0.01,
          long * 0.5 + 0.74,
          1.15,
          2.7,
          1,
          -Math.PI / 2,
          0,
          0,
          "halo",
        );
    }
    if (bus) box(0xffffff, 0, 1.84, 0, 1, 0.18, 1.33);
  }
  for (let p of [...s.people, ...s.buses]) {
    let bus = p.mode === "公交车",
      b = s.lots[p.at],
      outside = b?.k === 10 || p.status === "在门口等候";
    if (p.gone || p.bus != null || (!bus && p.at >= 0 && !outside)) continue;
    let x = p.x,
      z = p.z,
      ang = p.rot || 0;
    if (bus) {
      ({ x, z, ang } = busPose(p, alpha));
    } else if (outside && b?.k !== 10) {
      x = b.x + ((p.id % 5) - 2) * 0.51;
      z = b.z + b.face * 3.43;
      ang = b.face > 0 ? Math.PI : 0;
    } else if (p.wait) {
      x += (p.id % 5) * 0.34;
      z += (p.id % 2) * 0.4;
    } else if ((p.path.length || (p.stroll && outside)) && p.prev) {
      x = T.MathUtils.lerp(p.prev.x, x, alpha);
      z = T.MathUtils.lerp(p.prev.z, z, alpha);
    }
    let motor = bus || car(p),
      scale = motor ? 1 : p.age < 12 ? 0.89 : 1.13;
    if (
      walker &&
      Math.hypot(x - walker.x, z - walker.z) < (motor ? 1.52 : 0.83)
    )
      continue;
    origin(x, 0.06, z, ang, scale);
    targets.push({
      x,
      z,
      y: motor ? 0.78 : 0.62,
      id: p.id,
      type: bus ? "bus" : "person",
      r: motor ? 1.15 : 0.47,
    });
    if (motor) {
      vehicle(p, bus);
      continue;
    }
    let step =
        p.wait || (outside && (!p.stroll || p.stroll.rest))
          ? 0
          : Math.sin(elapsed * 9 + p.id),
      c = colors[p.color % 9],
      f = p.age >= 65 ? 0xcfc3ad : hair[p.hair];
    for (let i of [-1, 1]) {
      box(0x313752, 0.096 * i, 0.18, 0, 0.14, 0.32, 0.152, i * step * 0.52);
      ball(0x37251c, 0.096 * i, 0.07, -i * step * 0.09, 0.162, 0.128, 0.217);
      ball(c, 0.211 * i, 0.47, 0, 0.131, 0.325, 0.14, -i * step * 0.46);
    }
    cyl(c, 0, 0.47, 0, 0.39, 0.418);
    part("orb", 0xffc793, 0, 0.86, 0, 0.519, 0.51, 0.504);
    part("orb", f, 0, 0.986, -0.044, 0.566, 0.38, 0.557);
    for (let i of [-1, 1]) ball(0x2c201e, i * 0.094, 0.86, 0.234, 0.052);
    if (p.color > 8) ball(f, 0, 0.94, -0.29, 0.265);
    if (p.hair === 4) {
      cyl(c, 0, 1.09, 0, 0.665, 0.065);
      cyl(c, 0, 1.165, 0, 0.48, 0.17);
    }
    if (rain) {
      cyl(0x42444a, 0.22, 0.97, 0.12, 0.035, 1.01);
      part("cone", colors[(p.id + 2) % 9], 0, 1.48, 0, 1.4, 0.37);
    }
  }
  if (s.cat?.at === 1) {
    const owner = s.people[s.cat.owner];
    origin(
      owner?.at === 1 ? owner.x + 0.43 : -4.9,
      0,
      owner?.at === 1 ? owner.z : 2.7,
      0.73,
    );
    const fur = 0xf0872d;
    part("orb", fur, 0, 0.27, 0, 0.4, 0.46, 0.51);
    part("orb", fur, 0, 0.54, 0.1, 0.47, 0.43, 0.41);
    for (let f of [-1, 1]) {
      part("cone", fur, f * 0.164, 0.74, 0.09, 0.16, 0.24);
      ball(0x231e19, f * 0.093, 0.56, 0.289, 0.053);
      ball(0xffe8cb, f * 0.11, 0.1, 0.21, 0.14);
    }
    ball(0xffdae3, 0, 0.5, 0.314, 0.045);
    for (let i = 0; i < 6; i++)
      ball(
        i < 4 ? fur : 0xfff5e8,
        0.11 * Math.sin(i * 0.37 + elapsed * 2),
        0.24 + i * 0.064,
        -0.18 - i * 0.046,
        0.115,
      );
  }
  origin();
  // A fishing skiff tied to the quay follows the water, independent of traffic.
  origin(10.8, -0.69 + Math.sin(elapsed * 1.6) * 0.04, 5.1, 0.14);
  box(0x984e2e, 0, 0, 0, 1.55, 0.42, 3.7);
  box(0xfff7e6, 0, 0.21, 0, 1.64, 0.17, 3.8);
  box(0xb06837, 0, 0.32, 0, 1.44, 0.07, 3.49);
  box(0xffebc2, 0, 0.68, -0.48, 1.27, 0.91, 1.62);
  box(0x325c66, 0, 0.84, -0.48, 1.31, 0.44, 1.68);
  box(0xe4472d, 0, 1.15, -0.48, 1.55, 0.16, 1.95);
  cyl(0xf7de9a, 0, 1.84, -0.3, 0.06, 1.28);
  box(0xff553c, 0.23, 2.39, -0.3, 0.46, 0.24, 0.045);
  for (let x of [-0.76, 0.76])
    for (let z of [-1.38, 0.12, 1.38])
      cyl(0x353642, x, 0.23, z, 0.43, 0.14, 0.43, 0, 0, Math.PI / 2);
  for (let i = 0; i < 4; i++) {
    origin(-1, 0, -4.1, (i * Math.PI) / 2);
    for (let [r, len] of [
      [((s.t / 60) * Math.PI) / 6, 0.61],
      [(s.t * Math.PI) / 30, 0.87],
    ])
      box(
        0x352821,
        Math.sin(r) * len * 0.5,
        8.65 + Math.cos(r) * len * 0.5,
        2.12,
        0.088,
        len,
        0.065,
        0,
        0,
        -r,
      );
  }
  origin();
  for (let i = 0; i < 45; i++) {
    let a = i * 2.4,
      phase = (elapsed * 0.79 + i * 0.127) % 1;
    ball(
      0xb8faff,
      -1 + Math.sin(a) * phase * 0.87,
      2.31 + Math.sin(phase * Math.PI) * 1.16 - phase * 0.55,
      3 + Math.cos(a) * phase * 0.87,
      0.072,
    );
  }
  for (let x of X)
    for (let z of Z)
      for (let f of [-1, 1]) {
        const green = s.t % 12 < 6 === f > 0;
        part(
          "ball",
          green ? 0x4dff94 : 0xff3535,
          x + 2.58 * f,
          green ? 1.98 : 2.32,
          z + 2.65 * f,
          0.34,
          0.19,
          0.34,
          0,
          0,
          0,
          "glow",
        );
      }
  if (night || rain) {
    function spot(x, z) {
      part("ao", 0xffffff, x, 0.11, z, 6, 6, 1, -Math.PI / 2, 0, 0, "halo");
      part("ao", 0xffffff, x, 2.38, z, 1.8, 1.8, 1, 0, -0.5, 0, "halo");
      part("ball", 0xffea99, x, 2.38, z, 0.38, 0.54, 0.38, 0, 0, 0, "glow");
    }
    part("cyl", 0xffe87a, 17.45, 8.33, -4, 1.7, 1.2, 1.7, 0, 0, 0, "glow");
    part("ao", 0xffffff, 17.45, 8.32, -4, 6, 6, 1, 0, -0.5, 0, "halo");
    for (let i = 0; i < 4; i++) {
      origin(-1, 0, -4.1, (i * Math.PI) / 2);
      part(
        "cyl",
        0xffe2a2,
        0,
        8.65,
        2.049,
        2.32,
        0.01,
        2.32,
        Math.PI / 2,
        0,
        0,
        "glow",
      );
      part("ao", 0xffffff, 0, 8.65, 2.11, 4.5, 4.5, 1, 0, 0, 0, "halo");
    }
    for (let b of s.lots) {
      if (!b.k || b.k === 10 || b.id === 0) continue;
      let n = s.people.filter(
        (p) =>
          !p.gone &&
          p.at === b.id &&
          p.status !== "在门口等候" &&
          p.status !== "睡梦中",
      ).length;
      if (!n) continue;
      let width = b.id < 4 ? 4.5 : 6.5 + (b.style % 3) * 0.26,
        depth = b.id < 4 ? 4.65 : 5.34;
      for (let f = 0; f < 4; f++) {
        origin(b.x, 0, b.z, (f * Math.PI) / 2);
        let w = f % 2 ? depth : width,
          d = (f % 2 ? width : depth) / 2;
        for (let i = 0; i < Math.min(n, b.k === 7 ? 2 : 4); i++) {
          let x = ((i + b.id) % 2 ? 1 : -1) * w * (w < 6 ? 0.24 : 0.31),
            y = 1.51 + Math.floor(i / 2) * 2.26;
          if (b.id < 4 && i < 2 && f === (b.face < 0 ? 2 : 0)) continue;
          for (let a of [-1, 1])
            for (let j of [-1, 1])
              part(
                "box",
                0xffc65a,
                x + a * 0.275,
                y + j * 0.3,
                d + 0.124,
                0.456,
                0.53,
                0.014,
                0,
                0,
                0,
                "glow",
              );
          part("ao", 0xffffff, x, y, d + 0.2, 3, 3, 1, 0, 0, 0, "halo");
        }
      }
    }
    origin();
    for (let x of [-5.7, 2.7]) for (let z of [1.78, 5.25]) spot(x, z);
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 5; j++)
        if (i !== 2 || j !== 2)
          for (let z of [3.4, 18.6]) spot(X[i] + 2.95, Z[j] + z);
  }
  if (s.festival > s.t)
    for (let i = 0; i < 70; i++)
      part(
        "box",
        colors[i % 9],
        4 * Math.sin(i),
        1 + ((i * 31 - (elapsed % 4) + 4) % 4),
        3 + 3 * Math.cos(i * 4),
        0.13,
        0.19,
        0.08,
        elapsed,
        i,
        0,
        "glow",
      );
  flush();
}
function water() {
  let m = new T.ShaderMaterial({
    uniforms: { t: wind, bright: { value: 1 } },
    vertexShader: `varying vec3 v;void main(){v=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);}`,
    fragmentShader: `
 uniform float t,bright;varying vec3 v;
 float wave(vec2 p){
 vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 vec4 v=fract(sin(dot(a,vec2(49.7,83.1))+vec4(0.,49.7,83.1,132.8))*1173.57);
 return mix(mix(v.x,v.y,f.x),mix(v.z,v.w,f.x),f.y);
 }
 void main(){vec2 p=v.xz;
 float a=wave(p*vec2(1.8,4.)+vec2(t*.47,t*.3))*2.2+wave(p*vec2(4.,9.)-vec2(t*.27,t*.41))*1.4+wave(p*vec2(9.,17.)+t*.68)*1.6-1.95;
 vec3 c=mix(vec3(.014,.31,.43),vec3(.04,.75,.75),.6+.13*a+.2*sin(p.y*.8+t*.3));
 float edge=min(abs(p.x-9.),abs(p.x-17.));
 c*=.48+.52*smoothstep(0.,3.,edge);
 c+=vec3(.94)*smoothstep(1.94,2.7,a);c+=vec3(.78,.39,.1)*(1.-bright)*max(0.,a+.3)*(1.-smoothstep(0.,4.,abs(p.y+4.)));
 gl_FragColor=vec4(c*bright,1.);}`,
  });
  let plane = new T.Mesh(new T.PlaneGeometry(550, 550), m);
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = -0.91;
  return plane;
}
export function view(canvas, onPick) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(33, 1, 0.07, 340);
  let sun = new T.DirectionalLight(0xffedcd, 2.2),
    sky = new T.HemisphereLight(0xfff9f1, 0xffdcda, 1.68),
    sea = water();
  scene.add(sun, sun.target, sky, sea);
  scene.background = new T.Color();
  scene.fog = new T.FogExp2(0xfff6ed, 0.005);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -37,
    right: 37,
    top: 37,
    bottom: -37,
    near: 1,
    far: 180,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.035;
  sun.shadow.bias = -0.00025;
  const lamps = [
    [0, 4, 3, 0x5ff8ff, 24],
    [-5, 5, 0, 0xffaf42, 51],
    [4, 4, 0, 0xff9a35, 43],
    [17, 8, -4, 0xff932e, 71],
    [-1, 11, 0, 0xffbf5d, 48],
  ].map(([x, y, z, color, power]) => {
    let light = new T.PointLight(color, 0, 15, 2);
    light.position.set(x, y, z);
    scene.add(light);
    return { light, power };
  });
  let town,
    version = "",
    dynamic = new T.Group(),
    targets = [],
    s,
    elapsed = 0;
  scene.add(dynamic);
  const actors = batch(dynamic, true);
  let drops = new Float32Array(36000);
  for (let i = 0; i < drops.length; i += 6) {
    drops[i] = Math.random() * 64 - 32;
    drops[i + 1] = Math.random() * 42 - 10;
    drops[i + 2] = Math.random() * 64 - 32;
    drops[i + 3] = drops[i] + 0.08;
    drops[i + 4] = drops[i + 1] - 0.47;
    drops[i + 5] = drops[i + 2];
  }
  const rainGeo = new T.BufferGeometry();
  rainGeo.setAttribute("position", new T.BufferAttribute(drops, 3));
  const rain = new T.LineSegments(
    rainGeo,
    new T.LineBasicMaterial({
      color: 0xe7faff,
      transparent: true,
      opacity: 0.34,
    }),
  );
  scene.add(rain);
  const wet = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshPhongMaterial({
      color: 0x324366,
      specular: 0xddeeff,
      shininess: 19,
      opacity: 0.55,
      transparent: true,
    }),
  );
  wet.rotation.x = -Math.PI / 2;
  for (let [x, w] of [
    [-25, 68],
    [42.5, 51],
  ]) {
    let plane = wet.clone();
    plane.scale.set(w, 117, 1);
    plane.position.set(x, -0.03, 0);
    scene.add(plane);
  }
  const clouds = new T.Group(),
    cloud = batch(clouds);
  for (let i = 0; i < 33; i++)
    for (let j = 0; j < 6; j++)
      cloud.ball(
        0xfff8fa,
        Math.sin(i) * 86 + j * 2,
        27 + Math.cos(j) * 1.4,
        Math.cos(i) * 86,
        8,
        4,
        7,
      );
  cloud.flush();
  scene.add(clouds);
  const layer = new T.Group(),
    overlay = batch(layer, true);
  scene.add(layer);
  const start = { x: 0, z: 0, y: 3.12, yaw: -0.59, pitch: 0.57, d: 53 };
  const ctrl = {
    ...start,
    follow: null,
    walk: false,
    movie: false,
    layer: 0,
    focus,
    reset,
    zoom,
    draw,
    quality: "自动",
    setQuality,
    selected: null,
  };
  const pos = { ...start },
    keys = new Set();
  function reset() {
    Object.assign(ctrl, start, { walk: false, follow: null, movie: false });
  }
  function zoom(f) {
    if (ctrl.walk) return;
    ctrl.d = clamp(ctrl.d * f, 5, 205);
    ctrl.y = clamp(ctrl.d * 0.057, 1, 4);
  }
  function focus(type, id, follow = false) {
    ctrl.inside = null;
    ctrl.walk = false;
    ctrl.follow = follow ? { type, id } : null;
    let t = locate(type, id);
    if (t) {
      ctrl.x = t.x;
      ctrl.z = t.z;
      ctrl.y = 1.6;
      ctrl.d = type === "lot" ? 29 : 20;
      ctrl.pitch = 0.96;
      if (
        type === "lot" ||
        (type === "person" && t.k !== undefined && t.k !== 10)
      ) {
        ctrl.y = 4;
        ctrl.d = 29;
        ctrl.yaw = t.face < 0 ? 2.85 : -0.35;
        ctrl.pitch = 0.76;
      }
    }
  }
  function locate(type, id) {
    if (type === "lot") return s.lots[id];
    if (type === "bus")
      return (
        targets.find((v) => v.type === "bus" && v.id === id) ||
        s.buses.find((b) => b.id === id)
      );
    let p = s.people[id];
    if (p && !p.gone && p.bus != null) return locate("bus", p.bus);
    return p && !p.gone
      ? targets.find((v) => v.id === id && v.type === "person") ||
          s.lots[p.at] ||
          p
      : null;
  }
  const ray = new T.Raycaster(),
    ground = new T.Plane(new T.Vector3(0, 1, 0), 0);
  function footprint(b) {
    const small = b.id === 2 || b.id === 3;
    const floors =
      (b.id < 7 ? 2 : b.k === 6 ? 4 : b.k === 7 ? 1 : 2 + (b.style % 2)) +
      b.level -
      1;
    return {
      w: b.id === 0 ? 8.6 : small ? 4.5 : 6.5 + (b.style % 3) * 0.26,
      d: small ? 4.65 : 5.34,
      h: !b.k || b.k === 10 ? 0.3 : b.id === 0 ? 11 : 2.28 * floors + 2.32,
    };
  }
  function hit(x, y) {
    ray.setFromCamera(
      new T.Vector2((2 * x) / innerWidth - 1, 1 - (y * 2) / innerHeight),
      camera,
    );
    let point = ray.ray.intersectPlane(ground, new T.Vector3()),
      best = Infinity,
      obj;
    for (let b of s.lots) {
      let { h, w, d } = footprint(b);
      const intersection = ray.ray.intersectBox(
        new T.Box3().setFromCenterAndSize(
          new T.Vector3(b.x, h * 0.5, b.z),
          new T.Vector3(w, h, d),
        ),
        new T.Vector3(),
      );
      if (intersection) {
        let n = camera.position.distanceTo(intersection);
        if (n < best) {
          best = n;
          obj = { type: "lot", id: b.id };
        }
      }
    }
    for (let t of targets) {
      let c = new T.Vector3(t.x, t.y, t.z),
        n = camera.position.distanceTo(c);
      if (
        n - 1 < best &&
        ray.ray.distanceToPoint(c) < Math.max(t.r, n * 0.007)
      ) {
        best = n - 1;
        obj = t;
      }
    }
    if (!obj && point) {
      let b = s.lots.find((v) => dist(v, point) < 4);
      if (b) obj = { type: "lot", id: b.id };
    }
    onPick(obj, point);
  }
  let drag,
    points = new Map();
  const pinch = () => {
    let [a, b] = [...points.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    points.set(e.pointerId, { x: e.clientX, y: e.clientY });
    drag = {
      x: e.clientX,
      y: e.clientY,
      rotate: e.button !== 0 || e.shiftKey,
      moved: points.size > 1,
    };
  };
  canvas.onpointermove = (e) => {
    if (!drag || !points.has(e.pointerId)) return;
    let before = points.size > 1 ? pinch() : 0;
    points.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (before) {
      zoom(before / Math.max(1, pinch()));
      return;
    }
    let dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 4) return;
    drag.x = e.clientX;
    drag.y = e.clientY;
    drag.moved = true;
    if (drag.rotate || ctrl.walk) {
      ctrl.yaw -= dx * 0.006;
      ctrl.pitch = clamp(
        ctrl.pitch + dy * 0.005,
        ctrl.walk ? -0.94 : 0.13,
        1.48,
      );
    } else {
      ctrl.follow = null;
      move(-dx, -dy, ctrl.d * 0.00085);
    }
  };
  canvas.onpointerup = (e) => {
    points.delete(e.pointerId);
    if (drag && !drag.moved && !drag.rotate) hit(e.clientX, e.clientY);
    drag = null;
  };
  canvas.onpointercancel = () => {
    points.clear();
    drag = null;
  };
  canvas.oncontextmenu = (e) => e.preventDefault();
  canvas.onwheel = (e) => {
    e.preventDefault();
    zoom(Math.exp(clamp(e.deltaY, -160, 160) * 0.0015));
  };
  window.addEventListener("keydown", (e) => {
    if (e.target.tagName !== "INPUT") keys.add(e.code);
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));
  window.addEventListener("blur", () => keys.clear());
  function move(x, z, k) {
    let a = ctrl.yaw,
      dx = (x * Math.cos(a) + z * Math.sin(a)) * k,
      dz = (z * Math.cos(a) - x * Math.sin(a)) * k;
    function clear(x, z) {
      return (
        !ctrl.walk ||
        (!town.userData.obstacles.some(
          (o) => Math.hypot(o.x - x, o.z - z) < o.r,
        ) &&
          Math.hypot(x - 17.45, z + 4) > 1.65 &&
          Math.hypot(x + 1, z - 3) > 3.1 &&
          !(x > 8.6 && x < 17.4 && Z.every((v) => Math.abs(v - z) > 3.15)) &&
          !s.lots.some(
            (b) =>
              b.k &&
              b.k !== 10 &&
              Math.abs(x - b.x) < (b.id === 0 ? 4.6 : b.id < 4 ? 2.53 : 3.69) &&
              Math.abs(z - b.z) < 2.9,
          ))
      );
    }
    if (clear(ctrl.x + dx, ctrl.z)) ctrl.x = clamp(ctrl.x + dx, -56, 65);
    if (clear(ctrl.x, ctrl.z + dz)) ctrl.z = clamp(ctrl.z + dz, -56, 56);
  }
  // Limit GPU fill rate without slowing simulation or changing the DOM scale.
  let economical = false,
    sampleTime = 0,
    frames = 0,
    slowSamples = 0;
  function setQuality(mode) {
    ctrl.quality = mode;
    sampleTime = frames = slowSamples = 0;
    economical = mode === "流畅";
    resize();
    try {
      localStorage.setItem("minicity.graphics", mode);
    } catch {}
  }
  function resize() {
    const pixelBudget = economical ? 1050000 : 5400000;
    renderer.setPixelRatio(
      Math.min(
        devicePixelRatio,
        economical ? 0.9 : 1.65,
        Math.sqrt(pixelBudget / (innerWidth * innerHeight)),
      ),
    );
    renderer.setSize(innerWidth, innerHeight, false);
    renderer.shadowMap.enabled = !economical;
    rainGeo.setDrawRange(0, economical ? 3600 : drops.length / 3);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
  let initialQuality;
  try {
    initialQuality = localStorage.getItem("minicity.graphics");
  } catch {}
  setQuality(
    ["流畅", "精细"].includes(initialQuality) ? initialQuality : "自动",
  );
  window.addEventListener("resize", resize);
  function draw(state, dt, alpha, running) {
    s = state;
    if (!economical && ctrl.quality === "自动" && !document.hidden) {
      sampleTime += dt;
      frames++;
      if (sampleTime >= 2) {
        slowSamples = frames / sampleTime < 32 ? slowSamples + 1 : 0;
        sampleTime = frames = 0;
        if (slowSamples >= 2) {
          economical = true;
          resize();
        }
      }
    }
    if (running) elapsed += dt;
    wind.value = elapsed;
    let key = [
      s.rev,
      season(s),
      line(s).join("-"),
      s.express,
      s.upgrades && Object.keys(s.upgrades).length,
      s.seed0,
    ].join();
    if (key !== version) {
      if (town) {
        scene.remove(town);
        town.traverse((m) => {
          if (m.isInstancedMesh) m.dispose();
          if (m.userData.unique) {
            m.geometry.dispose();
            m.material.map.dispose();
            m.material.dispose();
          }
        });
      }
      town = landscape(s);
      scene.add(town);
      version = key;
    }
    let h = (s.t % 1440) / 60,
      a = ((h - 6) * Math.PI) / 12,
      l = clamp(Math.sin(a) * 2 + 0.12, 0, 1),
      bright = l * (1 - s.weather * 0.15);
    sun.position.set(ctrl.x - Math.cos(a) * 55, 24 + 45 * l, ctrl.z + 34);
    sun.target.position.set(ctrl.x, 0, ctrl.z);
    sun.intensity = bright * 3.17;
    sun.color.set(0xff9553).lerp(new T.Color(0xfff0d4), l);
    for (let { light, power } of lamps) light.intensity = (1 - l) * power;
    sky.intensity = 0.86 + bright * 0.32;
    sky.color.set(0x91afff).lerp(new T.Color(0xdbeaff), bright);
    sky.groundColor.set(0x655693).lerp(new T.Color(0xffc495), bright);
    scene.background.set(0x172952).lerp(new T.Color(0x9eddf9), bright);
    scene.fog.color.copy(scene.background);
    scene.fog.density = 0.004 + s.weather * 0.0014;
    sea.material.uniforms.bright.value = 0.37 + 0.72 * bright;
    wet.material.visible = rain.visible = s.weather > 1;
    clouds.rotation.y = elapsed * 0.003;
    if (rain.visible) {
      rain.position.set(ctrl.x, 0, ctrl.z);
      if (running)
        for (let i = 1; i < drops.length; i += 6) {
          drops[i] -= dt * (s.weather === 3 ? 23 : 14);
          if (drops[i] < 0) drops[i] += 32;
          drops[i + 3] = drops[i] - 0.47;
        }
      rainGeo.attributes.position.needsUpdate = true;
    }
    targets = [];
    drawPeople(
      s,
      actors,
      elapsed,
      l < 0.42,
      targets,
      alpha,
      ctrl.walk ? pos : null,
    );
    const fov = ctrl.walk ? 74 : 33;
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov += (fov - camera.fov) * (1 - Math.exp(-dt * 11));
      camera.updateProjectionMatrix();
    }
    if (ctrl.movie) {
      ctrl.yaw += dt * 0.075;
      ctrl.d = 48 + Math.sin(performance.now() * 0.00014) * 14;
      ctrl.pitch = 0.5 + 0.17 * Math.cos(performance.now() * 0.00018);
      ctrl.x = 0;
      ctrl.z = 0;
    } else if (ctrl.follow) {
      let t = locate(ctrl.follow.type, ctrl.follow.id);
      if (t) {
        ctrl.x = t.x;
        ctrl.z = t.z;
        let inside = t.k !== undefined && t.k !== 10;
        if (ctrl.inside !== inside) {
          ctrl.inside = inside;
          ctrl.pitch = inside ? 0.78 : 1.2;
          ctrl.y = inside ? 4 : 1.6;
          ctrl.d = inside ? 29 : 19;
          if (inside) ctrl.yaw = t.face < 0 ? 2.85 : -0.35;
        }
      } else ctrl.follow = null;
    }
    if (!ctrl.follow)
      move(
        keys.has("KeyD") - keys.has("KeyA"),
        keys.has("KeyS") - keys.has("KeyW"),
        dt * (ctrl.walk ? 3 : ctrl.d * 0.45),
      );
    ctrl.yaw += (keys.has("KeyE") - keys.has("KeyQ")) * dt * 1.6;
    // Keep the line of sight to an outdoor subject above intervening roofs.
    let pitch = ctrl.pitch;
    if (ctrl.follow && !ctrl.inside) {
      const dx = Math.sin(ctrl.yaw),
        dz = Math.cos(ctrl.yaw);
      for (const b of s.lots) {
        if (!b.k || b.k === 10) continue;
        let { w, h, d } = footprint(b);
        let rx = b.x - ctrl.x,
          rz = b.z - ctrl.z;
        let along = rx * dx + rz * dz,
          across = Math.abs(rx * dz - rz * dx);
        if (
          along > 0 &&
          along < ctrl.d &&
          across < (w * Math.abs(dz) + d * Math.abs(dx)) / 2 + 0.3
        ) {
          const gap = along - (w * Math.abs(dx) + d * Math.abs(dz)) / 2;
          pitch = Math.max(
            pitch,
            Math.min(1.43, Math.atan2(h + 0.4, Math.max(0.1, gap))),
          );
        }
      }
    }
    for (let k in pos) {
      const target = k === "pitch" ? pitch : ctrl[k];
      pos[k] +=
        (target - pos[k]) *
        (1 - Math.exp(-dt * (ctrl.walk || ctrl.follow ? 13 : 7)));
    }
    let dir = new T.Vector3(
      Math.sin(pos.yaw) * Math.cos(pos.pitch),
      Math.sin(pos.pitch),
      Math.cos(pos.yaw) * Math.cos(pos.pitch),
    );
    camera.position.set(pos.x, pos.y, pos.z).addScaledVector(dir, pos.d);
    camera.lookAt(camera.position.clone().sub(dir));
    let marker = ctrl.selected && locate(ctrl.selected.type, ctrl.selected.id);
    if (marker && !ctrl.movie) {
      const height =
        marker.k === undefined
          ? 2.45
          : marker.id === 0
            ? 16.2
            : footprint(marker).h + 1.14;
      overlay.part(
        "cone",
        0xffbc20,
        marker.x,
        height + Math.sin(elapsed * 4) * 0.18,
        marker.z,
        0.84,
        0.95,
        0.84,
        Math.PI,
        0,
        0,
        "glow",
      );
    }
    if (ctrl.layer && !ctrl.movie) {
      let mode = ctrl.layer;
      if (mode === 1) {
        for (let [key, n] of Object.entries(s.traffic)) {
          let [a, b] = key.split("-").map(Number).map(node);
          overlay.part(
            "box",
            n > 3 ? 0xff4932 : 0x47ec91,
            (a.x + b.x) / 2,
            0.16,
            (a.z + b.z) / 2,
            Math.abs(b.x - a.x) || 0.72,
            0.17,
            Math.abs(b.z - a.z) || 0.72,
            0,
            0,
            0,
            "glow",
          );
        }
      } else
        for (let b of s.lots) {
          let people = s.people.filter((p) => !p.gone && p.at === b.id);
          let v = [
            0,
            0,
            people.length / 8,
            (b.visits + b.yesterday) / 10,
            b.value / 170,
            average(people.map(happy)) / 100,
          ][mode];
          if (v && b.k)
            overlay.part(
              "cyl",
              new T.Color(0x19c8c6).lerp(new T.Color(0xff4b22), clamp(v, 0, 1)),
              b.x,
              5 + v * 4,
              b.z,
              2,
              10 + v * 8,
              2,
              0,
              0,
              0,
              "glow",
            );
        }
    }
    overlay.flush();
    renderer.render(scene, camera);
  }
  return ctrl;
}
