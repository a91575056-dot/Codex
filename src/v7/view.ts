import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { Actor } from "../v6/actors";
import { Walker } from "../v6/session";
import { Game, has } from "./game";

export async function atelier(canvas: HTMLCanvasElement, g: Game) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(40, 1, 0.2, 60);
  const loader = new GLTFLoader();
  const [room, human, lod] = await Promise.all(
    ["bakery", "human", "street"].map((n) =>
      loader.loadAsync("/" + n + ".glb"),
    ),
  );
  const shop = room.scene;
  shop.getObjectByName("workbench")!.traverse((o) => {
    if (o instanceof T.Mesh && o.material.color)
      o.material = o.material.clone();
  });
  shop.getObjectByName("pendants")!.visible = false;
  const sun = new T.DirectionalLight(0xffe1bd, 2.05);
  sun.position.set(4, 8, 6);
  const glow = new T.PointLight(0xff822f, 5, 3);
  glow.position.set(-1, 1.2, -2.2);
  scene.add(shop, new T.HemisphereLight(0xfff4ea, 0xffc699, 1.82), sun, glow);
  const people = [0, 1, 2, 4].map((v, i) => {
    const actor = new Actor(human, v, lod);
    const w = new Walker({
      x: [-0.65, -2.6, 1, 0][i],
      z: [0.22, -1.44, 0.89, 3][i],
    });
    w.yaw = [0.34, 0, 0, 3.14][i];
    scene.add(actor.root);
    return { actor, w };
  });
  const board = new T.Group();
  const labels = document.createElement("canvas");
  labels.width = 512;
  labels.height = 128;
  const ctx = labels.getContext("2d")!,
    map = new T.CanvasTexture(labels);
  map.colorSpace = T.SRGBColorSpace;
  const sign = new T.Mesh(
    new T.PlaneGeometry(3.3, 0.825),
    new T.MeshBasicMaterial({ map }),
  );
  sign.position.set(-0.39, 0.52, 2.48);
  board.add(sign);
  scene.add(board);
  // Accent lamps identify the supervisor and the active recipe from a distance.
  const badge = new T.Mesh(
    new T.TorusGeometry(0.13, 0.035, 6, 20),
    new T.MeshBasicMaterial({ color: 0xffd665 }),
  );
  badge.position.set(-2.6, 2.05, -1.43);
  scene.add(badge);
  const iron = new T.Mesh(
    new T.BoxGeometry(2.45, 0.76, 0.12),
    new T.MeshStandardMaterial({ color: 0x273e38 }),
  );
  iron.position.set(-1.09, 0.57, -2.56);
  const trim = new T.Mesh(
    new T.BoxGeometry(1.92, 0.055, 0.15),
    new T.MeshStandardMaterial({ color: 0xe7ad55 }),
  );
  trim.position.set(-1.09, 0.79, -2.54);
  scene.add(iron, trim);
  let signature = "";
  function update() {
    const key = [g.owned, g.rank, g.recipe, g.source, g.taught].join();
    if (signature === key) return;
    signature = key;
    ctx.fillStyle = has(g, 7) ? "#72302a" : "#104c43";
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = ctx.fillStyle = "#ffdf9b";
    ctx.lineWidth = 3;
    ctx.strokeRect(7, 7, 498, 114);
    ctx.font = "bold 59px Georgia";
    ctx.textAlign = "center";
    ctx.fillText(
      "M I E Z" +
        (has(g, 8)
          ? "   × " +
            (1 +
              Number(has(g, 8)) +
              Number(has(g, 9)) +
              Number(has(g, 10)) +
              g.rank)
          : ""),
      256,
      85,
    );
    map.needsUpdate = true;
    badge.visible = has(g, 6);
    iron.visible = trim.visible = !has(g, 2);
    shop.getObjectByName("workbench")!.position.x = has(g, 0) ? 0 : -0.48;
    shop.getObjectByName("workbench")!.traverse((o) => {
      if (o instanceof T.Mesh && o.material.color)
        o.material.color.setScalar(has(g, 0) ? 1 : 0.68);
    });
    shop.getObjectByName("oven")!.scale.x = has(g, 2) ? 1.21 : 1;
    shop.getObjectByName("storage")!.position.x = has(g, 6) ? -1 : 0;
    shop.getObjectByName("fixtures")!.visible = has(g, 1);
    people[1].actor.root.visible = has(g, 4);
    people[2].actor.root.visible = has(g, 5);
    people[3].actor.root.visible = has(g, 3);
  }
  let yaw = 0.24,
    cinema = false,
    dpr = Math.min(devicePixelRatio, 1.6),
    last = 0,
    frames = 0,
    start = 0,
    slow = false;
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  addEventListener("resize", resize);
  function render(t: number, reference?: number[]) {
    update();
    const dt = Math.min((t - last) / 1000, 0.08);
    last = t;
    const a = reference
        ? 0.3
        : yaw + (cinema ? 0.35 * Math.sin(t * 0.0003) : 0),
      pitch = reference ? 0.535 : 0.49;
    const radius = reference
      ? 12.6 / Math.sqrt(camera.aspect)
      : Math.max(9.6, 7.65 / camera.aspect);
    const center = reference
      ? new T.Vector3(
          0.35 * 0.17 - 0.39 * 0.83,
          0.86,
          -0.08 * 0.17 + 0.03 * 0.83,
        )
      : new T.Vector3(-0.75, 0.58, -0.16);
    camera.position
      .set(
        Math.sin(a) * Math.cos(pitch),
        Math.sin(pitch),
        Math.cos(a) * Math.cos(pitch),
      )
      .multiplyScalar(radius)
      .add(center);
    camera.lookAt(center);
    if (reference)
      new T.Matrix4()
        .fromArray(reference)
        .decompose(camera.position, camera.quaternion, camera.scale);
    glow.intensity = (g.stage === 2 && g.left ? 12 : 3) + (has(g, 2) ? 4 : 0);
    for (const [i, { actor, w }] of people.entries()) {
      if (!actor.root.visible) continue;
      w.motion =
        i === 3 || (i === 0 && g.taught === 3)
          ? "idle"
          : i === 2
            ? g.stage === 2
              ? "serve"
              : "idle"
            : g.left
              ? g.stage === 1
                ? "mix"
                : "bake"
              : g.stage === 2
                ? "serve"
                : "idle";
      actor.sync(
        w,
        dt,
        g.quality >= 4 ? 2 : 0,
        undefined,
        0,
        i === 3 ? 121 : 0,
      );
    }
    renderer.render(scene, camera);
  }
  function loop(t: number) {
    requestAnimationFrame(loop);
    if (document.hidden || t - last < (slow ? 32 : 15)) return;
    render(t);
    if (++frames === 60) {
      const elapsed = t - start;
      if (start && elapsed > 1500 && !slow) {
        if (dpr > 1) dpr = Math.max(1, dpr - 0.3);
        else slow = true;
        resize();
      }
      frames = 0;
      start = t;
    }
  }
  requestAnimationFrame(loop);
  let x = 0;
  canvas.onpointerdown = (e) => {
    x = e.clientX;
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (canvas.hasPointerCapture(e.pointerId)) {
      yaw = T.MathUtils.clamp(yaw + (e.clientX - x) * 0.004, -0.16, 0.68);
      x = e.clientX;
    }
  };
  return {
    cinematic: (on: boolean) => {
      cinema = on;
      resize();
    },
    profile: (matrix: number[]) => {
      render(performance.now(), matrix);
      const { calls, triangles } = renderer.info.render;
      return {
        calls,
        triangles,
        matrix: camera.matrixWorld.toArray(),
        width: canvas.width,
        height: canvas.height,
      };
    },
  };
}
