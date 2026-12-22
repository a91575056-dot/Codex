import { badge, station } from "./badges";
import { materialRuns, readRuns, type MaterialRun } from "./flow";
import { studioPost } from "./studio";
import kitUrl from "../v12/atelier.glb?url";
import {
  createElement,
  Wheat,
  Flame,
  Package,
  ShoppingBasket,
  Truck,
  Warehouse,
  Coffee,
  Flower2,
  Store,
} from "lucide";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { Actor } from "../v6/actors";
import { Walker } from "../v6/session";
import { Game, shops, available, stages, trained } from "./game";
import { Pt, Box, free, route, post, blocks, spots } from "./layout";

export async function world(
  g: Game,
  arrive: (i: number) => void,
  choose: (s: number) => void,
  quick: (i: number) => boolean = () => false,
) {
  const canvas = document.querySelector("canvas")!,
    labels = document.querySelector("main")!;
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(40, 1, 0.15, 100);
  const sun = new T.DirectionalLight(0xffead2, 1.96);
  sun.position.set(4, 9, 6);
  const glow = new T.PointLight(0xff9c44, 6, 3.5);
  scene.add(new T.HemisphereLight(0xfff8ed, 0xffc699, 1.75), sun, glow);
  const loader = new GLTFLoader();
  const design = document.body.dataset.design || "B";
  const studio = design === "D";
  const [bakery, kit] = await Promise.all([
    loader.loadAsync("/bakery.glb"),
    loader.loadAsync(kitUrl),
  ]);
  const rig =
    design === "B"
      ? null
      : await Promise.all(
          ["human", "street"].map((n) => loader.loadAsync("/" + n + ".glb")),
        );
  let sails: T.Object3D | undefined;
  const player = new Walker({ x: 0, z: 0 });
  class Doll {
    root = new T.Group();
    body: T.Object3D;
    parts: T.Object3D[] = [];
    phase = 0;
    constructor(public id: number) {
      const part = (name: string) => kit.scene.getObjectByName(name)!.clone();
      this.body = part("Villager" + (id === 0 ? 0 : 1 + ((id - 1) % 4)));
      this.root.add(this.body);
      for (const name of ["Boot", "Boot", "Glove", "Glove"]) {
        const limb = part(name);
        this.parts.push(limb);
        this.root.add(limb);
      }
      this.root.scale.setScalar(id ? 1 : 1.09);
    }
    sync(
      w: Walker,
      dt: number,
      product?: number,
      gesture?: string,
      ..._: number[]
    ) {
      this.root.visible = true;
      this.phase += dt * (w.walking ? 13 : 3);
      const f = Math.sin(this.phase + this.id),
        working = !w.walking && w.motion !== "idle";
      this.root.position.set(w.x, 0, w.z);
      this.root.rotation.y = w.yaw;
      this.body.position.y =
        0.032 * Math.abs(f) + (gesture === "cheer" ? 0.1 : 0);
      this.body.rotation.x = working ? 0.13 + 0.07 * f : 0;
      this.body.rotation.z = 0.035 * f;
      for (let j = 0; j < 2; j++) {
        const sign = j ? 1 : -1,
          step = w.walking ? sign * f : 0;
        this.parts[j].position.set(
          0.134 * sign,
          Math.max(0, step * 0.11),
          step * 0.14,
        );
        const arm = this.parts[2 + j];
        arm.position.set(sign * 0.31, 0.66, 0.04);
        arm.rotation.x =
          gesture === "cheer"
            ? -2.4
            : working
              ? -1.25 + 0.33 * f * sign
              : -0.35 + step * 0.66;
      }
    }
  }
  const actors: (Actor | Doll)[] = [];
  function actor(i: number, stationId?: number) {
    const idx = studio && stationId !== undefined ? 15 + stationId : i;
    if (!actors[idx]) {
      const costume = !studio
        ? i
        : stationId !== undefined
          ? stationId === 2
            ? 41
            : stationId === 3 || stationId === 4
              ? 42
              : stationId % 2
                ? 41
                : 42
          : i === 0
            ? 40
            : i === 8
              ? 43
              : i === 7
                ? 44
                : i === 10
                  ? 45
                  : 46;
      actors[idx] = rig ? new Actor(rig[0], i, rig[1], costume) : new Doll(i);
      const root = actors[idx].root;
      if (rig) root.scale.setScalar(design === "A" ? 0.94 : 1.24);
      if (i === 0 && rig && !studio) {
        const toque = kit.scene.getObjectByName("Toque")!.clone();
        toque.position.y = 1.68;
        root.add(toque);
      }
      scene.add(root);
    }
    return actors[idx];
  }
  actor(0).root.traverse((o) => o.layers.enable(1));
  scene.traverse((o) => {
    if (o instanceof T.Light) o.layers.enable(1);
  });
  camera.layers.enable(1);
  let half = 3.5,
    boxes: Box[] = [],
    targets: Pt[] = [],
    workers: { w: Walker; id: number }[] = [],
    venue = 0;
  let selected = -1,
    goal = -1,
    gesture = 0,
    place = -1,
    cinema = false,
    closeView = false;

  if (studio) {
    sun.position.set(-5, 9, 6);
    sun.color.setHex(0xffe4c3);
    sun.intensity = 1.65;
  }
  const tone = design === "A" ? 1 : design === "C" ? 2 : 0;
  sun.color.setHex([0xffe6c0, 0xffd2b2, 0xd4ddff][tone]);
  renderer.outputColorSpace = T.SRGBColorSpace;
  const lacquer = () =>
    ["Lagoon", "Paprika", "Plum"][g.paint ? g.paint - 1 : tone];
  let panX = 0,
    panZ = 0,
    scale = 1;
  let angle = studio
      ? 0.31
      : design === "A"
        ? 0.61
        : design === "C"
          ? -0.34
          : 0.11,
    pitch = studio
      ? 0.71
      : design === "A"
        ? 1.03
        : design === "C"
          ? 0.42
          : 0.66,
    zoom = design === "A" ? 1.08 : design === "C" ? 1.25 : 1.125,
    dpr = Math.min(1.6, devicePixelRatio);
  const sceneRoot = new T.Group();
  scene.add(sceneRoot);
  const vapour = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshBasicMaterial({
      color: 0xfffbea,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    }),
    6,
  );
  const puff = new T.Object3D();
  vapour.frustumCulled = false;
  scene.add(vapour);
  const trash = new Set<{ dispose(): void }>();
  const guests = Array.from({ length: 4 }, (_, i) => {
    const w = new Walker({ x: 1.9 - i * 0.67, z: 3.28 });
    w.yaw = Math.PI;
    return w;
  });

  const guestRoute = Array.from({ length: 4 }, () => "");
  const guestStart = Array.from({ length: 4 }, () => 0);
  const outgoing = new Walker({ x: 0, z: 0 });
  let servedUntil = 0;
  let knownLine = g.line.slice();
  let built = 0;
  const building: T.Object3D[] = [];
  function piece(name: string, x: number, y: number, z: number, scale = 1) {
    const obj = kit.scene.getObjectByName(name)!.clone();
    obj.position.set(x, y, z);
    obj.scale.setScalar(scale);
    const index = targets.findIndex((p) => p.x === x && p.z === z);
    if (!venue && index >= 0) obj.rotation.y = (g.turns[index] * Math.PI) / 2;
    sceneRoot.add(obj);
    return obj;
  }
  // A single instanced draw for each product including its trip between stations.
  function stock(name: string) {
    const m = kit.scene.getObjectByName(name) as T.Mesh;
    const inst = new T.InstancedMesh(m.geometry, m.material, 20);
    inst.frustumCulled = false;
    inst.count = 0;
    scene.add(inst);
    return inst;
  }
  function materialMesh(geo: T.BufferGeometry, color: number) {
    const inst = new T.InstancedMesh(
      geo,
      new T.MeshStandardMaterial({ color, roughness: 0.83 }),
      20,
    );
    inst.count = 0;
    inst.frustumCulled = false;
    scene.add(inst);
    return inst;
  }
  const goods = ["Bread0", "Bread1", "Bread2", "Parcel"].map(stock);
  const sackGeo = new T.SphereGeometry(1, 16, 10);
  const sackPos = sackGeo.attributes.position;
  for (let i = 0; i < sackPos.count; i++) {
    const y = sackPos.getY(i);
    const width = 1 - Math.max(0, y) * 0.39;
    sackPos.setXYZ(
      i,
      sackPos.getX(i) * width * 0.17,
      Math.max(-0.8, y) * 0.218,
      sackPos.getZ(i) * width * 0.135,
    );
  }
  sackGeo.computeVertexNormals();
  goods.push(
    materialMesh(sackGeo, 0xc5a473),
    materialMesh(
      new T.SphereGeometry(1, 16, 9).scale(0.21, 0.11, 0.15),
      0xffdab1,
    ),
  );
  function cartGeometry(metal: boolean) {
    const parts: T.BufferGeometry[] = [];
    function bar(
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
    ) {
      parts.push(new T.BoxGeometry(w, h, d).translate(x, y, z));
    }
    if (!metal) {
      bar(0, 0.67, 0, 0.56, 0.06, 0.94);
      bar(0, 0.23, 0, 0.52, 0.05, 0.89);
    } else {
      bar(0, 0.83, -0.42, 0.47, 0.035, 0.035);
      for (const x of [-0.21, 0.21])
        for (const z of [-0.4, 0.4]) {
          bar(x, 0.42, z, 0.038, 0.66, 0.038);
          parts.push(
            new T.CylinderGeometry(0.085, 0.085, 0.05, 10)
              .rotateZ(Math.PI / 2)
              .translate(x, 0.09, z),
          );
        }
    }
    const geometry = mergeGeometries(parts, false)!;
    for (const p of parts) p.dispose();
    return geometry;
  }
  const cart = [
    materialMesh(cartGeometry(false), 0x946541),
    materialMesh(cartGeometry(true), 0x324b41),
  ];
  let flowStamps = readRuns(g);
  const trips: (MaterialRun & { start: number; path: Pt[] })[] = [];
  const guestHandoff: { until: number; x: number; z: number } = {
    until: 0,
    x: 0,
    z: 0,
  };
  const unit = new T.Object3D();
  let delivery: Walker | undefined,
    lastJob = -1;

  function goodsFrame(t: number) {
    for (const pool of [...goods, ...cart]) pool.count = 0;
    if (venue) return;
    function add(kind: number, x: number, y: number, z: number, size = 1) {
      const m = goods[kind];
      if (m.count === 20) return;
      unit.position.set(x, y, z);
      unit.rotation.y = 0;
      unit.scale.setScalar(size);
      unit.updateMatrix();
      m.setMatrixAt(m.count++, unit.matrix);
    }
    if (studio) {
      for (const event of materialRuns(g, flowStamps)) {
        const a = event.from < 0 ? { x: -0.1, z: 1.1 } : targets[event.from];
        const b = targets[event.to];
        if (!a || !b) continue;
        const dock = (p: Pt) => ({ x: p.x, z: p.z + (p.z > 1 ? -1 : 1) });
        const from = dock(a);
        const path = route(from, dock(b), boxes, half);
        if (path.length)
          trips.push({ ...event, start: t, path: [from, ...path] });
      }
      flowStamps = readRuns(g);
      for (let i = trips.length - 1; i >= 0; i--) {
        const tr = trips[i];
        const progress = (t - tr.start) / 2250;
        if (progress >= 1) {
          trips.splice(i, 1);
          continue;
        }
        const segment = progress * (tr.path.length - 1);
        const a = tr.path[Math.floor(segment)],
          b = tr.path[Math.floor(segment) + 1];
        const x = T.MathUtils.lerp(a.x, b.x, segment % 1),
          z = T.MathUtils.lerp(a.z, b.z, segment % 1);
        const angle = Math.atan2(b.x - a.x, b.z - a.z);
        unit.position.set(x, 0, z);
        unit.scale.setScalar(1);
        unit.rotation.y = angle;
        unit.updateMatrix();
        for (const m of cart)
          if (m.count < 20) m.setMatrixAt(m.count++, unit.matrix);
        // Draw only a few pieces from the real batch, lined up on the trolley.
        const shown = Math.min(3, tr.amount);
        for (let j = 0; j < shown; j++) {
          const along = (j - (shown - 1) / 2) * 0.25;
          add(
            tr.kind,
            x + Math.sin(angle) * along,
            tr.kind === 4 ? 0.89 : 0.78,
            z + Math.cos(angle) * along,
            0.84,
          );
        }
      }
      for (const [i, kind] of [
        [1, 5],
        [2, -1],
        [4, 3],
      ] as const) {
        const at = targets[i],
          batch = g.pending[i === 4 ? 3 : i];
        if (!at || !batch.length || g.jobs[i] <= g.time) continue;
        add(
          kind < 0 ? Math.floor(batch[0] / 10) : kind,
          at.x + Math.sin(t * 0.004) * (i === 1 ? 0.18 : 0.02),
          i === 2 ? 1.16 : 1.13 + Math.sin(t * 0.007) * 0.025,
          at.z + 0.49,
          1.13,
        );
      }
      if (guestHandoff.until > t)
        add(3, guestHandoff.x, 1.12, guestHandoff.z, 1.08);
    }
    for (let j = 0; j < 3; j++) {
      const p = targets[[1, 2, 4][j]];
      g.bins[j]
        .slice(0, 4)
        .forEach((q, n) =>
          add(
            j === 2 ? 3 : studio && j === 0 ? 5 : q,
            p.x + (n % 2) * 0.39 - 0.64,
            j === 1 ? (g.stage === 0 ? 1.75 : 2.12) : 1.05,
            p.z + 0.29 - Math.floor(n / 2) * 0.31,
          ),
        );
    }
    if (!studio && player.walking && acting && goal > 0)
      add(
        goal === 3 || goal === 5 ? 3 : g.recipe,
        player.x + 0.39 * Math.sin(player.yaw),
        1.08,
        player.z + 0.39 * Math.cos(player.yaw),
      );
    if (delivery?.walking)
      add(
        3,
        delivery.x + 0.33 * Math.sin(delivery.yaw),
        0.94,
        delivery.z + 0.33 * Math.cos(delivery.yaw),
      );
    const shop = targets[3];
    for (let n = 0; n < Math.min(3, g.bins[2].length); n++)
      add(
        g.bins[2][n],
        shop.x - 0.46 + n * 0.47,
        g.stage ? 1.51 : 0.94,
        shop.z,
      );
    for (let j = 0; j < Math.min(4, Math.ceil(g.raw / 3)); j++)
      add(
        studio ? 4 : 3,
        targets[0].x - 0.56 + j * 0.36,
        studio ? 1.12 : 1.33,
        targets[0].z + 0.27,
      );
    if (g.stage >= 3 && g.bins[2].length) {
      const p = targets[5];
      add(3, p.x - 0.67 + (1.34 * (t % 2500)) / 2500, 1.08, p.z);
    }
    for (const m of [...goods, ...cart])
      if (m.count) m.instanceMatrix.needsUpdate = true;
  }
  let sale = 0,
    previous = g.sold;
  const marker = new T.Mesh(
    new T.RingGeometry(0.26, 0.3, 32),
    new T.MeshBasicMaterial({ color: 0xfabc44, side: T.DoubleSide }),
  );
  marker.rotation.x = -Math.PI / 2;
  scene.add(marker);
  const pick = new T.Raycaster(),
    plane = new T.Plane(new T.Vector3(0, 1, 0), 0);
  const target = new T.Vector3(),
    focus = new T.Vector3();
  const mats = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.7,
  });
  const props: T.BufferGeometry[] = [];
  function banner(
    title: string,
    x: number,
    y: number,
    z: number,
    width: number,
  ) {
    const c = document.createElement("canvas");
    c.width = 768;
    c.height = 128;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = g.stage === 4 ? "#792c28" : "#143d36";
    ctx.fillRect(0, 0, 768, 128);
    ctx.fillStyle = ctx.strokeStyle = "#ffe2a4";
    ctx.lineWidth = 5;
    ctx.strokeRect(8, 8, 752, 112);
    ctx.font = "bold 65px Georgia";
    ctx.textAlign = "center";
    ctx.fillText(title, 384, 87);
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    const geo = new T.PlaneGeometry(width, width / 6),
      mat = new T.MeshBasicMaterial({ map });
    const mesh = new T.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    sceneRoot.add(mesh);
    trash.add(geo);
    trash.add(mat);
    trash.add(map);
  }

  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
  ) {
    const geo = new T.BoxGeometry(w, h, d).translate(x, y, z);
    const rgb = new T.Color(color),
      colors = new T.Float32BufferAttribute(new Float32Array(72), 3);
    for (let j = 0; j < 24; j++) colors.setXYZ(j, rgb.r, rgb.g, rgb.b);
    geo.setAttribute("color", colors);
    props.push(geo);
  }
  function model(
    name: string,
    x: number,
    z: number,
    sx = 1,
    sy = 1,
    sz = 1,
    ox = 0,
    oz = 0,
  ) {
    const obj = bakery.scene.getObjectByName(name)!.clone();
    obj.scale.set(sx, sy, sz);
    obj.position.set(x - ox * sx, 0, z - oz * sz);
    sceneRoot.add(obj);
    return obj;
  }
  const gold = 0xd69842,
    jade = 0x155345,
    oak = 0x914c2c,
    cream = 0xffe1aa;
  function rack(x: number, z: number, height: number, color: number) {
    box(x, height * 0.5, z, 1.76, height, 1.02, color);
    box(x, height, z, 1.84, 0.09, 1.07, cream);
    for (const j of [-0.42, 0.42]) {
      box(x + j, height * 0.5, z + 0.518, 0.75, height * 0.8, 0.03, oak);
      box(x + j, height * 0.69, z + 0.557, 0.21, 0.036, 0.046, gold);
    }
  }
  function build() {
    const k = g.stage;
    half = stages[k].width / 2;
    boxes = blocks(g);
    targets = g.slots.slice(0, k >= 3 ? 6 : 5).map((_, i) => post(g, i));
    if (studio && k < 3) {
      const wall = [0xe2d1b8, 0x889e90, 0x9c8594][g.wall];
      scene.background = new T.Color(0x34453c);
      box(0, -0.53, 0, 90, 0.14, 80, 0x34453c);
      box(0, -0.22, 0, half * 2 + 0.4, 0.3, 8.42, 0x2b352d);
      box(0, -0.07, 0, half * 2, 0.11, 8.12, 0x82786a);
      const width = (half * 2) / 12;
      for (let x = 0; x < 12; x++)
        for (let z = 0; z < 13; z++) {
          const floorColors =
            g.floor === 1
              ? [0xae8d68, 0xb89a74, 0xbd9f79]
              : g.floor === 2
                ? [0xcac1b2, 0xc4bfb1, 0xbdb6a6]
                : [0xb7af9f, 0xc2bcae, 0xc0b6a5];
          box(
            -half + width * (x + 0.5),
            -0.019,
            (z - 6) * 0.616,
            width - 0.014,
            0.026,
            0.6,
            floorColors[(x + z * 5) % 3],
          );
        }
      box(0, 1.61, -4.04, half * 2, 3.21, 0.19, wall);
      box(0, 0.84, -3.928, half * 2, 1.61, 0.038, 0xbcb5a8);
      for (const y of [0.25, 0.51, 0.77, 1.03, 1.29, 1.55])
        box(0, y, -3.904, half * 2, 0.018, 0.021, 0xd8d2c4);
      for (let i = -half + 0.27; i < half; i += 0.48)
        box(i, 0.84, -3.903, 0.014, 1.61, 0.023, 0xd8d2c4);
      for (const x of [-half + 1.3, half - 1.3]) {
        box(x, 2.11, -3.876, 1.93, 1.71, 0.074, 0x2b3a32);
        box(x, 2.1, -3.83, 1.77, 1.55, 0.025, 0xa4bcc1);
        for (const dx of [-0.54, 0.54])
          box(x + dx, 2.1, -3.795, 0.043, 1.54, 0.029, 0x47575a);
        for (const y of [1.68, 2.12, 2.56])
          box(x, y, -3.792, 1.79, 0.039, 0.032, 0x47575a);
        box(x, 1.24, -3.78, 2.02, 0.071, 0.23, 0xb7a991);
      }
      box(-half, 0.46, -0.2, 0.12, 0.95, 7.7, 0x687b68);
      box(half, 0.31, -0.32, 0.12, 0.64, 7.3, 0x687b68);
      for (const x of [-half + 0.32, half - 0.32])
        box(x, 1.45, -3.72, 0.16, 2.9, 0.23, 0x333f38);
      banner(["M I E Z", "M O R I", "L U N A"][g.brand], 0, 2.89, -3.75, 1.76);
      targets.forEach(({ x, z }, i) => {
        if (!available(g, i)) return;
        studioPost(
          sceneRoot,
          i,
          x,
          z,
          g.turns[i],
          Boolean(g.modules & (1 << i)),
          k,
        );
        if (g.staff & (1 << i)) {
          const w = new Walker({ x, z: z + (z > 1 ? -1 : 1) });
          w.x += 0.46;
          w.yaw = z > 1 ? 0 : Math.PI;
          workers.push({ w, id: i });
        }
      });
      glow.position.set(targets[2].x, 1.08, targets[2].z + 0.63);
      glow.intensity = 2.1;
      return;
    }
    if (k < 2 || g.floor) {
      const planks = [
        [0xe1a363, 0xeab173, 0xe6a76c],
        [0xf2bd88, 0xd99960, 0xefad6a],
        [0xdeb390, 0xe2bd9e, 0xd3a587],
      ][g.floor || tone];
      box(0, -0.064, 0, half * 2, 0.1, 8.2, 0x8c4929);
      for (let j = 0; j < 20; j++) {
        const joint = (((j * 7) % 11) - 5) * 0.39;
        for (const [l, r] of [
          [-half, joint],
          [joint, half],
        ])
          box(
            (l + r) * 0.5,
            -0.033,
            j * 0.41 - 3.89,
            r - l - 0.009,
            0.066,
            0.402,
            planks[(j + (l === -half ? 1 : 0)) % 3],
          );
      }
      for (const z of [-1, 1])
        box(0, 0.005, z, half * 2, 0.006, 0.026, 0xffda99);
    } else model("floor", 0, 0, half / 5);
    if (k >= 2) {
      box(
        0,
        0.008,
        0.18,
        half * 1.22,
        0.011,
        1.31,
        k === 2 ? 0x633532 : 0x335450,
      );
      for (const z of [-0.366, 0.728])
        box(0, 0.018, z, half * 1.22, 0.005, 0.035, gold);
    }
    sails = undefined;
    if (k < 3) {
      if (design === "A") {
        for (const x of [-half + 0.6, half - 0.6])
          piece("Parasol", x, 0, -3.94, 1.39);
        for (let x = -half; x <= half; x += 0.5)
          box(x, 0.55, -4.12, 0.39, 1.1, 0.09, cream);
      } else if (design === "C") {
        box(0, 1.9, -4, half * 2, 3.8, 0.32, 0x26213d);
        for (let j = -3; j <= 3; j++) {
          box(j, 2.3, -3.8, 0.8, 1.65, 0.06, 0x348297);
          box(j, 3.24, -3.73, 0.98, 0.11, 0.06, 0xff5088);
        }
        box(0, 3.65, -3.48, half * 2, 0.23, 1.26, 0x431b45);
        scene.background = new T.Color(0x1a254a);
      } else {
        box(
          0,
          1.76,
          -4.18,
          half * 2,
          3.55,
          0.23,
          [0xffcc89, 0x8ac6ae, 0xc18baf][g.wall],
        );
        for (const x of [-half + 1.06, half - 1.06]) {
          box(x, 1.59, -4, 1.53, 2.97, 0.1, 0x72c0b3);
          piece("Arch", x, 0, -3.88);
          box(x, 1.61, -3.83, 0.08, 2.9, 0.1, cream);
          box(x, 1.88, -3.83, 1.53, 0.08, 0.1, cream);
        }
        box(0, 2.22, -4, 2.26, 4.54, 0.49, 0xb85031);
        sails = piece("Sails", 0, 3.26, -2.97, 0.86);
      }
    } else {
      box(0, 1.9, -4, half * 2, 3.8, 0.25, 0x7d5642);
      for (let x = -half + 1; x < half; x += 2) {
        box(x, 2.08, -3.84, 1.86, 2.95, 0.08, 0xbad4cf);
        for (const dx of [-0.88, 0, 0.88])
          box(x + dx, 2.08, -3.75, 0.065, 3.08, 0.1, 0x284142);
        for (const y of [1, 2.15, 3.45])
          box(x, y, -3.74, 1.86, 0.07, 0.1, 0x284142);
      }
      for (const side of [-1, 1])
        box(
          half * 0.5 * side,
          0.012,
          -0.41,
          half - 0.12,
          0.01,
          0.066,
          0xe8ac4d,
        );
    }
    const trim = [0x137462, 0xc95838, 0x595a90][tone];
    for (const side of [-1, 1]) {
      for (let z = -4; z <= 5; z += 2.1)
        piece("Citrus", side * (half + 1), -0.45, z, 1.32).rotation.y = 1.57;
      if (design === "B" && k < 3)
        piece("Valance", side * (half - 1.06), 3.42, -3.51);
    }
    // A cutaway on a terracotta courtyard, no surrounding district.
    box(0, -0.28, 0, half * 2 + 0.55, 0.41, 8.66, 0x824526);
    box(0, -0.51, 0, 85, 0.15, 65, [0x8bac77, 0xd4986f, 0x7e92a7][tone]);
    for (let x = -12; x <= 12; x += 2)
      box(x, -0.429, 0, 0.022, 0.012, 30, trim);
    for (let z = -12; z <= 12; z += 2)
      box(0, -0.429, z, 32, 0.012, 0.022, trim);
    for (const x of [-half + 0.85, half - 0.85])
      piece("Herbs", x, -0.38, 4.68, 1.07);
    for (let x = -half; x <= half; x += 2.85)
      piece("Citrus", x, 2.88, -5.15, 1.65);
    box(0, 2.81, -4.87, half * 2 + 0.8, 0.18, 1.1, oak);
    if (!k) {
      for (const x of [-3.25, -1.15, 1.15, 3.25])
        box(x, 1.8, -3.72, 0.13, 3.63, 0.17, oak);
      box(0, 3.51, -3.67, 7.2, 0.22, 0.34, oak);
    } else if (k === 1) {
      for (let x = -3.6; x < 4; x += 1.8) piece("Canopy", x, 3.65, -3.49);
    } else if (k === 2) {
      for (let x = -4.5; x <= 4.5; x += 2.25) piece("Arch", x, 0, -3.53, 1.29);
      for (const x of [-4.75, 4.75]) piece("Herbs", x, 0.04, 2.89, 0.81);
    }
    if (design === "C") model("left", -half, 0, 0.6, 1, 1, -5, 0);
    else
      for (const side of [-1, 1])
        box(
          side * half,
          0.45,
          0,
          0.12,
          0.89,
          8,
          [0x207368, 0x91553c, 0x594174][g.wall],
        );
    if (k >= 3)
      for (const side of [-1, 1])
        piece("Proofer", side * (half - 0.98), 0, 0.26);
    const p = targets;
    if (k === 1 && design !== "B")
      banner(["M I E Z", "M O R I", "L U N A"][g.brand], 0, 3.02, -3.59, 2.9);
    if (k === 2 && design !== "B")
      banner("P Â T I S S E R I E", 0, 3.38, -3.57, 4.2);
    if (g.modules & 1) building.push(piece("Store", p[0].x, 0, p[0].z));
    else piece(lacquer(), p[0].x, 0, p[0].z);
    if (!k) piece(lacquer(), p[1].x, 0, p[1].z);
    if (g.modules & 4) building.push(piece("Proofer", p[2].x, 0, p[2].z));
    else if (k > 0) building.push(piece("Oven", p[2].x, 0, p[2].z));
    else piece("Hearth", p[2].x, 0, p[2].z);
    glow.position.set(p[2].x, 1, p[2].z + 1);
    glow.intensity = k ? 1.8 : 3;
    if (k > 0) piece(lacquer(), p[1].x, 0, p[1].z);
    if (g.modules & 8) building.push(piece("Display", p[3].x, 0, p[3].z));
    else if (k === 0) {
      piece(lacquer(), p[3].x, 0, p[3].z).scale.x = 1.44;
      banner(
        ["M I E Z", "M O R I", "L U N A"][g.brand],
        p[3].x,
        0.49,
        p[3].z + 0.6,
        1.5,
      );
      for (let j = -1; j <= 1; j++)
        piece("Bread1", p[3].x + j * 0.46, 1.01, p[3].z - 0.26);
    } else {
      for (const name of ["shopfront", "glass"])
        model(name, p[3].x, p[3].z, 0.7, 1, 0.93, -0.4, 1.9);
    }
    if (g.modules & 16) building.push(piece("Sealer", p[4].x, 0, p[4].z));
    else piece(lacquer(), p[4].x, 0, p[4].z);
    if (!g.turns[4])
      for (let j = 0; j <= Math.min(3, k); j++) {
        box(p[4].x - 0.43, 0.99 + j * 0.18, p[4].z, 0.68, 0.17, 0.51, 0xd38a42);
        box(p[4].x - 0.43, 1.08 + j * 0.18, p[4].z, 0.09, 0.012, 0.52, cream);
      }
    if (k >= 2) {
      model("fixtures", 0, 0);
      box(0, 3.36, -3.66, half * 2, 0.13, 0.3, gold);
      for (const x of [-half + 0.72, half - 0.72])
        for (let j = 0; j < 3; j++) {
          box(x, 0.83 + j * 0.75, -3.73, 1.15, 0.08, 0.3, gold);
          for (let n = -1; n <= 1; n++)
            box(
              x + n * 0.3,
              1.05 + j * 0.75,
              -3.72,
              0.18,
              0.39,
              0.17,
              n ? jade : cream,
            );
        }
    }
    if (k >= 3) {
      const beam = k === 4 ? 0x782e24 : 0x225553;
      box(0, 3.68, -3.9, half * 2, 0.68, 0.41, beam);
      for (const x of [-half + 0.25, -3.98, 3.98, half - 0.25]) {
        box(x, 2, -3.59, 0.17, 4, 0.12, beam);
        box(x, 3.92, -3.59, 0.34, 0.16, 0.31, gold);
      }
      for (const side of [-1, 1]) {
        for (let j = 0; j < 3; j++) {
          box(5.32 * side, 1.5 + j * 0.47, -3.48, 2.15, 0.32, 0.21, 0x41616a);
          box(5.32 * side, 1.49 + j * 0.47, -3.34, 2.14, 0.17, 0.1, 0xb7d6cd);
        }
      }
      banner(
        k === 3
          ? "M I E Z    •    04"
          : "M I E Z    /    " + String(g.partners + 1).padStart(2, "0"),
        0,
        3.85,
        -3.4,
        6,
      );

      const { x, z } = p[5];
      building.push(piece("Belt", x, 0, z));
      if (g.modules & 32) {
        box(x, 1.65, z - 0.25, 1.8, 0.14, 0.18, jade);
        for (const dx of [-0.8, 0.8])
          box(x + dx, 1.26, z - 0.25, 0.11, 0.85, 0.12, jade);
      }
      for (const s of [-1, 1]) {
        const x = s * (half - 0.28);
        box(x, 1.48, -3.55, 0.22, 2.96, 0.24, jade);
        box(x, 2.96, -3.55, 0.37, 0.11, 0.4, gold);
      }
    }
    if (k === 4) {
      for (const x of [-6, 6]) {
        banner(x < 0 ? "Z O R I" : "F L O R A", x, 3.6, -3.31, 3.4);
        box(x, 0.012, 2.2, 2.5, 0.022, 2.55, 0x8d4426);

        rack(x, 2.16, 0.92, 0x143f43);
        boxes.push({ x, z: 2.16, w: 1.84, d: 1.22 });
        for (let j = 0; j < 3; j++)
          box(
            x - 0.43 + j * 0.45,
            1.21,
            2.16,
            0.39,
            0.51,
            0.75,
            j % 2 ? gold : oak,
          );
      }
    }
    p.forEach(({ x, z }, i) => {
      if (!available(g, i)) return;
      const sideways = g.turns[i] % 2;
      box(
        x,
        0.019,
        z,
        sideways ? 1.32 : i === 3 ? 2.58 : 1.98,
        0.015,
        sideways ? 1.98 : 1.32,
        0x835638,
      );
      for (let n = 0; n < g.equipment[i]; n++)
        box(x - 0.3 + n * 0.3, 0.46, z + 0.623, 0.21, 0.29, 0.039, gold);
      if (i === 1 && g.modules & 2) building.push(piece("Mixer", x, 1.01, z));
      if (g.staff & (1 << i)) {
        const w = new Walker({ x, z: z + (z > 1 ? -1 : 1) });
        w.x += 0.46;
        w.yaw = z > 1 ? 0 : Math.PI;
        workers.push({ w, id: i });
      }
    });
  }
  // Only fixed decor is grouped. Moving equipment keeps independent transforms.
  function instanceDecor() {
    for (const name of [
      "Herbs",
      "Canopy",
      "Arch",
      "Bread1",
      "Citrus",
      "Valance",
    ]) {
      const source = kit.scene.getObjectByName(name);
      if (!(source instanceof T.Mesh)) continue;
      const parts = sceneRoot.children.filter(
        (child) =>
          child instanceof T.Mesh && child.geometry === source.geometry,
      );
      if (parts.length < 2) continue;
      const batch = new T.InstancedMesh(
        source.geometry,
        source.material,
        parts.length,
      );
      parts.forEach((part, i) => {
        part.updateMatrix();
        batch.setMatrixAt(i, part.matrix);
        sceneRoot.remove(part);
      });
      batch.computeBoundingSphere();
      sceneRoot.add(batch);
      trash.add(batch);
    }
  }
  let acting = false;
  let generation = 0;
  async function rebuild(loc = venue) {
    const serial = ++generation;
    venue = loc;
    place = -1;
    selected = goal = -1;
    panX = panZ = 0;
    acting = false;
    player.path = [];
    workers = [];
    delivery = undefined;
    lastJob = -1;
    targets = [];
    trips.length = 0;
    flowStamps = readRuns(g);
    servedUntil = guestHandoff.until = 0;
    guestRoute.fill("");
    knownLine = g.line.slice();
    labels.replaceChildren();
    building.length = 0;
    sceneRoot.clear();
    trash.forEach((t) => t.dispose());
    trash.clear();
    actors.forEach((a, i) => (a.root.visible = !i));
    glow.visible = !loc;
    if (!loc) build();
    else {
      const { createShops, centre } = await import("./shops");
      if (serial !== generation) return;
      const kind = loc === 2 ? "flora" : "cafe",
        shop = createShops(kind),
        cx = centre[kind];
      const room = shop.group.children[0];
      room.position.x = 0;
      room.getObjectByName("front")!.visible = false;
      room.getObjectByName("east")!.visible = false;
      room.traverse((o) => {
        if (o instanceof T.Mesh) {
          trash.add(o.geometry);
          trash.add(o.material);
          if (o.material.map) trash.add(o.material.map);
        }
      });
      sceneRoot.add(room);
      half = 3.45;
      boxes = shop.obstacles.map((b) => ({ ...b, x: b.x - cx }));
      targets = [
        { x: -1.55, z: -1.65 },
        { x: 0, z: -1.65 },
        { x: 1.55, z: -1.65 },
      ];
      box(0, -0.48, 0, 85, 0.27, 70, 0x70977b);
      for (const x of [-2.8, 2.8]) piece("Herbs", x, -0.28, 3.69);
      const b = shops(g)[loc - 1];
      if (loc > 2) {
        banner("M I E Z   /   " + (loc - 2), 0, 2.97, -3.83, 4.16);
        piece("Display", -1.55, 0.04, 1.43);
        boxes.push({ x: -1.55, z: 1.43, w: 1.86, d: 1.22 });
        piece("Canopy", 0, 3.42, -3.7);
      }
      for (let j = 0; j < b.level; j++)
        box(
          -1.4 + j * 0.9,
          1.2,
          -1.34,
          0.42,
          0.25,
          0.24,
          loc === 1 ? jade : 0xbf5278,
        );
      if (b.barista) workers.push({ w: new Walker({ x: 0, z: -2.81 }), id: 1 });
    }
    if (loc) {
      box(0, -0.46, 0, 70, 0.1, 70, 0x94af78);
      for (let x = -8; x < 9; x += 1.65)
        for (const z of [-5.55, 6]) piece("Citrus", x, -0.35, z);
    }
    instanceDecor();
    if (props.length) {
      const geo = mergeGeometries(props)!;
      props.splice(0).forEach((p) => p.dispose());
      trash.add(geo);
      sceneRoot.add(new T.Mesh(geo, mats));
    }
    if (!free(player, boxes, half)) {
      player.x = 0;
      player.z = 0;
    }
    built = performance.now();
    markers();
  }
  let links: { el: HTMLButtonElement; p: Pt; y: number }[] = [];
  function markers() {
    labels.replaceChildren();
    links = [];
    const placing = place >= 0;
    (placing ? spots(g) : targets).forEach((p, i) => {
      if (
        placing
          ? (g.slots.includes(i) && available(g, g.slots.indexOf(i))) || i >= 9
          : !venue && !available(g, i)
      )
        return;
      const el = document.createElement("button");
      if (placing) el.textContent = "+";
      else
        el.innerHTML = badge(
          venue
            ? (["sack", "bun", "trade"][i] as "sack" | "bun" | "trade")
            : station[i],
        );
      el.className = placing ? "free" : "pin";
      el.dataset.index = String(i);
      el.onclick = () => (placing ? choose(i) : direct(i));
      labels.append(el);
      links.push({
        el,
        p,
        y: placing
          ? 0.25
          : venue
            ? 1.7
            : i === 2
              ? 1.87 + g.stage * 0.39
              : i === 0
                ? 1.8
                : 1.37,
      });
    });
  }

  function direct(i: number) {
    go(i);
    acting = quick(i);
    if (acting) gesture = performance.now() + 900;
  }
  function go(i: number, p = targets[i]) {
    acting = false;
    panX = panZ = 0;
    if (!p) return;
    selected = -1;
    goal = i;
    const end = i < 0 ? p : { x: p.x, z: p.z + (p.z > 1 ? -1 : 1) };
    player.path = route(player, end, boxes, half);
    const last = player.path.at(-1) || player;
    marker.position.set(last.x, 0.025, last.z);
  }
  await rebuild();
  const points = new Map<number, { x: number; y: number }>();
  let moveDistance = 0;
  canvas.onpointerdown = (e) => {
    points.set(e.pointerId, { x: e.clientX, y: e.clientY });
    canvas.setPointerCapture(e.pointerId);
    if (points.size === 1) moveDistance = 0;
  };
  canvas.onpointermove = (e) => {
    const old = points.get(e.pointerId);
    if (!old) return;
    const dx = e.clientX - old.x,
      dy = e.clientY - old.y;
    moveDistance += Math.hypot(dx, dy);
    const second = [...points.values()].find((p) => p !== old);
    if (second) {
      panX = T.MathUtils.clamp(
        panX - (dx * Math.cos(angle) - dy * Math.sin(angle)) * 0.012,
        -half,
        half,
      );
      panZ = T.MathUtils.clamp(
        panZ - (dy * Math.cos(angle) + dx * Math.sin(angle)) * 0.012,
        -3,
        3,
      );
      zoom = T.MathUtils.clamp(
        zoom +
          (Math.hypot(second.x - e.clientX, second.y - e.clientY) -
            Math.hypot(second.x - old.x, second.y - old.y)) *
            0.003,
        0.72,
        1.9,
      );
      moveDistance = 100;
    } else if (moveDistance > 5) {
      angle = T.MathUtils.clamp(angle + dx * 0.005, -1.1, 1.1);
      pitch = T.MathUtils.clamp(pitch + dy * 0.004, 0.31, 1.14);
    }
    old.x = e.clientX;
    old.y = e.clientY;
  };
  canvas.onpointercancel = (e) => points.delete(e.pointerId);
  canvas.onpointerup = (e) => {
    points.delete(e.pointerId);
    if (cinema || moveDistance > 7 || place >= 0) return;
    const r = canvas.getBoundingClientRect();
    pick.setFromCamera(
      new T.Vector2(
        (2 * (e.clientX - r.x)) / r.width - 1,
        1 - (2 * (e.clientY - r.y)) / r.height,
      ),
      camera,
    );
    let nearest = Infinity,
      hit = -1;
    targets.forEach((p, i) => {
      const box = new T.Box3(
        new T.Vector3(p.x - 0.75, 0, p.z - 0.58),
        new T.Vector3(p.x + 0.75, i === 2 ? 1.75 : 1.15, p.z + 0.58),
      );
      if (
        pick.ray.intersectBox(box, target) &&
        target.distanceTo(camera.position) < nearest
      ) {
        nearest = target.distanceTo(camera.position);
        hit = i;
      }
    });
    if (hit >= 0) {
      direct(hit);
      return;
    }
    if (!pick.ray.intersectPlane(plane, target)) return;
    const id = targets.findIndex(
      (p, i) =>
        (venue || available(g, i)) &&
        Math.abs(p.x - target.x) < 0.92 &&
        Math.abs(p.z - target.z) < 0.85,
    );
    if (id >= 0) direct(id);
    else go(-1, target);
  };
  canvas.onwheel = (e) =>
    (zoom = T.MathUtils.clamp(zoom - e.deltaY * 0.001, 0.72, 1.9));
  function resize() {
    renderer.setPixelRatio(dpr);
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    camera.aspect = canvas.clientWidth / canvas.clientHeight;
    camera.updateProjectionMatrix();
  }
  resize();
  addEventListener("resize", resize);
  let last = 0,
    t0 = 0,
    count = 0,
    slow = false;
  function draw(t: number) {
    requestAnimationFrame(draw);
    if (document.hidden || t - last < (slow ? 32 : 15)) return;
    const dt = Math.min(0.09, (t - last) / 1000);
    last = t;
    if (sails) sails.rotation.z += dt * (g.jobs[1] > g.time ? 0.95 : 0.18);
    player.speed = 4.3;
    player.move(dt);
    if (goal >= 0 && !player.walking) {
      const i = goal;
      goal = -1;
      const p = targets[i];
      if (p && Math.hypot(player.x - p.x, player.z - p.z) < 1.55) {
        selected = i;
        player.facing = Math.atan2(p.x - player.x, p.z - player.z);
        if (acting) gesture = t + 940;
        acting = false;
        arrive(i);
      }
    }
    if (t < gesture && !player.walking)
      player.motion =
        selected === 1 ? "mix" : selected === 2 ? "bake" : "serve";
    actor(0).sync(player, dt, venue === 1 ? -1 : g.recipe);
    workers.forEach(({ w, id }, j) => {
      const a = actor(j + 1, !venue ? id : undefined);
      w.motion = venue
        ? "serve"
        : trained(g, id) && g.jobs[id] > g.time
          ? id === 1
            ? "mix"
            : id === 2
              ? "bake"
              : "serve"
          : "idle";
      if (!venue && id === 4) {
        const checkout = targets[3],
          bench = targets[4];
        if (!w.walking && delivery === w) {
          delivery = undefined;
          w.path = route(
            w,
            { x: bench.x + 0.46, z: bench.z + (bench.z > 1 ? -1 : 1) },
            boxes,
            half,
          );
        } else if (
          !w.walking &&
          trained(g, id) &&
          g.jobs[id] !== lastJob &&
          g.bins[2].length
        ) {
          lastJob = g.jobs[id];
          delivery = w;
          w.path = route(w, { x: checkout.x, z: checkout.z - 1 }, boxes, half);
        }
        if (w.walking) w.move(dt);
      }
      a.sync(w, dt, venue === 1 ? -1 : g.recipe, undefined, 0, 121);
    });
    vapour.visible = !venue && g.jobs[2] > g.time;
    if (vapour.visible) {
      glow.intensity = 4 + Math.sin(t * 0.018);
      for (let j = 0; j < 6; j++) {
        const f = (t * 0.00055 + j / 6) % 1;
        puff.position.set(
          targets[2].x + 0.4 + 0.18 * Math.sin(j + t * 0.003),
          2 + f * 1.35,
          targets[2].z,
        );
        puff.scale.setScalar(0.14 * Math.sin(f * Math.PI));
        puff.updateMatrix();
        vapour.setMatrixAt(j, puff.matrix);
      }
      vapour.instanceMatrix.needsUpdate = true;
    } else glow.intensity = g.stage ? 1.8 : 3;
    for (const m of building)
      m.scale.y =
        0.05 + 0.95 * Math.min(1, Math.max(0, t - built) / 470) ** 0.5;
    if (!venue) {
      if (previous !== g.sold) {
        sale = t;
        previous = g.sold;
        if (studio && g.jobs[3] > g.time) {
          const soldIndex = knownLine.findIndex(
            (guest) => !g.line.includes(guest),
          );
          if (soldIndex >= 0 && soldIndex < guests.length) {
            const prior = guests[soldIndex];
            outgoing.x = prior.x;
            outgoing.z = prior.z;
            outgoing.facing = outgoing.yaw = Math.PI * 0.5;
            outgoing.speed = 1.67;
            outgoing.path = [{ x: half + 0.4, z: 3.48 }];
            servedUntil = t + 3400;
          }
        }
      }
      knownLine = g.line.slice();
      if (studio && outgoing.walking && servedUntil > t) {
        outgoing.move(dt);
        actor(12).sync(
          outgoing,
          dt,
          undefined,
          t - sale < 330 ? "cheer" : "look",
          0,
          121,
        );
        guestHandoff.x = outgoing.x + Math.sin(outgoing.yaw) * 0.27;
        guestHandoff.z = outgoing.z + Math.cos(outgoing.yaw) * 0.27;
        guestHandoff.until = t + 100;
      } else if (actors[12]) actors[12].root.visible = false;
      guests.forEach((guest, j) => {
        const id = [8, 7, 10, 11][j];
        if (!g.line[j]) {
          if (actors[id]) actors[id].root.visible = false;
          guestRoute[j] = "";
          return;
        }
        const px = targets[3].x + 0.91 - j * 0.68;
        if (studio) {
          const customer = g.line[j];
          const key = customer.arrival + ":" + customer.kind;
          if (guestRoute[j] !== key) {
            const oldSlot = guestRoute.indexOf(key);
            const oldX =
              oldSlot < 0 ? -half + 0.14 + j * 0.35 : guests[oldSlot].x;
            guestRoute[j] = key;
            guestStart[j] = t;
            guest.x = oldX;
            guest.z = 3.42;
            guest.yaw = guest.facing = Math.PI / 2;
            guest.speed = 2.15;
            guest.path = [{ x: px, z: 3.32 }];
          }
          guest.move(dt);
          if (!guest.walking) guest.facing = Math.PI;
        } else {
          guest.x = px + Math.sin(t * 0.001 + j) * 0.045;
          guest.z = 3.32 + Math.max(0, 1 - (t - sale) / 1000) * 0.18;
        }
        actor(id).sync(
          guest,
          dt,
          undefined,
          t - sale < 900 && j === 0 ? "cheer" : "look",
          0,
          121,
        );
      });
    }
    goodsFrame(t);
    marker.visible = player.walking && !cinema;
    const a = closeView
      ? player.yaw + 0.23
      : angle + (cinema ? 0.23 * Math.sin(t * 0.00034) : 0);
    const elevation = closeView ? 0.19 : pitch;
    scale = T.MathUtils.lerp(scale, zoom, Math.min(1, dt * 8));
    const radius = closeView
      ? Math.max(4.5, 2.1 / camera.aspect) / scale
      : Math.max(9.8, 6.58 / camera.aspect / 0.72) / scale;
    const follow = half > 4 ? 0.84 : 0.38;
    focus.lerp(
      closeView
        ? target.set(player.x, 1.02, player.z)
        : target.set(panX + player.x * follow, 0.83, panZ + player.z * 0.44),
      Math.min(1, dt * 6),
    );
    camera.position
      .set(
        Math.sin(a) * Math.cos(elevation),
        Math.sin(elevation),
        Math.cos(a) * Math.cos(elevation),
      )
      .multiplyScalar(radius)
      .add(focus);
    camera.lookAt(focus);
    renderer.render(scene, camera);
    const r = canvas.getBoundingClientRect();
    const front = g.line[0];
    if (
      front &&
      !venue &&
      !cinema &&
      (!studio || !guests[0].walking || t - guestStart[0] > 800)
    ) {
      target.set(guests[0].x, 2.01, guests[0].z).project(camera);
      order.style.transform =
        "translate(" +
        Math.round(((target.x + 1) * r.width) / 2 - 28) +
        "px," +
        Math.round(((1 - target.y) * r.height) / 2 - 30) +
        "px)";
      order.textContent =
        t - sale < 900
          ? "♥"
          : (front.vip ? "★ " : "") +
            ["🥖", "🥐", "🍫"][front.want] +
            " " +
            (front.expires - g.time) +
            "s";
      order.hidden = false;
    } else order.hidden = true;
    if (!cinema) {
      const positions: { x: number; y: number }[] = [];
      for (const { el, p, y } of links) {
        target.set(p.x, y, p.z).project(camera);
        const x = Math.round(
          T.MathUtils.clamp(
            r.left + ((target.x + 1) * r.width) / 2 - 19,
            5,
            r.width - 46,
          ),
        );
        let h = Math.round(
          T.MathUtils.clamp(
            r.top + ((1 - target.y) * r.height) / 2 - 19,
            79,
            r.height * (camera.aspect < 0.85 ? 0.72 : 0.78),
          ),
        );
        const origin = h;
        for (
          let j = 1;
          j <= 12 &&
          positions.some(
            (o) => Math.abs(o.x - x) < 42 && Math.abs(o.y - h) < 42,
          );
          j++
        ) {
          const dy = Math.ceil(j / 2) * 44;
          h = origin + (j % 2 || origin - dy < 79 ? dy : -dy);
        }
        positions.push({ x, y: h });
        el.style.transform = "translate(" + x + "px," + h + "px)";
      }
    }
    if (++count === 50) {
      if (t0 && t - t0 > 1250 && !slow) {
        if (dpr > 1) dpr = Math.max(1, dpr - 0.25);
        else slow = true;
        resize();
      }
      count = 0;
      t0 = t;
    }
  }
  const order = document.createElement("div");
  order.className = "wish";
  document.body.append(order);
  const thumbs = new Map<string, string>();
  function preview(id: number, turn: number) {
    const key = id + "-" + turn;
    const cached = thumbs.get(key);
    if (cached) return cached;
    const model = kit.scene
      .getObjectByName(
        ["Store", "Mixer", "Proofer", "Display", "Sealer", "Belt"][id],
      )!
      .clone();
    const stage = new T.Scene(),
      cam = new T.OrthographicCamera(-1.85, 1.85, 1.85, -1.85, 0.1, 30);
    model.rotation.y = (turn * Math.PI) / 2;
    const bounds = new T.Box3().setFromObject(model);
    model.position.sub(bounds.getCenter(new T.Vector3()));
    const light = new T.DirectionalLight(0xfff6e2, 2.3);
    light.position.set(-3, 5, 4);
    stage.add(model, light, new T.HemisphereLight(0xffffff, 0xffdfac, 1.7));
    cam.position.set(3, 2.5, 6);
    cam.lookAt(0, 0, 0);
    const size = Math.min(canvas.width, canvas.height);
    renderer.setViewport(
      0,
      0,
      size / renderer.getPixelRatio(),
      size / renderer.getPixelRatio(),
    );
    renderer.render(stage, cam);
    const img = document.createElement("canvas");
    img.width = img.height = 232;
    img
      .getContext("2d")!
      .drawImage(canvas, 0, canvas.height - size, size, size, 0, 0, 232, 232);
    renderer.setViewport(
      0,
      0,
      canvas.width / renderer.getPixelRatio(),
      canvas.height / renderer.getPixelRatio(),
    );
    renderer.render(scene, camera);
    const url = img.toDataURL();
    thumbs.set(key, url);
    return url;
  }
  requestAnimationFrame(draw);
  return {
    preview,
    go,
    direct,
    floor: (x: number, y: number) => {
      const r = canvas.getBoundingClientRect();
      pick.setFromCamera(
        new T.Vector2(
          (2 * (x - r.x)) / r.width - 1,
          1 - (2 * (y - r.y)) / r.height,
        ),
        camera,
      );
      return pick.ray.intersectPlane(plane, new T.Vector3());
    },
    rebuild,
    place: (i: number) => {
      place = i;
      markers();
    },
    film: (v: boolean) => {
      cinema = v;
      resize();
    },
    portrait: (on: boolean) => {
      closeView = on;
      camera.layers.set(on ? 1 : 0);
      if (!on) camera.layers.enable(1);
      if (on) {
        zoom = 1;
        panX = panZ = 0;
      }
    },
    play: () => (gesture = performance.now() + 1100),
    near: (i: number) => selected === i,
    stats: () => {
      const { calls, triangles } = renderer.info.render;
      return { calls, triangles };
    },
  };
}
