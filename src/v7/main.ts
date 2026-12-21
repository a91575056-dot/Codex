import "@fontsource-variable/manrope";
import "@fontsource-variable/fraunces";
import "./style.css";
import {
  act,
  advance,
  demand,
  event,
  expansion,
  has,
  level,
  load,
  price,
  resume,
  tree,
} from "./game";
import { atelier } from "./view";
import {
  createElement,
  Wheat,
  Settings,
  Coins,
  ChartNoAxesCombined,
  Store,
  Clapperboard,
  X,
  Flame,
  HandCoins,
  Check,
  Map,
  ScrollText,
  ArrowUpRight,
  Volume2,
  Languages,
} from "lucide";
const icon = (i: typeof Wheat) => createElement(i).outerHTML;
const key = "miez.atelier.7",
  raw = localStorage.getItem(key),
  g = load(raw);
if (raw && g.stamp === 0) localStorage.setItem(key + ".backup", raw);
const canvas = document.querySelector("canvas")!,
  head = document.querySelector("header")!,
  foot = document.querySelector("footer")!,
  sheet = document.querySelector("dialog")!,
  toast = document.querySelector("aside")!;
let en = localStorage.lang7 === "en",
  sound = localStorage.sound7 !== "off",
  panel = "",
  cinema = false;
const tr = (a: string, b: string) => (en ? b : a);
let view: Awaited<ReturnType<typeof atelier>> | undefined;
atelier(canvas, g)
  .then((v) => {
    view = v;
    document.body.dataset.ready = "yes";
    if (import.meta.env.DEV) Object.assign(window, { profile7: v.profile });
  })
  .catch(() => notice("WebGL · " + tr("Reîncarcă pagina", "Reload page")));
function save() {
  localStorage.setItem(key, JSON.stringify(g));
}
let timer = 0;
function notice(s: string) {
  toast.textContent = s;
  toast.hidden = false;
  clearTimeout(timer);
  timer = window.setTimeout(() => (toast.hidden = true), 2600);
}
toast.hidden = true;
let ctx: AudioContext | undefined;
function chime() {
  if (!sound || !window.AudioContext) return;
  const c = (ctx ??= new AudioContext());
  const o = c.createOscillator(),
    a = c.createGain();
  o.frequency.value = 523;
  o.frequency.setValueAtTime(784, c.currentTime + 0.075);
  a.gain.value = 0.06;
  a.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.32);
  o.connect(a).connect(c.destination);
  o.start();
  o.stop(c.currentTime + 0.33);
}
const names = () =>
  en
    ? [
        "Spiral mixer",
        "Brioche",
        "Twin oven",
        "Street tasting",
        "Mira · baker",
        "Dan · cashier",
        "Head baker",
        "Manager",
        "Market stall",
        "Coffee bar",
        "Hotel supply",
        "Franchise",
      ]
    : [
        "Malaxor",
        "Brioșă",
        "Cuptor dublu",
        "Degustare",
        "Mira · brutar",
        "Dan · casier",
        "Brutar șef",
        "Manager",
        "Tarabă",
        "Cafenea",
        "Hotel",
        "Franciză",
      ];
const perks = () =>
  en
    ? [
        "+1 loaf, mix 1s faster",
        "+3 net each, +3s baking",
        "+2 loaves, auto bake −2s",
        "+2 demand",
        "Show baking to automate production",
        "Show a sale to automate checkout",
        "Promote Mira · +2 loaves",
        "Offline shifts & menu planning",
        "+12 / 30s and +1 demand",
        "+22 / 30s and +1 demand",
        "+30 / 30s",
        "+5 / 30s · one new contract per site",
      ]
    : [
        "+1 bucată, frămânți cu 1s mai repede",
        "+3 net pe bucată, +3s la cuptor",
        "+2 bucăți, coacere automată −2s",
        "+2 clienți pe lot",
        "Arată-i coacerea pentru producție automată",
        "Arată-i o vânzare pentru servire automată",
        "Promovează Mira · +2 bucăți",
        "Ture offline și planificarea meniului",
        "+12 / 30s și +1 client",
        "+22 / 30s și +1 client",
        "+30 / 30s",
        "+5 / 30s · un contract nou pe punct",
      ];
const button = (id: string, label: string, disabled = false) =>
  `<button data-id="${id}" ${disabled ? "disabled" : ""}>${label}</button>`;
const money = (v: number) => v.toLocaleString(en ? "en-US" : "ro-RO") + " L";
const route = () =>
  (en
    ? [
        "Volume · bread −1s",
        "Gourmet · brioche +2 each",
        "Express · orders +95",
      ]
    : [
        "Volum · pâine −1s",
        "Gourmet · brioșă +2/buc.",
        "Expres · contracte +95",
      ])[g.route];
const market = () =>
  (en
    ? ["Local trade", "Festival", "Rain", "Sunday brunch"]
    : ["Vecinii", "Festival", "Ploaie", "Brunch"])[event(g)];
function goal() {
  if (!g.xp)
    return [
      tr("Vinde primul lot", "Sell your first batch"),
      tr("Făina se achită la vânzare", "Flour is paid for at checkout"),
    ];
  if (has(g, 4) && !(g.taught & 1))
    return [
      tr("Învaț-o pe Mira", "Teach Mira"),
      tr("Coace un lot în fața ei", "Show her how to bake"),
    ];
  if (has(g, 5) && !(g.taught & 2))
    return [
      tr("Învață-l pe Dan", "Teach Dan"),
      tr("Vinde un lot", "Sell one batch"),
    ];
  const i = [0, 1, 4, 5, 2, 3, 6, 7, 8, 9, 10].find((i) => !has(g, i)) ?? 11;
  return [
    names()[i],
    i === 11
      ? g.rank === 30
        ? tr("Rețea completă", "Network complete")
        : money(expansion(g)) +
          " · " +
          g.wins +
          "/" +
          (g.rank + 1) +
          " " +
          tr("contracte", "contracts")
      : money(tree[i][0]) + " · " + perks()[i],
  ];
}
const memo = new WeakMap<HTMLElement, string>();
// Preserve focus and pointer capture while production counters advance.
function patch(parent: Element, source: Element) {
  const old = Array.from(parent.childNodes);
  const next = Array.from(source.childNodes);
  next.forEach((node, i) => {
    const prev = old[i];
    if (!prev) {
      parent.append(node);
      return;
    }
    if (node.isEqualNode(prev)) return;
    if (prev.nodeName !== node.nodeName) {
      parent.replaceChild(node, prev);
      return;
    }
    if (!(node instanceof Element) || !(prev instanceof Element)) {
      prev.nodeValue = node.nodeValue;
      return;
    }
    for (const attr of Array.from(prev.attributes))
      if (!node.hasAttribute(attr.name)) prev.removeAttribute(attr.name);
    for (const attr of Array.from(node.attributes))
      if (prev.getAttribute(attr.name) !== attr.value)
        prev.setAttribute(attr.name, attr.value);
    patch(prev, node);
  });
  old.slice(next.length).forEach((child) => child.remove());
}
function set(el: HTMLElement, html: string) {
  if (memo.get(el) !== html) {
    const content = document.createElement("div");
    content.innerHTML = html;
    patch(el, content);
    memo.set(el, html);
  }
}
function draw() {
  document.documentElement.lang = en ? "en" : "ro";
  const [title, hint] = goal();
  const next = tree.find((t) => t[1] > g.xp)?.[1];
  const automatic = g.taught === 3;
  const action = g.left
    ? (g.stage === 1 ? tr("Frămânți", "Mixing") : tr("La cuptor", "Baking")) +
      " · " +
      g.left +
      "s"
    : automatic
      ? tr("Tură automată", "Auto shift")
      : [
          tr("Frământă", "Mix dough"),
          tr("Coace", "Bake"),
          tr("Vinde", "Sell") + "  +" + money(price(g)),
        ][g.stage];
  set(
    head,
    `<div class="brand">${icon(Wheat)} MIEZ</div><b>${icon(Coins)} ${money(g.cash)}</b>${button("settings", icon(Settings))}`,
  );
  set(
    foot,
    `<section><div class="row"><small>${tr("NIVEL", "LEVEL")} ${level(g)}</small><small>${g.xp}${next ? "/" + next : ""} XP</small></div><progress max="${next || 1}" value="${next ? g.xp : 1}"></progress><div class="row"><div><strong>${title}</strong><p>${hint}</p></div>${g.xp ? button(has(g, 7) && has(g, 6) && has(g, 2) && has(g, 3) ? "map" : "tree", icon(ArrowUpRight)) : ""}</div></section>
 ${g.xp >= 6 ? `<div class="ticker">${market()} · ${demand(g)} ${tr("clienți", "buyers")} · ${120 - (g.time % 120)}s ${g.deadline ? " | " + g.target + " → " + (g.deadline - g.time) + "s" : ""}</div>` : ""}
 <div class="steps">${(en ? ["Mix", "Bake", "Sell"] : ["Frământă", "Coace", "Vinde"]).map((s, i) => `<span class="${(g.stage === i && !g.left) || (g.left && g.stage === i + 1) ? "active" : ""}">${icon([Wheat, Flame, HandCoins][i])}${s}</span>`).join("")}</div>
 ${button(automatic ? "shop" : "work", automatic ? (g.recipe ? names()[1] : tr("Pâine", "Bread")) + " · " + (g.left ? g.left + "s" : tr("Automat", "Auto")) + " ⇄" : action, !!g.left && !automatic)}
 ${g.xp ? `<nav>${button("tree", icon(ChartNoAxesCombined) + tr("Dezvoltare", "Growth"))}${g.xp >= 3 ? button("shop", icon(Store) + tr("Meniu", "Menu")) : ""}${g.xp >= 25 ? button("deal", icon(ScrollText) + tr("Contract", "Order")) : ""}${has(g, 7) ? button("map", icon(Map) + tr("Rețea", "Network")) : ""}</nav>` : ""}`,
  );
  if (panel) menu();
}
function menu() {
  const on = (b: number) => (b ? tr("Da", "Yes") : tr("Nu", "No"));
  let body = "";
  const card = (
    id: string,
    title: string,
    note: string,
    cost = "",
    lock = false,
  ) =>
    button(
      id,
      `<div><strong>${title}</strong><p>${note}</p></div><b>${cost}</b>`,
      lock,
    );
  if (panel === "settings")
    body =
      button("lang", icon(Languages) + tr("English", "Română")) +
      button(
        "sound",
        icon(Volume2) + tr("Sunet", "Sound") + " · " + on(+sound),
      ) +
      button(
        "film",
        icon(Clapperboard) +
          tr("Cinematic · atinge pentru ieșire", "Cinema · tap to return"),
      );
  if (panel === "tree" || panel === "map") {
    if (panel === "map" && has(g, 8))
      body += card(
        "route",
        route(),
        tr(
          "Schimbă direcția pentru cel puțin 60s. Volum → Gourmet → Expres",
          "Switch for at least 60s. Volume → Gourmet → Express",
        ),
        g.until > g.time ? g.until - g.time + "s" : "⇄",
        g.until > g.time,
      );

    tree.forEach(([cost, xp, p], i) => {
      if (i >= 8 !== (panel === "map") || (xp > g.xp && i > level(g))) return;
      const lock =
        xp > g.xp || (p >= 0 && !has(g, p)) || (i === 7 && g.taught !== 3);
      const needs =
        xp > g.xp
          ? xp + " XP"
          : p >= 0 && !has(g, p)
            ? names()[p]
            : tr("Instruire", "Training");
      body += card(
        "buy" + i,
        names()[i],
        perks()[i],
        has(g, i) ? icon(Check) : lock ? needs : money(cost),
        lock || has(g, i) || g.cash < cost,
      );
    });
    if (has(g, 10) && g.rank < 30)
      body += card(
        "buy11",
        names()[11] + " " + (g.rank + 1),
        perks()[11],
        money(expansion(g)),
        g.cash < expansion(g) || g.wins <= g.rank,
      );
  }
  if (panel === "shop") {
    body = card(
      "recipe",
      g.recipe ? names()[1] : tr("Pâine", "Bread"),
      tr("Schimbă rețeta pentru următorul lot", "Change next batch recipe"),
      has(g, 1) ? "⇄" : names()[1],
      !has(g, 1) || !!g.policy,
    );
    if (g.xp >= 10)
      body += card(
        "source",
        g.source ? tr("Moară locală", "Local mill") : tr("Angro", "Wholesale"),
        tr(
          "Moara locală aduce +1 net/buc. și +1s pe lot",
          "Local mill adds +1 net each and +1s per batch",
        ),
        "⇄",
      );
    if (has(g, 7))
      body += card(
        "policy",
        tr("Plan automat", "Auto menu") + " · " + on(g.policy),
        tr(
          "Pâine pentru festival și contracte, brioșe în rest",
          "Bread for festivals and orders, brioche otherwise",
        ),
      );
    body += `<p>${tr("Lot curent", "Current batch")} · ${g.size} × ${5 + g.quality + (event(g) === 3 ? 2 : 0)} − ${g.cost} = ${price(g)} L</p>`;
  }
  if (panel === "deal")
    body =
      card(
        "contract",
        g.deadline
          ? g.target + " · " + (g.deadline - g.time) + "s"
          : tr("Livrare expres", "Rush order"),
        tr(
          "Vinde 24 bucăți în mai puțin de 60s. Plătești 35 L acum, primești " +
            (g.route === 2 ? 230 : 135) +
            " L la succes.",
          "Sell 24 in under 60s. Pay 35 L now, earn " +
            (g.route === 2 ? 230 : 135) +
            " L on success.",
        ),
        g.offered > g.time ? g.offered - g.time + "s" : tr("Acceptă", "Accept"),
        g.offered > g.time || g.cash < 35,
      ) +
      `<p>${tr("Reușite / ratate", "Won / missed")} · ${g.wins} / ${g.miss}</p>`;
  const y = sheet.scrollTop;
  set(
    sheet,
    `<div class="row"><strong>${({ settings: tr("Setări", "Settings"), tree: tr("Dezvoltare", "Growth"), shop: tr("Meniu", "Menu"), deal: tr("Contract", "Order"), map: tr("Rețea", "Network") } as Record<string, string>)[panel]}</strong>${button("close", icon(X))}</div>${body}`,
  );
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = y;
}
function close() {
  panel = "";
  sheet.close();
}
sheet.oncancel = () => (panel = "");
document.onclick = (e) => {
  const id = (e.target as Element).closest("button")?.dataset.id;
  if (cinema) {
    cinema = false;
    document.body.classList.remove("film");
    view?.cinematic(false);
    return;
  }
  if (!id) return;
  if (["tree", "shop", "settings", "deal", "map"].includes(id)) panel = id;
  else if (id === "close") close();
  else if (id === "lang") {
    en = !en;
    localStorage.lang7 = en ? "en" : "ro";
  } else if (id === "sound") {
    sound = !sound;
    localStorage.sound7 = sound ? "on" : "off";
  } else if (id === "film") {
    close();
    cinema = true;
    document.body.classList.add("film");
    view?.cinematic(true);
  } else {
    const before = g.cash;
    if (!act(g, id)) return;
    if (id === "contract" || id.startsWith("buy")) {
      close();
      notice(
        id === "contract"
          ? tr("Contract activ", "Order active")
          : names()[+id.slice(3)] + " ✓",
      );
    }
    if (id === "route") notice(route());
    if (g.cash > before) notice("+" + money(g.cash - before));
    save();
  }
  draw();
  chime();
};
function wake() {
  const gain = resume(g, Date.now());
  if (gain) notice(tr("Tură offline", "Offline shift") + " +" + money(gain));
  save();
  draw();
}
wake();
let last = performance.now();
document.onvisibilitychange = () => {
  if (document.hidden) save();
  else {
    last = performance.now();
    wake();
  }
};
setInterval(() => {
  if (document.hidden) return;
  const now = performance.now(),
    dt = Math.floor((now - last) / 1000);
  if (!dt) return;
  last += dt * 1000;
  const xp = g.xp,
    cash = g.cash,
    miss = g.miss;
  advance(g, Math.min(dt, 14400));
  g.stamp = Math.max(g.stamp, Date.now());
  if (g.miss > miss) notice(tr("Contract expirat", "Order expired"));
  else if (g.xp > xp) notice("+" + money(g.cash - cash));
  save();
  draw();
}, 200);
