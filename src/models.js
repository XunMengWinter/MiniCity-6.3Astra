import * as T from "three";
import { X, Z, node, line, roads, season, stopPos } from "./city.js";
const cream = 0xffefd1,
  white = 0xfff9e9,
  dark = 0x29434c,
  teal = 0x147c83,
  gold = 0xffb433,
  pink = 0xff92ac,
  glass = 0x38617a,
  wood = 0xa75b32,
  red = 0xe34a35;
const roofs = [
    0xd85636, 0x24778a, 0xde5444, 0xe59829, 0x268779, 0xbc4c2e, 0x43688a,
  ],
  walls = [
    0xffdf9e, 0xffad8b, 0xf4c8a0, 0xf69491, 0xffcf69, 0xa8d5c0, 0xffedc8,
    0x99cdd7,
  ];
const geo = {
  box: new T.BoxGeometry(),
  ball: new T.DodecahedronGeometry(0.5, 0),
  orb: new T.SphereGeometry(0.5, 12, 8),
  cyl: new T.CylinderGeometry(0.5, 0.5, 1, 20),
  cone: new T.CylinderGeometry(0.02, 0.5, 1, 8),
  hip: new T.CylinderGeometry(
    0.32 / Math.SQRT2,
    Math.SQRT1_2,
    1,
    4,
    1,
    false,
    Math.PI / 4,
  ),
  ring: new T.TorusGeometry(0.5, 0.045, 6, 32),
};
export const lit = new T.MeshLambertMaterial();

geo.crown = new T.DodecahedronGeometry(0.5, 1);
geo.ao = new T.PlaneGeometry();
const shade = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: {},
  vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec2 v;void main(){vec2 q=abs(v-.5)*2.;float d=length(pow(q,vec2(2.4)));gl_FragColor=vec4(.14,.065,.04,.25*(1.-smoothstep(.12,1.,d)));}`,
});
const halo = new T.ShaderMaterial({
  transparent: true,
  blending: T.AdditiveBlending,
  depthWrite: false,
  side: T.DoubleSide,
  vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec2 v;void main(){float a=max(0.,1.-length(v-.5)*2.);gl_FragColor=vec4(1.,.56,.16,a*a*.68);}`,
});
const tiles = lit.clone();
tiles.onBeforeCompile = (shader) => {
  shader.vertexShader =
    "varying vec3 pt;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\n pt=position;",
    );
  shader.fragmentShader =
    "varying vec3 pt;\n" +
    shader.fragmentShader.replace(
      "#include <color_fragment>",
      `
 #include <color_fragment>
 float y=pt.y*11.;
 float x=(pt.x+pt.z)*22.;
 float r=fract(y);
 float a=fract(x+floor(y)*.5);
 float w=min(1.,.12/max(.001,fwidth(x)));
 diffuseColor.rgb*=mix(1.,(.76+.32*r+.12*sin(a*6.28))*(.77+.23*smoothstep(.0,.08,r)),w);
 `,
    );
};
const leaves = lit.clone();
leaves.onBeforeCompile = (shader) => {
  shader.uniforms.wind = wind;
  shader.vertexShader =
    "uniform float wind;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\n transformed.x+=0.018*sin(wind*1.4+instanceMatrix[3].z+position.y);",
    );
};
export const wind = { value: 0 };
const glow = new T.MeshBasicMaterial();
export function batch(group, live = false) {
  let batches = {},
    dummy = new T.Object3D(),
    col = new T.Color(),
    base = new T.Matrix4();
  function origin(x = 0, y = 0, z = 0, a = 0, scale = 1) {
    base
      .makeRotationY(a)
      .scale(new T.Vector3(scale, scale, scale))
      .setPosition(x, y, z);
  }
  function part(
    type,
    c,
    x,
    y,
    z,
    w,
    h = w,
    d = w,
    rx = 0,
    ry = 0,
    rz = 0,
    style = "",
  ) {
    let k = type + style,
      b = (batches[k] ??= { type, style, n: 0, mat: [], colors: [] });
    dummy.position.set(x, y, z);
    dummy.scale.set(w, h, d);
    dummy.rotation.set(rx, ry, rz);
    dummy.updateMatrix();
    dummy.matrix.premultiply(base).toArray(b.mat, b.n * 16);
    col.set(c).toArray(b.colors, b.n++ * 3);
  }
  function flush() {
    for (let b of Object.values(batches)) {
      if (!b.mesh || b.mesh.instanceMatrix.count < b.n) {
        if (b.mesh) {
          group.remove(b.mesh);
          b.mesh.dispose();
        }
        const m = (b.mesh = new T.InstancedMesh(
          geo[b.type],
          b.style === "glow"
            ? glow
            : b.style === "leaf"
              ? leaves
              : b.style === "shade"
                ? shade
                : b.style === "halo"
                  ? halo
                  : b.type === "hip"
                    ? tiles
                    : lit,
          live ? Math.max(64, b.n * 2) : b.n,
        ));
        m.castShadow =
          b.style !== "glow" && b.type !== "ring" && b.type !== "ao";
        m.receiveShadow = true;
        m.frustumCulled = !live;
        m.setColorAt(0, col);
        group.add(m);
      }
      const m = b.mesh;
      m.count = b.n;
      m.instanceMatrix.array.set(b.mat);
      m.instanceColor.array.set(b.colors);
      m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
      b.n = 0;
    }
  }
  return {
    origin,
    part,
    flush,
    box: (...a) => part("box", ...a),
    ball: (...a) => part("ball", ...a),
    cyl: (...a) => part("cyl", ...a),
  };
}
function label(group, text, x, y, z, w, h, color, angle = 0) {
  let canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 96;
  let ctx = canvas.getContext("2d");
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 384, 96);
  ctx.fillStyle = "#fff7d7";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold 61px sans-serif";
  ctx.fillText(text, 192, 51, 350);
  let t = new T.CanvasTexture(canvas);
  t.colorSpace = T.SRGBColorSpace;
  let mesh = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map: t }),
  );
  mesh.position.set(x, y, z);
  mesh.rotation.y = angle;
  mesh.userData.unique = true;
  group.add(mesh);
}
export function landscape(s) {
  const obstacles = [];
  const group = new T.Group(),
    { box, ball, cyl, part, origin, flush } = batch(group);
  let seed = 892,
    rand = () =>
      (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  function ao(x, z, w, h = w, y = 0.079) {
    part("ao", 0xffffff, x, y, z, w, 1 * h, 1, -Math.PI / 2, 0, 0, "shade");
  }
  const winter = season(s) === 3,
    grass = winter ? 0xe4efed : 0x97c956;
  function shrub(x, z, size = 1) {
    ao(x, z, 1.75 * size);
    ball(0x53973a, x, 0.42 * size, z, size, 0.85 * size, size);
    for (let i = 0; i < 5; i++)
      ball(
        [pink, white, gold, red][i % 4],
        x + (rand() - 0.5) * size,
        size * (0.7 + rand() * 0.22),
        z + (rand() - 0.5) * size,
        0.19 * size,
      );
  }
  function tree(x, z, r, sakura = false) {
    obstacles.push({ x, z, r: Math.max(0.54, r * 0.81) });
    ao(x, z, 3 * r);
    let c =
      sakura && season(s) === 0
        ? [0xee678f, 0xff98b3, 0xffccdc]
        : [
            [0x65a332, 0x8dc438, 0xb2d438],
            [0x33834b, 0x61aa35, 0x91bc3a],
            [0xdb5e20, 0xf49627, 0xffbf30],
            [0x377968, 0x66a391, 0xe1f1ef],
          ][season(s)];
    cyl(wood, x, r, z, r * 0.24, 2 * r);
    for (let d of [-1, 1])
      cyl(
        wood,
        x + d * 0.25 * r,
        r * 1.45,
        z,
        r * 0.16,
        r,
        r * 0.16,
        0,
        0,
        d * -0.63,
      );
    for (let i = 0; i < 19; i++) {
      let a = i * 2.4,
        k = i < 13 ? 0.73 : 0.37,
        v = (0.58 + rand() * 0.56) * r;
      let px = x + Math.cos(a) * r * k,
        py = r * (1.79 + i * 0.069),
        pz = z + Math.sin(a) * r * k;
      part(
        "crown",
        c[i < 6 ? 0 : i < 14 ? 1 : 2],
        px,
        py,
        pz,
        v,
        v * 1.1,
        v,
        0,
        a,
        0,
        "leaf",
      );
      if (sakura && r > 1.25 && season(s) === 0) {
        for (let j = 0; j < 17; j++) {
          let azimuth = j * 2.4 + a,
            dy = (j - 8) / 16,
            ring = v * Math.sqrt(0.25 - dy * dy);
          ball(
            [0xffc4cd, 0xffe7dc, 0xff8eaa, 0xffb5c7][j % 4],
            px + ring * Math.cos(azimuth),
            py + dy * v,
            pz + ring * Math.sin(azimuth),
            0.13 + ((i + j) % 4) * 0.045,
          );
        }
      }
    }
  }
  function lamp(x, z) {
    obstacles.push({ x, z, r: 0.39 });
    ao(x, z, 1.05);
    cyl(dark, x, 1.16, z, 0.085, 2.32);
    cyl(dark, x, 0.19, z, 0.24, 0.38);
    cyl(gold, x, 2.11, z, 0.24, 0.1);
    cyl(0xffdb82, x, 2.39, z, 0.31, 0.5);
    part("cone", dark, x, 2.79, z, 0.55, 0.34);
    ball(gold, x, 2.99, z, 0.1);
  }
  function bench(x, z) {
    for (let i = 0; i < 3; i++)
      box(wood, x, 0.38, z + i * 0.14, 1.8, 0.1, 0.12);
    box(wood, x, 0.73, z, 1.8, 0.3, 0.08);
    for (let d of [-0.7, 0.7]) box(dark, x + d, 0.35, z, 0.09, 0.72, 0.38);
  }
  // quays, asphalt and curb stones
  for (let [a, b] of [
    [-59, 9],
    [17, 68],
  ]) {
    box(0xc5aa8c, (a + b) / 2, -1.43, 0, b - a, 2.45, 118);
    box(0x565962, (a + b) / 2, -0.185, 0, b - a, 0.25, 118);
  }
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 5; j++) {
      let x = X[i] + 2.4,
        r = i === 2 ? 9 : X[i + 1] - 2.4,
        z = Z[j] + 2.4;
      box(0xe5d4b9, (x + r) / 2, -0.07, z + 8.6, r - x, 0.175, 17.2);
      for (let d of [0, 17.1]) {
        box(cream, (x + r) / 2, 0, z + d, r - x, 0.11, 0.14);
        box(cream, d ? r : x, 0, z + 8.6, 0.14, 0.11, 17.2);
      }
      if (i !== 2 || j !== 2) {
        box(grass, (x + r) / 2, 0.023, z + 8.6, r - x - 1.45, 0.035, 14.5);
        for (let m = 0; m < 7; m++)
          tree(
            x + 1 + rand() * (r - x - 2),
            z + 7.6 + rand() * 2,
            0.85 + rand() * 0.6,
            rand() < 0.12,
          );
        for (let m = 0; m < 4; m++) {
          let u = x + 2.3 + m * 3.7;
          if (m % 2 === 0) tree(u, z + 1.23, 1.06 + rand() * 0.4);
          else tree(u, z + 15.98, 1.1 + rand() * 0.4);
          shrub(u + 1.08, z + 1.25);
          shrub(u + 0.7, z + 15.91);
        }
        for (let d of [1, 16.2]) {
          lamp(x + 0.55, z + d);
          tree(r - 1, z + (d === 1 ? 2.4 : 14.8), 1.02, rand() < 0.14);
        }
      }
    }
  for (let [a, b] of roads) {
    let n = node(a),
      m = node(b),
      len = Math.hypot(m.x - n.x, m.z - n.z),
      wide = s.upgrades[a + "-" + b];
    origin((n.x + m.x) / 2, 0, (n.z + m.z) / 2, a + 1 === b ? 0 : Math.PI / 2);
    if (len > 25) {
      box(0xcdb99d, 8.5, -0.55, 0, 9, 0.92, 6.5);
      box(0x565962, 8.5, -0.13, 0, 9, 0.14, 4.84);
      for (let d of [-1, 1]) {
        box(cream, 8.5, -0.09, d * 2.89, 9, 0.22, 1);
        box(cream, 8.5, 0.58, d * 3.28, 9, 0.13, 0.19);
        for (let l = 4.5; l <= 12.5; l++)
          box(cream, l, 0.29, d * 3.28, 0.17, 0.58, 0.17);
      }
    }
    if (len > 25) {
      for (let f of [-1, 1])
        for (let j = 0; j < 10; j++) {
          let a = (j + 0.5) * 0.314;
          box(
            cream,
            8.5 + 3.85 * Math.cos(a),
            -2.9 + 2.45 * Math.sin(a),
            f * 3.23,
            1.22,
            0.52,
            0.29,
            0,
            0,
            Math.atan2(-2.45 * Math.cos(a), 3.85 * Math.sin(a)),
          );
        }
    }
    if (s.pedestrian?.[a + "-" + b]) {
      box(0xd8b78f, 0, -0.021, 0, len - 8, 0.066, 4.5);
      for (let f of [-1, 1])
        for (let off of [-1.68, 0, 1.68]) {
          cyl(teal, f * (len / 2 - 4.3), 0.37, off, 0.19, 0.7);
          cyl(gold, f * (len / 2 - 4.3), 0.64, off, 0.21, 0.1);
        }
      continue;
    }
    for (let l = -len / 2 + 5; l < len / 2 - 4; l += 2.3)
      box(wide ? gold : white, l, -0.048, 0, 1.15, 0.018, wide ? 0.16 : 0.075);
    for (let d of [-1, 1]) {
      box(white, 0, -0.049, d * 2.22, len - 6, 0.02, 0.055);
      for (let l = -4; l <= 4; l++)
        box(white, (len / 2 - 2.98) * d, -0.046, l * 0.47, 1.04, 0.018, 0.255);
    }
  }
  origin();
  for (let z = -57; z <= 57; z += 1.5)
    if (Math.abs(((z + 66) % 22) - 11) > 3.4)
      for (let x of [8.8, 17.18]) {
        box(cream, x, -0.96, z, 0.52, 2, 1.47);
        box(cream, x, 0.08, z, 0.64, 0.19, 1.48);
        cyl(dark, x, 0.4, z, 0.1, 0.74);
        box(dark, x, 0.74, z, 0.06, 0.08, 1.5);
      }
  for (let id of line(s)) {
    let { x, z } = node(id),
      d = Math.sign(stopPos(id).z - z);
    if (id % 6 === 5) x -= 8;
    box(teal, x + 4, 1.72, z + d * 3.13, 3, 0.14, 1.1);
    for (let i of [2.7, 5.3])
      box(dark, x + i, 0.86, z + d * 3.52, 0.09, 1.72, 0.1);
    box(gold, x + 4, 0.4, z + d * 3.29, 2.8, 0.16, 0.34);
  }
  for (let x of X)
    for (let z of Z) {
      for (let d of [1, -1]) {
        cyl(dark, x + 2.58 * d, 0.94, z + 2.65 * d, 0.08, 1.96);
        box(dark, x + 2.58 * d, 2.15, z + 2.65 * d, 0.28, 0.72, 0.27);
      }
    }
  // civic plaza
  for (let i = -8; i <= 8; i++)
    for (let j = -8; j <= 8; j++)
      box(
        [0xf5ddbd, 0xf5e1c8, 0xeed4b1][Math.floor(rand() * 3)],
        i,
        0.026,
        j,
        0.985,
        0.035,
        0.984,
      );
  for (let x of [-6.8, 3.55])
    for (let z of [-4.5, 0.25, 6.4]) {
      cyl(cream, x, 0.16, z, 2.3, 0.28);
      cyl(0x6da337, x, 0.32, z, 2.12, 0.08);
      tree(x, z, 1.42, true);
      for (let j = 0; j < 9; j++)
        shrub(x + Math.cos(j * 0.7) * 0.87, z + Math.sin(j * 0.7) * 0.87, 0.63);
    }
  for (let x of [-5.7, 2.7]) for (let z of [1.78, 5.25]) lamp(x, z);
  for (let i = 0; i < 14; i++) {
    let a = i * 0.45;
    if (Math.abs(Math.cos(a)) > 0.59)
      shrub(-1 + Math.cos(a) * 2.91, 3 + Math.sin(a) * 2.91, 0.74);
  }
  for (let z of [-6, -2, 2, 6]) {
    tree(8.05, z, 1.05);
    shrub(8.1, z + 1);
  }
  for (let x of [-5, 2, 6]) {
    tree(x, 7.55, 0.92);
    shrub(x + 0.9, 7.66);
  }
  for (let z of [-6, -3, 0.1]) tree(-7.9, z, 1.25);
  bench(-5.36, 3.3);
  bench(1.9, 3.3);
  ao(-1, 3, 7.5);
  ao(-1, -5, 12, 8);
  origin(-1, 0, 3);
  for (let [y, w, h, c] of [
    [0.12, 5.7, 0.17, 0xc69c77],
    [0.25, 5.25, 0.18, cream],
    [0.45, 4.3, 0.45, 0xe9bd86],
    [0.63, 4.54, 0.18, white],
    [0.73, 4.13, 0.05, 0x3acbdc],
    [1.14, 0.56, 0.79, cream],
    [1.51, 2, 0.17, cream],
    [1.63, 1.85, 0.08, 0x44dcee],
    [1.94, 0.26, 0.56, cream],
    [2.23, 0.97, 0.12, cream],
  ])
    cyl(c, 0, y, 0, w, h);
  for (let i = 0; i < 14; i++) {
    let a = (i * 2 * Math.PI) / 14;
    for (let j = 0; j < 10; j++) {
      let k = 0.91 + j * 0.079,
        dy = 0.008 - j * 0.022;
      let tilt = Math.atan2(0.079, dy);
      cyl(
        0x89edff,
        k * Math.sin(a),
        1.63 + 0.02 * j - 0.011 * j * j,
        k * Math.cos(a),
        0.034,
        Math.hypot(0.079, dy) + 0.016,
        0.034,
        Math.atan2(Math.cos(a) * Math.sin(tilt), Math.cos(tilt)),
        0,
        -Math.asin(Math.sin(a) * Math.sin(tilt)),
      );
    }
  }
  // beacon
  origin(17.45, 0, -4);
  cyl(0xb5a28e, 0, -0.95, 0, 4.85, 2.34);
  cyl(cream, 0, 0.23, 0, 4.95, 0.26);
  for (let i = 0; i < 5; i++)
    cyl(i % 2 ? red : white, 0, 1.1 + i * 1.44, 0, 2.62 - i * 0.18, 1.45);
  for (let h of [1.04, 3.85, 6.7]) {
    box(cream, 0, h, 1.26 - h * 0.051, 0.62, 0.94, 0.21);
    box(dark, 0, h, 1.39 - h * 0.051, 0.4, 0.73, 0.1);
  }
  for (let i = 0; i < 14; i++)
    cyl(
      red,
      Math.sin(i * 0.449) * 1.27,
      8.08,
      Math.cos(i * 0.449) * 1.27,
      0.07,
      0.88,
    );
  part("ring", red, 0, 8.48, 0, 2.51, 2.51, 0.95, Math.PI / 2);
  cyl(dark, 0, 7.64, 0, 2.8, 0.26);
  cyl(gold, 0, 8.33, 0, 1.66, 1.25);
  for (let i = 0; i < 8; i++)
    cyl(
      red,
      Math.sin(i * 0.785) * 0.87,
      8.34,
      Math.cos(i * 0.785) * 0.87,
      0.1,
      1.38,
    );
  part("cone", red, 0, 9.55, 0, 2.55, 1.28);
  ball(gold, 0, 10.26, 0, 0.31);
  function window(x, y, z, w, h, accent) {
    box(cream, x, y, z, w + 0.21, h + 0.22, 0.16);
    box(glass, x, y, z + 0.09, w, h, 0.055);
    box(cream, x, y, z + 0.13, 0.065, h, 0.07);
    box(cream, x, y + 0.18, z + 0.14, w, 0.075, 0.07);
    box(white, x, y - h / 2 - 0.11, z + 0.09, w + 0.34, 0.14, 0.31);
    if (accent) {
      for (let d of [-1, 1])
        box(accent, x + d * (w * 0.5 + 0.24), y, z, 0.27, h + 0.07, 0.15);
      box(wood, x, y - h / 2, z + 0.24, w + 0.02, 0.22, 0.32);
      for (let i = -2; i <= 2; i++)
        ball(
          i % 2 ? 0x569536 : pink,
          x + i * 0.2,
          y - h / 2 + 0.17,
          z + 0.26,
          0.29,
        );
    }
  }
  // Striped canopies, flower buckets and a chalkboard face the morning market.
  function flowerStand(x, z) {
    origin(x, 0, z, Math.PI / 2);
    for (let dx of [-0.89, 0.89]) {
      cyl(dark, dx, 0.36, 0.07, 0.66, 0.12, 0.66, 0, 0, Math.PI / 2);
      cyl(gold, dx, 0.36, 0.07, 0.25, 0.14, 0.25, 0, 0, Math.PI / 2);
      cyl(wood, dx, 1.36, -0.37, 0.07, 2.1);
    }
    box(wood, 0, 0.69, 0, 2.1, 0.4, 0.96);
    for (let j = 0; j < 9; j++)
      box(
        j % 2 ? cream : 0xf77d60,
        (j - 4) * 0.29,
        2.23,
        0,
        0.295,
        0.09,
        1.47,
        0.2,
      );
    for (let j = 0; j < 5; j++) {
      let u = (j - 2) * 0.39;
      cyl(teal, u, 1, 0, 0.38, 0.4);
      for (let k = 0; k < 8; k++) {
        const h = 1.26 + 0.18 * Math.sin(k * 5);
        ball(
          [pink, gold, white, red, 0xd187e2][j],
          u + Math.cos(k * 3) * 0.145,
          h,
          Math.sin(k) * 0.16,
          0.19,
        );
      }
    }
    obstacles.push({ x, z, r: 0.9 });
  }
  flowerStand(-7.46, 3.46);
  function tower() {
    origin(-1, 0, -5);
    for (let [y, w, h, c, d = w] of [
      [3, 8.5, 6, 0xffdb9d, 5],
      [0.37, 9, 0.62, cream, 5.42],
      [3.4, 8.8, 0.24, cream, 5.35],
      [6, 8.89, 0.4, cream, 5.45],
    ])
      box(c, 0, y, 0, w, h, d);
    part("hip", teal, 0, 7, 0, 9.2, 2.05, 5.6);
    for (let f of [-1, 1]) {
      for (let z of [-1.12, 1.12])
        for (let y of [1.98, 4.64]) {
          origin(-1, 0, -5, (f * Math.PI) / 2);
          window(z, y, 4.29, 1.08, 1.64, teal);
        }
    }
    origin(-1, 0, -5);
    for (let x of [-3.98, -1.76, 1.76, 3.98]) {
      box(cream, x, 3.18, 2.59, 0.31, 5.6, 0.38);
      box(white, x, 6, 2.59, 0.56, 0.46, 0.57);
      cyl(cream, x, 6.56, 2.59, 0.3, 0.7);
      ball(gold, x, 7, 2.59, 0.3);
    }
    for (let x of [-2.86, 2.86])
      for (let y of [1.98, 4.62]) window(x, y, 2.59, 1.21, 1.68, 0);
    for (let i = 0; i < 4; i++) {
      origin(-1, 0, -4.1, (i * Math.PI) / 2);
      box(0xffdeaa, 0, 5.23, 0, 3.4, 10.36, 3.4);
      for (let y of [0.46, 3.5, 6.51, 7.04, 10.22, 10.57])
        box(cream, 0, y, 0, 3.8, 0.23, 3.8);
      for (let x of [-1.49, 1.49]) box(cream, x, 5.24, 1.69, 0.24, 10, 0.22);
      cyl(wood, 0, 8.65, 1.79, 2.66, 0.18, 2.66, Math.PI / 2);
      cyl(gold, 0, 8.65, 1.91, 2.53, 0.14, 2.53, Math.PI / 2);
      cyl(white, 0, 8.65, 2, 2.32, 0.09, 2.32, Math.PI / 2);
      for (let j = 0; j < 12; j++)
        box(
          dark,
          Math.sin(j * 0.524) * 0.98,
          8.65 + Math.cos(j * 0.524) * 0.98,
          2.07,
          0.06,
          0.22,
          0.04,
          0,
          0,
          -j * 0.524,
        );
      window(0, 5.05, 1.74, 1.32, 1.78, teal);
      box(wood, 0, 1.68, 1.76, 1.95, 3, 0.22);
      box(dark, 0, 1.76, 1.91, 1.6, 2.64, 0.14);
      for (let x of [-0.37, 0.37]) box(0xffc66c, x, 2, 2.01, 0.59, 1.78, 0.12);
    }
    origin(-1, 0, -4.1);
    // Recessed arched doors and the main clock house.
    cyl(cream, 0, 2.59, 2.05, 2.43, 0.13, 2.43, Math.PI / 2);
    cyl(wood, 0, 2.59, 2.14, 2.09, 0.12, 2.09, Math.PI / 2);
    cyl(glass, 0, 2.59, 2.22, 1.85, 0.12, 1.85, Math.PI / 2);
    for (let a = -2; a <= 2; a++)
      box(
        gold,
        0.45 * Math.sin(a * 0.62),
        2.59 + 0.45 * Math.cos(a * 0.62),
        2.3,
        0.045,
        0.92,
        0.05,
        0,
        0,
        -a * 0.62,
      );
    box(wood, 0, 1.5, 2.3, 2.08, 2.26, 0.12);
    for (let f of [-1, 1]) {
      box(0x285862, 0.47 * f, 1.51, 2.39, 0.82, 1.94, 0.09);
      box(0xf6ba55, 0.47 * f, 1.78, 2.45, 0.59, 1.12, 0.04);
      ball(gold, 0.15 * f, 1.06, 2.51, 0.13);
      cyl(cream, 1.2 * f, 1.53, 2.16, 0.29, 2.75);
      box(white, 1.2 * f, 2.87, 2.16, 0.54, 0.21, 0.61);
      cyl(wood, 2.17 * f, 0.55, 2.57, 0.76, 0.83);
      part("cone", 0x387341, 2.17 * f, 1.76, 2.57, 0.88, 2);
      box(teal, 3.93 * f, 4.46, 1.95, 0.65, 2.08, 0.08);
      box(gold, 3.93 * f, 5.55, 1.95, 0.89, 0.09, 0.09);
      box(gold, 3.93 * f, 4.57, 2.01, 0.37, 0.37, 0.08, 0, 0, 0.785);
    }
    for (let i = 0; i < 8; i++) {
      let a = i * 0.785;
      origin(-1, 0, -4.1, a);
      cyl(0x185865, 0, 12.85, 1.14, 0.086, 5.06, 0.086, -0.44);
    }
    origin(-1, 0, -4.1);
    part("cone", teal, 0, 12.86, 0, 4.6, 4.66, 4.6, 0, 0.39);
    cyl(gold, 0, 15.35, 0, 0.12, 1.5);
    ball(gold, 0, 15.26, 0, 0.57);
    for (let i = 0; i < 4; i++)
      box(
        white,
        0,
        0.09 + i * 0.11,
        2.74 - i * 0.24,
        3.5 - i * 0.22,
        0.14,
        0.57,
      );
  }
  tower();
  for (let b of s.lots.slice(2)) {
    const { x, z, k, face: f, style: v } = b,
      angle = f < 0 ? Math.PI : 0;
    origin(x, 0, z, angle);
    const startObstacle = obstacles.length;
    if (!k) {
      box(0xe7c48e, 0, 0.06, 0, 5.8, 0.05, 5);
      for (let a of [-2, 2]) box(wood, a, 0.48, 2.1, 0.12, 0.9, 0.12);
      box(gold, 0, 0.72, 2.1, 4.45, 0.25, 0.14);
      continue;
    }
    if (k === 10) {
      for (let i = 0; i < 5; i++)
        tree(rand() * 5 - 2.5, rand() * 3 - 2.5, 1 + rand() * 0.68, i === 2);
      bench(0, 1);
      lamp(2, 1.65);
      shrub(-2, 1.65);
      for (let o of obstacles.slice(startObstacle)) {
        o.x = x + o.x * f;
        o.z = z + o.z * f;
      }
      continue;
    }
    const w = b.id < 4 ? 4.5 : 6.5 + (v % 3) * 0.26,
      depth = b.id < 4 ? 4.65 : 5.34;
    let floors =
        (b.id < 7 ? 2 : k === 6 ? 4 : k === 7 ? 1 : 2 + (v % 2)) + b.level - 1,
      H = floors * 2.28 + 0.68,
      c = walls[v % 8],
      roof = winter ? 0xf6f8fd : roofs[Math.floor(v / 8) % 7],
      trim = roofs[(v + 2) % 7];
    ao(0, 0, w + 3.45, depth + 3.1);
    box(c, 0, H * 0.5, 0, w, H, depth);
    for (let y of [0.24, 2.67, H - 0.28, H])
      box(cream, 0, y, 0, w + 0.26, 0.18, depth + 0.3);
    for (let a of [-1, 1])
      for (let d of [-1, 1])
        box(cream, a * (w / 2 - 0.1), H / 2, (d * depth) / 2, 0.24, H, 0.26);
    for (let i = 0; i < 4; i++) {
      let front = i === 0,
        side = i % 2 !== 0,
        L = side ? depth : w,
        D = (side ? w : depth) / 2;
      origin(x, 0, z, angle + (i * Math.PI) / 2);
      for (let j = 0; j < floors; j++)
        for (let n of L < 6 ? [-1, 1] : [-1, 0, 1]) {
          let u = n * L * (L < 6 ? 0.24 : 0.31),
            y = 1.51 + j * 2.26;
          if (!j && front && (n === 0 || L < 5)) continue;
          window(u, y, D, 1.05, j ? 1.23 : 1.49, front && j === 1 ? trim : 0);
        }
      if (
        (b.id === 2 || b.id === 3) &&
        Math.abs(Math.sin(angle + (i * Math.PI) / 2) + 1) < 0.001 &&
        k !== 1
      ) {
        for (let j = -4; j <= 4; j++) {
          const color = j % 2 ? white : b.id === 3 ? teal : red;
          box(color, j * 0.465, 2.4, D + 0.6, 0.47, 0.1, 1.28, 0.32);
          box(color, j * 0.465, 2.1, D + 1.19, 0.47, 0.29, 0.09);
        }
        box(wood, 0, 2.93, D + 0.17, 3.53, 0.81, 0.23);
        label(
          group,
          b.closed ? "歇业中" : b.name,
          x - D - 0.31,
          2.93,
          z,
          3.39,
          0.7,
          "#235447",
          -Math.PI / 2,
        );
      }
      if (front) {
        box(cream, 0, 1.25, D + 0.08, 1.64, 2.47, 0.16);
        box(trim, 0, 1.2, D + 0.18, 1.34, 2.29, 0.16);
        box(glass, 0, 1.49, D + 0.28, 1.04, 1.29, 0.07);
        ball(gold, 0.46, 1, D + 0.38, 0.14);
        box(cream, 0, 0.11, D + 0.25, 1.94, 0.2, 0.66);
        if (k !== 1) {
          const stripe = [red, teal, 0xe96a59, 0xffb229][b.id % 4];
          for (let j = -5; j <= 5; j++) {
            box(
              j % 2 ? stripe : white,
              (j * w) / 12,
              2.4,
              D + 0.58,
              w / 12 + 0.008,
              0.12,
              1.14,
              0.31,
            );
            box(
              j % 2 ? stripe : white,
              (j * w) / 12,
              2.13,
              D + 1.09,
              w / 12 + 0.008,
              0.3,
              0.08,
            );
          }
          box(wood, 0, 3, D + 0.22, 3.43, 0.85, 0.26);
          label(
            group,
            b.closed ? "歇业中" : b.name,
            x,
            3,
            z + f * (D + 0.37),
            3.33,
            0.8,
            b.closed ? "#716055" : ["#994622", "#205854", "#b74e3a"][b.id % 3],
            angle,
          );
        }
        shrub(w * 0.43, depth * 0.5 + 0.34, 0.78);
        if (k !== 1 && w > 5) {
          box(wood, -w * 0.42, 0.62, D + 0.63, 0.69, 1.13, 0.13, -0.16);
          box(0x28473c, -w * 0.42, 0.66, D + 0.72, 0.56, 0.87, 0.05, -0.16);
          for (let j = 0; j < 3; j++)
            box(
              cream,
              -w * 0.42,
              0.5 + j * 0.14,
              D + 0.79 - j * 0.022,
              0.34,
              0.031,
              0.03,
            );
        }
      }
    }
    origin(x, 0, z, angle);
    if (k === 7 || k === 6) {
      box(0x617986, 0, H + 0.13, 0, w - 0.1, 0.26, depth - 0.1);
      box(cream, 1, H + 0.48, -0.2, 1.66, 0.61, 1.35);
      if (k === 7)
        for (let h of [-2, -1]) {
          cyl(0xbf5c3f, h, H + 1.4, -1, 0.67, 3.7);
          cyl(cream, h, H + 2.84, -1, 0.73, 0.31);
        }
    } else {
      part("hip", roof, 0, H + 1.03, 0, w + 0.58, 2.24, depth + 0.62);
      box(roof, 0, H + 2.17, 0, w * 0.37, 0.18, depth * 0.36);
      for (let d of [-1, 1]) {
        let u = d * w * 0.225;
        box(cream, u, H + 0.68, 2.09, 1.15, 1.42, 1.32);
        window(u, H + 0.79, 2.8, 0.67, 0.82, 0);
        part("hip", roof, u, H + 1.59, 2.13, 1.57, 0.55, 1.82);
      }
      box(c, 1.62, H + 1.74, -0.77, 0.71, 2.25, 0.68);
      box(cream, 1.62, H + 2.87, -0.77, 0.9, 0.24, 0.87);
    }
    if (k === 9) {
      box(red, 0, H + 1.25, 2.62, 0.42, 1.72, 0.21);
      box(red, 0, H + 1.25, 2.62, 1.7, 0.42, 0.21);
    }
  }
  origin();
  for (let i = 0; i < 130; i++) {
    let a = i * 2.4,
      r = 88 + rand() * 25;
    ball(
      0x7abf89,
      Math.sin(a) * r,
      -6,
      Math.cos(a) * r,
      25,
      15 + rand() * 26,
      29,
    );
  }
  group.userData.obstacles = obstacles;
  flush();
  return group;
}
