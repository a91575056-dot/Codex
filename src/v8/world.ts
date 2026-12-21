import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { Actor } from "../v6/actors";
import { Walker } from "../v6/session";
import { Game, available, stages, trained } from "./game";
import { Pt, Box, free, route, post, blocks, spots } from "./layout";

export async function world(
  g: Game,
  arrive: (i: number) => void,
  choose: (s: number) => void,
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
  const [bakery, human, lod] = await Promise.all(
    ["bakery", "human", "street"].map((n) =>
      loader.loadAsync("/" + n + ".glb"),
    ),
  );
  const player = new Walker({ x: 0, z: 0 });
  const actors: Actor[] = [];
  function actor(i: number) {
    if (!actors[i]) {
      actors[i] = new Actor(human, i, lod);
      scene.add(actors[i].root);
    }
    return actors[i];
  }
  actor(0);
  let half = 3.5,
    boxes: Box[] = [],
    targets: Pt[] = [],
    workers: { w: Walker; id: number }[] = [],
    venue = 0;
  let selected = -1,
    goal = -1,
    gesture = 0,
    place = -1,
    cinema = false;
  let angle = 0.22,
    pitch = 0.58,
    zoom = 1,
    dpr = Math.min(1.6, devicePixelRatio);
  const sceneRoot = new T.Group();
  scene.add(sceneRoot);
  const trash = new Set<{ dispose(): void }>();
  const guest = new Walker({ x: 0.64, z: 3.29 });
  guest.yaw = Math.PI;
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
    model("floor", 0, 0, half / 5);
    model("back", 0, 0, half / 5);
    model("left", -half, 0, 0.6, 1, 1, -5, 0);
    const p = targets;
    if (k === 1) banner("M I E Z", 0, 3.02, -3.59, 2.9);
    if (k === 2) banner("P Â T I S S E R I E", 0, 3.38, -3.57, 4.2);
    model(
      "storage",
      p[0].x,
      p[0].z,
      0.67,
      k === 0 ? 0.54 : 0.91,
      0.84,
      3.3,
      -3.45,
    );
    model("workbench", p[1].x, p[1].z, 0.72, 0.92, 0.88, -2.6, -0.45);
    model(
      "oven",
      p[2].x,
      p[2].z,
      0.67,
      [0.51, 0.77, 0.91, 1, 1][k],
      0.89,
      -1.1,
      -3.38,
    );
    glow.position.set(p[2].x, 1, p[2].z + 1);
    if (k === 0) {
      rack(p[3].x, p[3].z, 0.86, oak);
      for (let j = -1; j <= 1; j++)
        box(p[3].x + j * 0.46, 0.99, p[3].z, 0.36, 0.15, 0.49, 0xe7a053);
    } else {
      for (const name of ["shopfront", "glass"])
        model(name, p[3].x, p[3].z, 0.7, 1, 0.93, -0.4, 1.9);
    }
    rack(p[4].x, p[4].z, 0.86, k ? jade : oak);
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
        box(x, 2, -3.59, 0.17, 4, 0.19, beam);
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
      rack(x, z, 0.72, 0x374d55);
      for (let j = -4; j <= 4; j++)
        box(x + j * 0.185, 0.81, z, 0.145, 0.066, 1, 0xbababa);
      box(x, 0.99, z, 0.68, 0.36, 0.6, 0xdf984b);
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
      for (let n = 0; n < g.equipment[i]; n++)
        box(x - 0.3 + n * 0.3, 0.46, z + 0.623, 0.21, 0.29, 0.039, gold);
      if (g.modules & (1 << i)) {
        const dy = i === 2 ? 1.41 : i === 0 ? 1.18 : 0.99;
        box(x + 0.43, dy, z + 0.27, 0.62, 0.2, 0.66, 0x293d3b);
        box(
          x + 0.43,
          dy + 0.32,
          z + 0.02,
          0.56,
          0.54,
          0.27,
          i % 2 ? jade : 0xa44323,
        );
        box(x + 0.43, dy + 0.62, z + 0.19, 0.62, 0.16, 0.64, gold);
        box(x + 0.43, dy + 0.22, z + 0.38, 0.42, 0.26, 0.29, cream);
      }
      if (g.staff & (1 << i)) {
        const w = new Walker({ x, z: z + (z > 1 ? -1 : 1) });
        w.x += 0.46;
        w.yaw = z > 1 ? 0 : Math.PI;
        workers.push({ w, id: i });
      }
    });
  }
  let generation = 0;
  async function rebuild(loc = venue) {
    const serial = ++generation;
    venue = loc;
    place = -1;
    selected = goal = -1;
    player.path = [];
    workers = [];
    targets = [];
    labels.replaceChildren();
    sceneRoot.clear();
    trash.forEach((t) => t.dispose());
    trash.clear();
    actors.forEach((a, i) => (a.root.visible = !i));
    glow.visible = !loc;
    if (!loc) build();
    else {
      const { createShops, centre } = await import("../v6/shops");
      if (serial !== generation) return;
      const kind = loc === 1 ? "cafe" : "flora",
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
      const b = g.shops[loc - 1];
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
      el.textContent = placing ? "+" : String(i + 1);
      el.className = placing ? "free" : "pin";
      el.onclick = () => (placing ? choose(i) : go(i));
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
  function go(i: number, p = targets[i]) {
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
    if (!pick.ray.intersectPlane(plane, target)) return;
    const id = targets.findIndex(
      (p, i) =>
        (venue || available(g, i)) &&
        Math.abs(p.x - target.x) < 0.92 &&
        Math.abs(p.z - target.z) < 0.85,
    );
    go(id, id < 0 ? target : targets[id]);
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
    player.speed = 3;
    player.move(dt);
    if (goal >= 0 && !player.walking) {
      const i = goal;
      goal = -1;
      const p = targets[i];
      if (p && Math.hypot(player.x - p.x, player.z - p.z) < 1.55) {
        selected = i;
        player.facing = Math.atan2(p.x - player.x, p.z - player.z);
        arrive(i);
      }
    }
    if (t < gesture && !player.walking)
      player.motion =
        selected === 1 ? "mix" : selected === 2 ? "bake" : "serve";
    actor(0).sync(player, dt, venue === 1 ? -1 : g.recipe);
    workers.forEach(({ w, id }, j) => {
      const a = actor(j + 1);
      w.motion = venue
        ? "serve"
        : trained(g, id) && g.jobs[id] > g.time
          ? id === 1
            ? "mix"
            : id === 2
              ? "bake"
              : "serve"
          : "idle";
      a.sync(w, dt, venue === 1 ? -1 : g.recipe, undefined, 0, 121);
    });
    if (!venue) {
      if (previous !== g.sold) {
        sale = t;
        previous = g.sold;
      }
      const customer = actor(8);
      guest.x = 0.66 + Math.sin(t * 0.001) * 0.07;
      guest.z = 3.28 + Math.max(0, 1 - (t - sale) / 1100) * 0.2;
      customer.sync(
        guest,
        dt,
        undefined,
        t - sale < 1100 ? "cheer" : "look",
        0,
        121,
      );
    }
    marker.visible = player.walking && !cinema;
    const a = angle + (cinema ? 0.23 * Math.sin(t * 0.00034) : 0);
    const radius =
      Math.max(
        11,
        Math.min(2 * half + 1.25, 17.8) / camera.aspect / 0.72,
        half * 1.6,
      ) / zoom;
    focus.set(
      player.x * (half > 5.5 ? 0.38 : 0.18) + (half > 8 ? 0.92 : 0),
      0.69,
      player.z * 0.2,
    );
    camera.position
      .set(
        Math.sin(a) * Math.cos(pitch),
        Math.sin(pitch),
        Math.cos(a) * Math.cos(pitch),
      )
      .multiplyScalar(radius)
      .add(focus);
    camera.lookAt(focus);
    renderer.render(scene, camera);
    const r = canvas.getBoundingClientRect();
    if (!cinema)
      for (const { el, p, y } of links) {
        target.set(p.x, y, p.z).project(camera);
        el.style.transform =
          "translate(" +
          Math.round(r.left + ((target.x + 1) * r.width) / 2 - 19) +
          "px," +
          Math.round(r.top + ((1 - target.y) * r.height) / 2 - 19) +
          "px)";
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
  requestAnimationFrame(draw);
  return {
    go,
    rebuild,
    place: (i: number) => {
      place = i;
      markers();
    },
    film: (v: boolean) => {
      cinema = v;
      resize();
    },
    play: () => (gesture = performance.now() + 1100),
    near: (i: number) => selected === i,
    stats: () => {
      const { calls, triangles } = renderer.info.render;
      return { calls, triangles };
    },
  };
}
