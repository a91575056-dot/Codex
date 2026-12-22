import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
type P = [number, number, number];

const groups = new Map<string, T.MeshStandardMaterial>();
function material(c: number, metal = 0) {
  const key = c + "/" + metal;
  if (!groups.has(key))
    groups.set(
      key,
      new T.MeshStandardMaterial({
        color: c,
        roughness: metal ? 0.46 : 0.78,
        metalness: metal,
      }),
    );
  return groups.get(key)!;
}
const oak = material(0x916748),
  walnut = material(0x5c3e2b),
  black = material(0x272e29, 0.11),
  steel = material(0x919a94, 0.38),
  bright = material(0xc4c7b9, 0.35),
  green = material(0x41594a, 0.14),
  crust = material(0xa96330),
  dough = material(0xdcb88c),
  cream = material(0xd6c5a7),
  glass = new T.MeshStandardMaterial({
    color: 0xadc3b6,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
    roughness: 0.22,
  }),
  hot = new T.MeshStandardMaterial({
    color: 0x8e3e20,
    emissive: 0xbf702a,
    emissiveIntensity: 0.62,
    roughness: 0.46,
  }),
  pilot = new T.MeshStandardMaterial({
    color: 0xe2bb6a,
    emissive: 0x966729,
    emissiveIntensity: 0.8,
  });
const prototypes = new Map<string, T.Group>();
class Fabricate {
  parts = new Map<T.Material, T.BufferGeometry[]>();
  add(geo: T.BufferGeometry, p: P, m: T.Material) {
    geo.translate(...p);
    const parts = this.parts.get(m) ?? [];
    parts.push(geo);
    this.parts.set(m, parts);
  }
  box(p: P, w: number, h: number, d: number, m: T.Material) {
    this.add(new T.BoxGeometry(w, h, d), p, m);
  }
  cyl(
    p: P,
    top: number,
    bottom: number,
    height: number,
    m: T.Material,
    angle = 0,
  ) {
    this.add(
      new T.CylinderGeometry(top, bottom, height, 20).rotateX(angle),
      p,
      m,
    );
  }
  bun(p: P, color: T.Material = crust, rx = 0.14) {
    this.add(new T.SphereGeometry(1, 14, 8).scale(rx, 0.058, 0.081), p, color);
  }
  finish() {
    const result = new T.Group();
    for (const [mat, list] of this.parts) {
      const g = mergeGeometries(list, false);
      list.forEach((x) => x.dispose());
      if (g) result.add(new T.Mesh(g, mat));
    }
    return result;
  }
}
function buildPost(i: number, upgraded: boolean, stage: number) {
  const a = new Fabricate(),
    w = i === 3 ? 2.7 : 1.64;
  const table = (color: T.Material) => {
    a.box([0, 0.87, 0], w, 0.084, 0.86, color);
    a.box([0, 0.25, 0], w - 0.07, 0.055, 0.81, steel);
    for (const x of [-w / 2 + 0.09, w / 2 - 0.09])
      for (const z of [-0.34, 0.34])
        a.box([x, 0.42, z], 0.058, 0.84, 0.058, steel);
  };
  if (i === 0) {
    table(woodBench());
    a.box([0, 0.51, 0], 1.15, 0.4, 0.7, green);
    for (let j = -1; j <= 1; j++) {
      a.cyl([j * 0.45, 1.05, -0.1], 0.152, 0.13, 0.3, j === 0 ? bright : cream);
      a.cyl([j * 0.45, 1.213, -0.1], 0.162, 0.162, 0.026, walnut);
      a.box([j * 0.45, 1.05, 0.04], 0.111, 0.082, 0.014, oak);
    }
    if (upgraded) {
      a.box([0, 1.43, -0.22], 1.28, 0.054, 0.36, oak);
      for (let j = -1; j <= 1; j++)
        a.box([j * 0.34, 1.54, -0.22], 0.24, 0.16, 0.28, cream);
    }
  }
  if (i === 1) {
    table(bright);
    // The starter bench has a smaller mixer; the upgrade is taller with its own guard and controls.
    const size = upgraded ? 1.0 : 0.83;
    a.box([-0.33, 0.954, -0.08], 0.76, 0.1, 0.56, black);
    a.box([-0.33, 1.17, -0.29], 0.61 * size, 0.42, 0.12, steel);
    a.box([-0.32, 1.387, -0.16], 0.64 * size, 0.16, 0.48, bright);
    a.cyl([-0.31, 1.078, 0.082], 0.259 * size, 0.157 * size, 0.18, bright);
    a.cyl([-0.31, 1.171, 0.082], 0.243 * size, 0.243 * size, 0.013, dough);
    a.cyl([-0.31, 1.257, 0.06], 0.022, 0.022, 0.19, black);
    for (let j = -1; j <= 1; j++)
      a.box([-0.31 + j * 0.15, 1.263, 0.222], 0.014, 0.13, 0.016, steel);
    a.box([-0.61, 1.38, 0.092], 0.095, 0.065, 0.015, black);
    a.cyl([-0.61, 1.38, 0.103], 0.02, 0.02, 0.019, pilot, Math.PI / 2);
    a.box([0.44, 0.927, 0.075], 0.48, 0.024, 0.44, oak);
    a.bun([0.43, 1.0, 0.07], dough, 0.16);
  }
  if (i === 2) {
    const mid = stage === 0 ? 0.98 : 1.055;
    a.box([0, 0.132, 0], 1.51, 0.26, 0.92, black);
    a.box([0, mid, 0], 1.59, 1.51, 0.9, black);
    a.box([0, mid + 0.79, -0.035], 1.7, 0.17, 0.99, steel);
    a.box([0, mid + 0.929, -0.19], 1.53, 0.17, 0.6, black);
    a.cyl([0, mid + 1.147, -0.18], 0.148, 0.148, 0.28, steel);
    for (const y of [mid - 0.25, mid + 0.32]) {
      a.box([0, y, 0.457], 1.43, 0.49, 0.061, green);
      a.box([0, y, 0.49], 1.2, 0.27, 0.028, hot);
      a.box([0, y + 0.178, 0.54], 1.32, 0.043, 0.061, bright);
      for (let j = -1; j <= 1; j++)
        a.bun([j * 0.33, y - 0.061, 0.517], dough, 0.112);
      a.box([0, y - 0.169, 0.501], 1.23, 0.031, 0.031, steel);
    }
    a.box([0.66, mid + 0.68, 0.469], 0.18, 0.092, 0.027, bright);
    a.box([0.66, mid + 0.68, 0.489], 0.081, 0.035, 0.012, pilot);
    if (upgraded) {
      a.box([0, mid + 1.31, -0.14], 1.38, 0.085, 0.6, steel);
      a.box([0, 0.07, 0.49], 1.43, 0.072, 0.038, bright);
    }
  }
  if (i === 3) {
    a.box([0, 0.44, 0], 2.73, 0.86, 1.03, walnut);
    a.box([0, 0.88, 0], 2.77, 0.068, 1.09, oak);
    for (let j = -15; j <= 15; j++)
      a.box([j * 0.082, 0.46, 0.527], 0.037, 0.7, 0.024, oak);
    a.box([0, 0.098, 0.525], 2.74, 0.096, 0.045, black);
    for (const x of [-1.31, 1.31])
      for (const z of [-0.45, 0.47])
        a.box([x, 1.142, z], 0.035, 0.49, 0.038, black);
    for (const z of [-0.45, 0.47])
      a.box([0, 1.39, z], 2.66, 0.031, 0.033, black);
    a.box([0, 1.397, 0.005], 2.59, 0.013, 0.883, glass);
    a.box([0, 1.151, 0.468], 2.59, 0.45, 0.012, glass);
    for (const x of [-1.308, 1.308])
      a.box([x, 1.15, 0], 0.012, 0.46, 0.89, glass);
    for (let j = -4; j <= 4; j++)
      a.bun([j * 0.25, 0.974, 0.18], j % 2 ? crust : dough, 0.107);
    if (upgraded) {
      a.box([0, 1.069, -0.12], 2.48, 0.027, 0.53, oak);
      for (let j = -4; j <= 4; j++) a.bun([j * 0.25, 1.13, -0.15], crust, 0.1);
    }
  }
  if (i === 4) {
    table(upgraded ? bright : oak);
    for (const j of [-1, 0, 1]) {
      a.box([j * 0.31, 1.035, 0.1], 0.25, 0.23, 0.3, cream);
      a.box([j * 0.31, 1.153, 0.1], 0.088, 0.018, 0.285, walnut);
    }
    if (upgraded) a.box([-0.48, 1.39, -0.28], 0.87, 0.32, 0.32, green);
  }
  return a.finish();
}
function woodBench() {
  return oak;
}
export function studioPost(
  root: T.Group,
  i: number,
  x: number,
  z: number,
  turn: number,
  upgraded: boolean,
  stage: number,
) {
  const key = [i, +upgraded, +!!stage].join("/");
  if (!prototypes.has(key)) prototypes.set(key, buildPost(i, upgraded, stage));
  const obj = prototypes.get(key)!.clone();
  obj.position.set(x, 0, z);
  obj.rotation.y = (turn * Math.PI) / 2;
  root.add(obj);
  return obj;
}
