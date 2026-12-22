import { net, dayOf, margin, movement, costs, wage } from "./finance";
import { rival, ticket } from "./market";
import { productionRail } from "./flow";
import { source } from "./production";
import { district } from "./district";
import { backup, readBackup } from "./game";
import { openGameSave } from "./save-store";
import { firstShift } from "./first-shift";
let page = 0,
  sku = 1,
  spin = 0,
  chapter = 0;
import { tasks, calendar } from "./journal";
import { station, badge } from "./badges";
document.body.dataset.design =
  new URLSearchParams(window.location.search).get("design") || "D";
import "@fontsource-variable/manrope";
import "@fontsource-variable/fraunces";
import {
  createElement,
  Wheat,
  Settings,
  Map,
  Coins,
  ChartNoAxesCombined,
  ShoppingBag,
  Boxes,
  X,
  ArrowUpRight,
  Footprints,
  SlidersHorizontal,
} from "lucide";
import {
  act,
  flour,
  premium,
  shops,
  techCost,
  quote,
  moduleCosts,
  advance,
  available,
  cap,
  buffer,
  canExpand,
  client,
  demand,
  partnerCost,
  quantity,
  rent,
  resume,
  salary,
  transferCost,
  season,
  stages,
  trained,
  upgradeCost,
  assignable,
} from "./game";
import { placeAt, move } from "./layout";
import { world } from "./world";
import "./style.css";
const storage = (() => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
})();
const saves = openGameSave(storage),
  g = saves.state;
function getSetting(key: string) {
  try {
    return storage?.getItem(key);
  } catch {
    return null;
  }
}
function setSetting(key: string, value: string) {
  try {
    storage?.setItem(key, value);
  } catch {}
}
const guideKey = "miez.guide.first-sale";
let guideMode = getSetting(guideKey) ?? "";
function rememberGuide(value: string) {
  guideMode = value;
  setSetting(guideKey, value);
}
if (!guideMode && !g.stage && !g.sold) rememberGuide("on");
const head = document.querySelector("header")!,
  foot = document.querySelector("footer")!,
  sheet = document.querySelector("dialog")!,
  toast = document.querySelector("aside")!;
let loc = 0,
  current = -1,
  placing = -1,
  en = getSetting("lang8") === "en",
  sound = getSetting("snd8") !== "off",
  panel = "",
  film = false,
  portrait = false;
let view: Awaited<ReturnType<typeof world>> | undefined;
const tr = (ro: string, eng: string) => (en ? eng : ro);
const icon = (i: typeof Wheat) => createElement(i).outerHTML;
const stagesText = () =>
  en
    ? ["Workshop", "Bakery", "Pâtisserie", "Factory", "Franchises"]
    : ["Atelier", "Brutărie", "Patiserie premium", "Fabrică", "Francize"];
const location = () =>
  [["MIEZ", "MORI", "LUNA"][g.brand], "ZORI", "FLORA"][loc] ??
  "MIEZ " + (loc - 2);
const buttons = () =>
  loc
    ? en
      ? ["Receive", "Prepare", "Sell"]
      : ["Recepție", "Prepară", "Vinde"]
    : en
      ? ["Restock", "Mix", "Bake", "Sell", "Pack", "Ship"]
      : [
          "Aprovizionează",
          "Frământă",
          "Coace",
          "Vinde",
          "Ambalează",
          "Expediază",
        ];
const names = () =>
  loc > 2
    ? en
      ? ["Dispatch", "Display", "Counter"]
      : ["Livrări", "Vitrină", "Tejghea"]
    : loc
      ? loc === 1
        ? en
          ? ["Beans", "Espresso", "Coffee bar"]
          : ["Cafea boabe", "Espressor", "Bar"]
        : en
          ? ["Flowers", "Bouquets", "Showcase"]
          : ["Flori", "Buchete", "Vitrină"]
      : en
        ? ["Pantry", "Bench", "Oven", "Counter", "Packing", "Depot"]
        : ["Depozit", "Masă", "Cuptor", "Tejghea", "Ambalare", "Expediere"];
const recipes = () =>
  en
    ? ["Sourdough", "Brioche", "Praline"]
    : ["Pâine cu maia", "Brioșă", "Pralină"];
const routes = () =>
  en ? ["Volume", "Artisan", "Wholesale"] : ["Volum", "Artizan", "Angro"];
const weather = () =>
  (en
    ? ["Spring", "Rain · rival sale", "Festival", "Winter"]
    : ["Primăvară", "Ploaie · reduceri rivale", "Festival", "Iarnă"])[
    season(g)
  ];
const cash = (x: number) => x.toLocaleString(en ? "en-US" : "ro-RO") + " L";
const button = (id: string, label: string, disabled = false) =>
  `<button data-id="${id}" ${disabled ? "disabled" : ""}>${label}</button>`;
function art(id: string) {
  const [cmd, n] = id.split(":");
  if (cmd === "claim")
    return badge(
      (["cup", "coin", "chef", "bun", "trade", "van"] as const)[Number(n) % 6],
    );
  if (cmd === "go") return badge(station[+n] || "bun");
  if (cmd === "tech") return badge((["bowl", "bun", "van"] as const)[+n]);
  if (["team", "focus", "hire", "manager", "employ", "pause"].includes(cmd))
    return badge("chef");
  if (cmd === "recipe") return badge("bun");
  if (cmd === "mill") return badge("sack");
  if (panel === "map") return badge("trade");
  return badge(panel === "trade" ? "box" : "grow");
}
const row = (
  id: string,
  title: string,
  hint: string,
  cost = "",
  disabled = false,
) =>
  button(
    id,
    `${art(id)}<div><strong>${title}</strong><p>${hint}</p></div><b>${cost}</b>`,
    disabled,
  );
let ctx: AudioContext | undefined,
  timer = 0;
function reward() {
  if (film) return;
  const el = document.createElement("div");
  el.className = "flight";
  el.innerHTML = badge("coin").repeat(3);
  document.body.append(el);
  setTimeout(() => el.remove(), 1050);
}
function notify(s: string) {
  if (sound && navigator.userActivation?.isActive) navigator.vibrate?.(14);
  toast.hidden = false;
  toast.textContent = s;
  clearTimeout(timer);
  timer = window.setTimeout(() => (toast.hidden = true), 2100);
  if (
    !sound ||
    !window.AudioContext ||
    !navigator.userActivation?.hasBeenActive
  )
    return;
  const c = (ctx ??= new AudioContext());
  const o = c.createOscillator(),
    a = c.createGain();
  o.frequency.value = 523;
  o.frequency.setValueAtTime(784, c.currentTime + 0.09);
  a.gain.value = 0.055;
  a.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.35);
  o.connect(a).connect(c.destination);
  o.start();
  o.stop(c.currentTime + 0.36);
}
toast.hidden = true;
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
function suggest() {
  if (loc) {
    const b = shops(g)[loc - 1];
    return b.ready >= (loc === 2 && b.special ? 2 * b.level : 1)
      ? 2
      : b.stock
        ? 1
        : 0;
  }
  const manual = (i: number) => !trained(g, i) || g.paused & (1 << i);
  for (const i of [5, 3, 4, 2, 1, 0]) {
    if (
      !available(g, i) ||
      (i === 5 && !g.contract && g.route !== 2) ||
      (i === 3 && g.stage >= 3 && g.contract) ||
      (i === 0 && g.raw > 3)
    )
      continue;
    if (manual(i) && !g.repeats[i] && quantity(g, i) > 0) return i;
  }
  return g.stage >= 3 && g.contract ? 5 : 3;
}
function objective() {
  if (g.arrears)
    return (
      tr("Restanțe · atinge soldul", "Overdue · tap balance") +
      " " +
      cash(g.arrears)
    );
  if (
    !loc &&
    g.bins[2].length &&
    g.line.length &&
    g.jobs[3] <= g.time &&
    !quantity(g, 3)
  )
    return tr("Preț prea mare · atinge soldul", "Too costly · tap balance");
  if (!loc && !g.stage) {
    const step = g.bins[2].length
      ? 3
      : g.bins[1].length
        ? 4
        : g.bins[0].length
          ? 2
          : 1;
    const b = source.indexOf(step);
    if (b >= 0 && g.pending[b].length)
      return names()[step] + " · " + (g.jobs[step] - g.time) + "s";
    if (g.pending[3].length && !g.bins[2].length)
      return names()[4] + " · " + (g.jobs[4] - g.time) + "s";
    if (g.pending[2].length && !g.bins[0].length && !g.bins[1].length)
      return names()[2] + " · " + (g.jobs[2] - g.time) + "s";
  }
  if (loc) {
    const b = shops(g)[loc - 1];
    if (
      b.served >=
      6 + 6 * b.level + (season(g) === (loc === 1 ? 2 : 3) ? 6 : 0)
    )
      return (
        tr("Piață saturată · zi nouă în ", "Market full · next day in ") +
        (180 - (g.time % 180)) +
        "s"
      );
  }
  if (loc > 2)
    return tr("Marfă MIEZ → vitrină → vânzare", "MIEZ supply → display → sale");
  if (loc && shops(g)[loc - 1].special)
    return loc === 1
      ? tr("Mic dejun · necesită cutii MIEZ", "Breakfast · needs MIEZ packs")
      : tr("Evenimente · seturi de ", "Events · sets of ") +
          2 * g.shops[1].level;
  if (loc)
    return tr("Livrare → preparare → vânzare", "Receive → prepare → sell");
  if (g.vip && !g.second && g.recipe !== g.grade)
    return tr("Piață → ", "Market → ") + recipes()[g.grade];
  if (!g.stage && g.sold && g.sold < 5)
    return tr("Atinge soldul pentru prețuri", "Tap the balance for prices");
  if (canExpand(g))
    return tr("Extinde atelierul", "Expand the workshop") + " ↗";
  if (!g.sold && !g.bins.some((b) => b.length) && current === 1)
    return tr("Începe cu un lot de pâine", "Start a bread batch");
  if (!g.sold && !g.bins.some((b) => b.length))
    return tr("Atinge bolul pentru primul aluat", "Tap the bowl to mix dough");
  if (!g.stage && g.bins.some((b) => b.length))
    return buttons()[suggest()] + " · " + names()[suggest()];
  if (!g.stage) return tr("Vinde", "Sell") + " " + g.sold + "/8 · " + cash(50);
  if (g.stage === 1 && (!trained(g, 1) || !trained(g, 2)))
    return tr(
      "Instruiește echipa la masă și cuptor",
      "Train the bench and oven crew",
    );
  if (g.stage === 1 && g.stars === 0)
    return tr(
      "Piață · încheie primul contract",
      "Market · fulfil your first order",
    );
  if (g.stage === 2 && !g.manager)
    return tr(
      "Instruiește toate posturile și numește un manager",
      "Train all stations and promote a manager",
    );
  if (g.stage === 3 && g.delivered < 450)
    return tr("Expediază", "Ship") + " " + g.delivered + "/450";
  if (g.stage === 3 && g.galas < 3)
    return tr("Evenimente VIP", "VIP orders") + " · " + g.galas + "/3";
  if (g.stage === 3 && g.stars >= 48 && !canExpand(g))
    return tr("Vezi condițiile în Dezvoltare", "Check Growth requirements");
  if (g.stage === 4)
    return tr("Francize", "Franchises") + " " + g.partners + "/30";
  return (
    stagesText()[g.stage + 1] +
    " · " +
    g.stars +
    "/" +
    stages[g.stage + 1].stars +
    " ★"
  );
}
function render() {
  document.documentElement.lang = en ? "en" : "ro";
  const b = shops(g)[loc - 1],
    next = suggest(),
    near = current >= 0 && view?.near(current),
    guide =
      near &&
      !loc &&
      current !== next &&
      !!quantity(g, next) &&
      (!quantity(g, current) ||
        g.jobs[current] > g.time ||
        !!g.repeats[current]),
    idx = near && !guide ? current : next;
  const delay = Math.max(0, (loc ? b.next : g.jobs[idx]) - g.time);
  const count = loc ? 0 : quantity(g, idx);
  const status = loc
    ? `${tr("Stoc", "Stock")} ${b.stock} · ${tr("Gata", "Ready")} ${b.ready} · ${tr("Vândute", "Sold")} ${b.sold}`
    : [
        tr("Făină", "Flour"),
        tr("Aluat", "Dough"),
        tr("Copt", "Baked"),
        tr("Cutii", "Boxes"),
      ]
        .map((s, i) => s + " " + [g.raw, ...g.bins.map((a) => a.length)][i])
        .join("  ·  ");
  document.body.dataset.save = saves.status;
  const quests = tasks(g, en),
    ready = quests.filter((t) => !t.paid && t.value === t.goal).length;
  set(
    head,
    `<div class="brand">${location()}<small>${loc ? "LV " + b.level : stagesText()[g.stage]}</small></div><button class="ledger-name" data-id="ledger">${badge("coin")}<span>${tr("Sold", "Balance")} <b>${cash(g.cash)}</b></span></button>${button("settings", badge("dial") + "<span>" + tr("Setări", "Settings") + "</span>")}${button("journal", badge("cup") + "<div>" + tr("Misiuni", "Goals") + "<small> · LV " + (1 + Math.floor(g.xp / 100)) + "</small>" + '<progress max="100" value="' + (g.xp % 100) + '"></progress></div>' + (ready ? "<em>" + ready + "</em>" : ""))}<div class="goal">${objective()}</div>`,
  );
  const step = !loc && !portrait && guideMode === "on" ? firstShift(g) : null;
  const congrats =
    !loc &&
    !portrait &&
    guideMode === "on" &&
    !!g.sold &&
    !g.stage &&
    !!g.shift;
  if (guideMode === "on" && g.stage > 0) rememberGuide("done");
  document.body.classList.toggle("starter", Boolean(step || congrats));
  const materials = en
    ? ["Flour", "Dough", "Baked", "Packed", "Sold"]
    : ["Făină", "Aluat", "Copt", "Cutii", "Vândut"];
  const chain =
    !loc && !portrait
      ? '<div class="production-rail" aria-label="' +
        tr("Lanțul de producție", "Production chain") +
        '">' +
        productionRail(g)
          .map(({ count, running }, i) => {
            const body =
              "<span>" + materials[i] + "</span><b>" + count + "</b>";
            const active = running ? ' data-running="true"' : "";
            if (!step && !congrats && i < 4)
              return (
                '<button data-id="use:' +
                [1, 2, 4, 3][i] +
                '" aria-label="' +
                materials[i] +
                ": " +
                count +
                " · " +
                buttons()[[1, 2, 4, 3][i]] +
                '"' +
                active +
                ">" +
                body +
                "</button>"
              );
            return "<div" + active + ">" + body + "</div>";
          })
          .join("") +
        "</div>"
      : "";
  const guideCard = step
    ? `<section class="start-card" aria-label="${tr("Prima vânzare ghidată", "Guided first sale")}">
        <div class="start-top"><span>${tr("PRIMA TURĂ", "FIRST SHIFT")} · ${tr("PASUL", "STEP")} ${step.step} / 4</span>${button("guide-off", tr("Ascunde ghidul", "Hide guide"))}</div>
        <h2>${tr(...step.title)}</h2><p>${tr(...step.help)}</p>
        ${chain}
        <div class="start-track" aria-hidden="true">${[1, 2, 3, 4].map((n) => `<i class="${n <= step.step ? "reached" : ""}"></i>`).join("")}</div>
        ${
          step.needsPrice
            ? button("ledger", tr("Bani și prețuri", "Money & prices"))
            : button(
                "guide-act:" + step.id,
                !view
                  ? tr("Se încarcă atelierul…", "Loading workshop…")
                  : step.seconds
                    ? tr("În lucru", "Working") + " · " + step.seconds + " s"
                    : step.waitingForGuest
                      ? tr("Aștept un client…", "Waiting for a customer…")
                      : tr(...step.action),
                !view || !!step.seconds || Boolean(step.waitingForGuest),
              )
        }
        ${button("hub", tr("Deschide meniul", "Open menu"))}
      </section>`
    : congrats
      ? `<section class="start-card" aria-label="${tr("Prima vânzare terminată", "First sale complete")}">
        <div class="start-top"><span>${tr("PRIMA TURĂ · GATA", "FIRST SHIFT · COMPLETE")}</span></div>
        <h2>${tr("Ai vândut prima pâine", "You sold your first loaf")}</h2>
        <p>${tr("Mai produ o tură sau intră în Atelier pentru utilaje, angajați și extindere.", "Run another batch, or open Workshop for machines, staff and expansion.")}</p>
        ${button("guide-done", tr("Continuă jocul", "Continue playing"))}
        ${button("hub", tr("Deschide meniul", "Open menu"))}
      </section>`
      : "";
  document
    .querySelectorAll("main .pin")
    .forEach(
      (el, j) => (
        el.classList.toggle("next", j === (step?.id ?? next)),
        el.classList.toggle("tutorial-visible", j === step?.id),
        el.setAttribute(
          "aria-label",
          j === 1 && !loc ? tr("Mixer", "Mixer") : names()[j],
        ),
        el.setAttribute(
          "data-station-name",
          j === 1 && !loc ? tr("Mixer", "Mixer") : names()[j],
        ),
        el.setAttribute("data-count", String(loc ? "" : g.repeats[j] || ""))
      ),
    );
  const cta =
    near && !guide
      ? !loc && g.repeats[idx]
        ? tr("Oprește seria", "Stop run") + " ×" + g.repeats[idx]
        : delay
          ? names()[idx] + " · " + delay + "s"
          : buttons()[idx] + (loc ? "" : count ? " × " + count : "")
      : badge(loc ? "trade" : station[next]) + " " + buttons()[next];
  const order = g.line[0];
  const service = loc
    ? ""
    : button(
        "queue",
        badge("box") +
          " " +
          (order
            ? (order.vip ? "VIP · " : "") +
              recipes()[order.want] +
              " · " +
              g.line.length
            : tr("Așteaptă clienți", "Waiting for guests")) +
          "   ♡ " +
          g.reputation,
      );
  set(
    foot,
    guideCard ||
      (!g.shift
        ? button(
            "review",
            tr("Plan încheiat · redeschide", "Shift complete · reopen"),
          )
        : placing >= 0
          ? `<strong>${tr("Trage pe podea sau atinge +", "Drag onto floor or tap +")}</strong>${button("cancel", tr("Anulează", "Cancel"))}`
          : `<div class="order">${service}<small>${g.contract ? (g.vip ? "VIP " : "") + g.contract + " × " + recipes()[g.grade] + " · " + (g.deadline - g.time) + "s" : g.stage && !loc ? weather() + " · ★ " + g.stars : ""}</small></div>
 ${chain}
 <div class="belt">${loc ? status : [g.raw, ...g.bins.map((a) => a.length)].map((v, j) => button("use:" + [1, 2, 4, 3][j], badge((["sack", "bowl", "bun", "box"] as const)[j]) + v)).join("")}</div>
 <div class="actions">${button(near && !guide ? (!loc && g.repeats[idx] ? "stop:" + idx : "work") : "fast:" + idx, cta, !!near && !guide && delay > 0 && !!(loc || !g.repeats[idx]))}${loc ? "" : button("batch", "×" + g.batch)}${button("posts", tr("Posturi", "Stations"))}${near ? button("machine", tr("Echipă", "Crew")) : ""}</div>
 <nav>${button("grow", badge("grow") + tr("Atelier", "Workshop"))}${g.stage ? button("trade", badge("trade") + tr("Piață", "Market")) : ""}${button("map", badge("map") + tr("Hartă", "Map"))}${button("hub", badge("dial") + tr("Meniu", "Menu"))}</nav>`),
  );
  for (const [id, label] of [
    ["settings", tr("Setări", "Settings")],
    ["posts", tr("Posturi", "Stations")],
    ["machine", tr("Echipament și angajați", "Equipment and staff")],
    ["batch", tr("Loturi per comandă", "Batches per run")],
    ["hub", tr("Deschide meniul", "Open menu")],
    ["close", tr("Închide", "Close")],
  ]) {
    document
      .querySelectorAll('[data-id="' + id + '"]')
      .forEach((el) => el.setAttribute("aria-label", label));
  }
  foot
    .querySelectorAll<HTMLButtonElement>(".belt button")
    .forEach((el, i) =>
      el.setAttribute("aria-label", buttons()[[1, 2, 4, 3][i]]),
    );
  if (panel) menu();
}
function menu() {
  const title = (
    {
      hub: tr("Meniul jocului", "Game menu"),
      catalog: tr("Utilaje", "Equipment"),
      decor: tr("Stil", "Style"),
      team: tr("Echipă", "Team"),
      journal: tr("Jurnal", "Journal"),
      queue: tr("Clienți", "Customers"),
      posts: tr("Posturi de lucru", "Workstations"),
      machine: tr("Echipament", "Equipment"),
      map: tr("Harta locațiilor", "Location map"),
      grow: tr("Atelier și extindere", "Workshop and expansion"),
      trade: tr("Piață", "Market"),
      ledger: tr("Bani și prețuri · ziua ", "Money & prices · day ") + dayOf(g),
      settings: tr("Setări", "Settings"),
    } as Record<string, string>
  )[panel];
  const i = current,
    b = shops(g)[loc - 1],
    k = g.stage,
    s = stages[k + 1];
  let html = "";
  if (panel === "hub") {
    const entries = [
      [
        "grow",
        tr("Atelier și extindere", "Workshop and expansion"),
        tr(
          "Utilaje, angajări, îmbunătățiri.",
          "Machines, hiring and upgrades.",
        ),
      ],
      [
        "posts",
        tr("Posturi de lucru", "Workstations"),
        tr(
          "Mixer, cuptor, ambalare și tejghea.",
          "Mixer, oven, packing and counter.",
        ),
      ],
      [
        "ledger",
        tr("Bani și prețuri", "Money & prices"),
        tr(
          "Ce ai încasat, ce ai cheltuit și cât costă pâinea.",
          "Sales, expenses and bread prices.",
        ),
      ],
      [
        "journal",
        tr("Misiuni", "Goals"),
        tr(
          "Obiective și recompense pentru următorul pas.",
          "Objectives and milestone rewards.",
        ),
      ],
      [
        "map",
        tr("Harta locațiilor", "Location map"),
        tr(
          "Vezi brutăriile și alte afaceri.",
          "See bakeries and other businesses.",
        ),
      ],
      [
        "settings",
        tr("Setări și salvare", "Settings and saves"),
        tr(
          "Salvare, sunet, cameră și limbă.",
          "Backups, sound, camera and language.",
        ),
      ],
    ];
    if (g.stage)
      entries.splice(3, 0, [
        "trade",
        tr("Piață și contracte", "Market & contracts"),
        tr(
          "Furnizori, oferte și comenzi mari.",
          "Suppliers, offers and larger orders.",
        ),
      ]);
    html = `<div class="menu-hub">${entries
      .map(([id, title, help]) =>
        button(
          id,
          "<span><strong>" +
            title +
            "</strong><small>" +
            help +
            "</small></span>" +
            icon(ArrowUpRight),
        ),
      )
      .join("")}</div>`;
    if (!g.stage && !g.sold && guideMode !== "on")
      html += button(
        "guide-on",
        tr("Arată ghidul primei vânzări", "Show the first sale guide"),
      );
  }
  if (panel === "ledger") {
    const { pay, space } = costs(g);
    html =
      "<p>" +
      tr("Închidere în ", "Closing in ") +
      (180 - (g.time % 180)) +
      "s · " +
      tr("Salarii + chirie / zi", "Wages + rent / day") +
      " " +
      cash(pay + space) +
      "</p>";
    for (const b of [g.today, g.yesterday]) {
      if (b === g.yesterday && g.time < 180) continue;
      html +=
        "<h3>" +
        (b === g.today
          ? tr("Azi · provizoriu", "Today · provisional")
          : tr("Ieri", "Yesterday")) +
        " · " +
        tr("Net ", "Net ") +
        cash(net(b)) +
        " · " +
        margin(b) +
        "%</h3><p>" +
        tr("Vânzări", "Sales") +
        " " +
        b.revenue +
        " · " +
        tr("Materii prime", "Materials") +
        " " +
        b.materials +
        " · " +
        tr("Energie", "Power") +
        " " +
        b.power +
        " · " +
        tr("Service", "Repairs") +
        " " +
        b.repairs +
        " · " +
        tr("Taxe", "Fees") +
        " " +
        b.fees +
        " · " +
        tr("Salarii", "Wages") +
        " " +
        b.payroll +
        " · " +
        tr("Chirie", "Rent") +
        " " +
        b.rent +
        " · " +
        tr("Dobândă", "Interest") +
        " " +
        b.interest +
        " · " +
        tr("Investiții", "Capital") +
        " " +
        b.capital +
        " · " +
        tr("Flux", "Cash flow") +
        " " +
        cash(movement(b)) +
        " · " +
        tr("Expirate", "Spoiled") +
        " " +
        b.waste +
        "</p>";
    }
    html +=
      "<h3>" +
      tr("Prețuri · rival ", "Prices · rival ") +
      cash(rival(g)) +
      "</h3><p>" +
      tr(
        "Prețul mic atrage comenzi mari. Verifică bugetele la coadă.",
        "Lower prices attract larger orders. Check budgets in the queue.",
      ) +
      "</p>";
    recipes()
      .slice(0, g.stage + 1)
      .forEach((name, q) => {
        html +=
          '<div class="rates">' +
          name +
          [0, 1, 2]
            .map((n) =>
              button(
                "price:" + (3 * q + n),
                cash(
                  ticket(
                    { ...g, prices: g.prices.map((p, j) => (q === j ? n : p)) },
                    q,
                  ),
                ),
                g.prices[q] === n,
              ),
            )
            .join("") +
          "</div>";
      });
    html += row(
      "credit",
      tr("Credit", "Loan"),
      tr(
        "4% / zi · rambursare până la 30 / zi",
        "4% / day · repay up to 30 daily",
      ),
      "180 L",
      !!(g.loan || g.arrears),
    );
    if (g.loan || g.arrears)
      html += row(
        "pay",
        tr("Achită", "Pay now"),
        tr("Restanțe", "Overdue") +
          " " +
          g.arrears +
          " · " +
          tr("Credit", "Debt") +
          " " +
          g.loan,
        cash(Math.min(g.cash, g.loan + g.arrears)),
        !g.cash,
      );
    if (g.sold)
      html +=
        "<p>" +
        tr(
          "Expiră în · făină / aluat / coapte / cutii",
          "Expires in · flour / dough / baked / boxes",
        ) +
        " " +
        g.shelf
          .map((a) => (a.length ? Math.floor(a[0] / 10) - g.time + "s" : "–"))
          .join(" / ") +
        "</p>";
    if (g.manager) {
      html +=
        row(
          "restock:" + ((g.minimum + 1) % 3),
          tr("Prag făină", "Reorder at"),
          "20 → 50 → 80%",
          [20, 50, 80][g.minimum] + "%",
        ) +
        row(
          "reserve:" + ((g.reserve + 1) % 3),
          tr("Rezervă · achiziții", "Buying reserve"),
          tr("Excepție la stoc zero", "Except when empty"),
          cash([0, 40, 150][g.reserve]),
        ) +
        row(
          "plan:" + ((g.plan + 1) % 3),
          tr("Rețetă între contracte", "Between contracts"),
          [
            tr("Manual", "Manual"),
            tr("După coadă", "Queue"),
            tr("Economic", "Budget"),
          ][g.plan],
        ) +
        row(
          "autoOrder",
          tr("Contracte automate", "Automatic contracts"),
          "≥ " + cash(50 + [0, 40, 150][g.reserve]),
          g.autoOrder ? "✓" : "×",
        ) +
        row(
          "dispatch",
          tr("Distribuție", "Dispatch"),
          tr("Francize", "Franchises"),
          g.dispatch ? "✓" : "×",
        );
    }
  }
  if (panel === "team") {
    for (let j = 0; j < 6; j++)
      if (available(g, j))
        html += row(
          "focus:" + j,
          names()[j],
          trained(g, j)
            ? tr("Instruit", "Trained") + " · XP " + g.skill[j]
            : g.staff & (1 << j)
              ? tr("Demonstrează o operațiune", "Show an operation")
              : tr("Angajare", "Recruit"),
          trained(g, j) ? "✓" : cash(salary[j]),
          !assignable(g, j),
        );
  }
  if (panel === "journal") {
    const all = tasks(g, en);
    html =
      "<p>" +
      tr("Nivel", "Level") +
      " " +
      (1 + Math.floor(g.xp / 100)) +
      " · " +
      (g.xp % 100) +
      "/100 XP · +12 L / " +
      tr("nivel", "level") +
      "</p>";
    html +=
      "<p>" +
      tr("Colecție", "Collection") +
      " · " +
      recipes()
        .map((r, i) => r + " ★" + g.medals[i])
        .join(" · ") +
      "</p>";
    html +=
      '<div class="tabs">' +
      [tr("Poveste", "Story"), tr("Extra", "Extra"), tr("Trofee", "Trophies")]
        .map((n, j) => button("chapter:" + j, n, chapter === j))
        .join("") +
      "</div>";
    for (const [label, first, end] of [
      [tr("Poveste", "Story"), 36, 41],
      [tr("Opționale", "Optional"), 41, 48],
      [tr("Trofee", "Trophies"), 0, 36],
    ] as const) {
      if (first !== [36, 41, 0][chapter]) continue;
      html +=
        "<h3>" +
        label +
        " · " +
        all.slice(first, end).filter((t) => t.paid).length +
        "/" +
        (end - first) +
        "</h3>";
      for (let j = first; j < end; j++) {
        const t = all[j];
        html += row(
          "claim:" + j,
          t.title,
          '<progress value="' +
            t.value +
            '" max="' +
            t.goal +
            '"></progress> ' +
            t.value +
            "/" +
            t.goal,
          t.paid ? "✓" : "+" + t.xp + " XP",
          t.paid || t.value < t.goal,
        );
      }
    }
  }
  if (panel === "queue") {
    html =
      "<p>" +
      tr("Reputație", "Reputation") +
      " " +
      g.reputation +
      "/100 · " +
      tr("Mulțumiți", "Happy") +
      " " +
      g.happy +
      " · " +
      tr("Plecați", "Left") +
      " " +
      g.lost +
      "</p>";
    html +=
      "<p>" +
      tr(
        "Calitatea și servirea rapidă aduc până la 3 L, iar pentru VIP cel puțin 24 L la comanda potrivită. O alternativă costă un punct de reputație.",
        "Serve the right quality quickly for up to 3 L or at least 24 L for a VIP. Substitutions cost one reputation point.",
      ) +
      "</p>";
    g.line.forEach(
      (c, k) =>
        (html += row(
          "go:3",
          (c.vip ? "VIP · " : "") + recipes()[c.want],
          [tr("Econom", "Saver"), tr("Local", "Local"), "VIP"][c.kind] +
            " · " +
            cash(c.budget) +
            " · " +
            (k + 1),
          c.expires - g.time + "s",
        )),
    );
  }
  if (panel === "posts" && !loc) {
    html =
      "<p>" +
      tr(
        "Trage un ingredient la pictograma postului sau atinge-l. Trage pictograma unui utilaj spre + după prima extindere. La extindere păstrezi pozițiile compatibile. Alege aici un post pentru a merge fără să produci.",
        "Drag an ingredient onto a station icon or tap it. After expanding, drag equipment icons onto +. Expansion keeps compatible placements. Choose a station here to walk without producing.",
      ) +
      "</p>";
    if (current >= 0 && g.repeats[current])
      html += row(
        "stop:" + current,
        tr("Oprește seria", "Stop run"),
        names()[current],
        "×" + g.repeats[current],
      );
  }
  if (panel === "posts")
    names().forEach((n, j) => {
      if (loc || available(g, j))
        html += row(
          "go:" + j,
          n,
          buttons()[j] +
            (loc ? "" : " · " + tr("Capacitate ", "Capacity ") + cap(g, j)),
          icon(Footprints),
        );
    });
  if (panel === "settings")
    html =
      button("lang", tr("English", "Română")) +
      button("sound", tr("Sunet", "Sound") + (sound ? " ✓" : " ×")) +
      button(
        "portrait",
        portrait
          ? tr("Înapoi la camera de joc", "Back to game camera")
          : tr("Brutar · prim-plan", "Baker · close-up"),
      ) +
      button(
        "film",
        tr("Cinematic · atinge pentru a ieși", "Cinematic · tap to exit"),
      ) +
      `<p>${tr("Atinge podeaua pentru mers, simbolul unui post pentru a lucra. Trage pentru cameră și apropie două degete pentru zoom. ×3 repetă automat încă două loturi dacă ai stoc. Atinge bucătarul la post pentru personal și echipament. Planul se oprește după 24 min fără decizii.", "Tap the floor to walk or a station icon to work. Drag to orbit, pinch to zoom. ×3 repeats two more batches if stocked. Tap the chef for staff and equipment. Plans stop after 24 min without decisions.")}</p>`;
  if (panel === "machine" && !loc && i >= 0) {
    const cost = upgradeCost(g, i),
      hired = g.staff & (1 << i),
      off = g.paused & (1 << i);
    html = row(
      "upgrade:" + i,
      names()[i] + " · LV " + (g.equipment[i] + 1),
      tr("Capacitate", "Capacity") +
        " " +
        cap(g, i) +
        " · " +
        tr("Stoc intermediar", "Buffer") +
        " " +
        buffer(g),
      cost ? cash(cost) : "MAX",
      !cost || g.cash < cost,
    );
    if (i === 0)
      html +=
        "<p>" +
        tr("Făină · ", "Flour · ") +
        cash(flour(g).price) +
        tr(" pe măsură", " per measure") +
        "</p>";
    html += row(
      "pace:" + i,
      g.pace[i] ? tr("Rapid", "Rush") : tr("Normal", "Standard"),
      tr("Rapid · −3s pe lot, cost 2 L", "Rush · −3s per batch, costs 2 L"),
      "⇄",
    );
    if (g.repeats[i])
      html += row(
        "stop:" + i,
        tr("Oprește seria", "Stop batch run"),
        tr("Loturi rămase", "Batches left") + " " + g.repeats[i],
        "×",
      );
    if (k && !(g.modules & (1 << i)))
      html += row(
        "install:" + i,
        (en
          ? [
              "Grain silo",
              "Mixer",
              "Proofing unit",
              "Display case",
              "Sealer",
              "Sorting line",
            ]
          : [
              "Siloz",
              "Malaxor",
              "Dospitor",
              "Vitrină",
              "Sigilator",
              "Sortator",
            ])[i],
        tr("Instalează aici · capacitate +", "Install here · capacity +") +
          (i === 0 ? 12 : 2),
        cash(moduleCosts[i]),
        g.cash < moduleCosts[i],
      );
    if (i !== 3)
      html += row(
        "move",
        tr("Mută postul", "Move station"),
        tr("Alege o poziție liberă", "Choose a vacant bay"),
        k ? "↗" : "II",
        !k,
      );
    if (assignable(g, i)) {
      html += hired
        ? row(
            "pause:" + i,
            trained(g, i)
              ? off
                ? tr("Reia", "Resume")
                : tr("Pauză", "Pause")
              : tr("Arată o operațiune", "Demonstrate one operation"),
            tr("Experiență", "Experience") +
              " " +
              g.skill[i] +
              " · " +
              tr("mai rapid la 30 și 120", "faster at 30 & 120"),
            trained(g, i) ? "✓" : "",
            !trained(g, i),
          )
        : row(
            "hire:" + i,
            tr("Angajează", "Hire") +
              " · " +
              ["Ioan", "Mira", "Luca", "Ada", "Toma", "Sofia"][i],
            tr(
              "Execută o operațiune după angajare",
              "Perform one operation after hiring",
            ) +
              " · " +
              cash(wage(g, i)) +
              tr("/zi", "/day"),
            cash(salary[i]),
            g.cash < salary[i],
          );
    }
  }
  if (panel === "machine" && !loc && i >= 0) {
    html += row(
      "service:" + i,
      tr("Uzură", "Wear") + " " + g.wear[i] + "%",
      tr(
        "Mai lent la 70% · calitate redusă la 80%",
        "Slower at 70% · quality drops at 80%",
      ),
      "14 L",
      g.wear[i] < 20 || g.cash < 14,
    );
    if (trained(g, i))
      html += row(
        "promote:" + i,
        tr("Promovare", "Promotion") + " " + g.rank[i] + "/2",
        g.skill[i] +
          "/" +
          20 * (g.rank[i] + 1) +
          " · " +
          cash(wage(g, i)) +
          tr("/zi · −1s, +8 L/zi", "/day · −1s, +8 L/day"),
        "90 L",
        g.rank[i] >= 2 || g.skill[i] < 20 * (g.rank[i] + 1) || g.cash < 90,
      );
  }
  if (panel === "machine" && !loc && i >= 0) {
    for (let j = 0; j < 6; j++) {
      const cost = transferCost(g, i, j);
      if (cost !== null)
        html += row(
          "transfer:" + (6 * i + j),
          tr("Transfer → ", "Transfer → ") + names()[j],
          tr(
            "Păstrezi XP. Arată noua sarcină.",
            "Keep XP. Demonstrate the new job.",
          ),
          cash(cost),
          g.cash < cost,
        );
    }
  }
  if (panel === "grow" && !loc) {
    if (s) {
      const req = [
        tr("Profit cumulat ", "Lifetime profit ") +
          (g.profits - g.losses + net(g.today)) +
          "/" +
          [10, 100, 700, 3500][k],
        tr("Reputație ", "Reputation ") +
          g.reputation +
          "/" +
          [25, 30, 35, 40][k],
        ...(k >= 2 ? [tr("Cuptor îmbunătățit", "Upgraded oven")] : []),
        g.sold + "/" + s.sold + " " + tr("vândute", "sold"),
        g.stars + "/" + s.stars + " ★",
      ];
      if (k === 1)
        req.push(tr("instruire la masă și cuptor", "train bench & oven"));
      if (k === 2) req.push("manager");
      if (k === 3)
        req.push(
          g.galas + "/3 VIP",
          g.delivered + "/450 " + tr("livrate", "shipped"),
          tr("5 contracte/rețetă", "5 orders per recipe") +
            " (" +
            g.medals.join(" · ") +
            ")",
          tr("o ramură la nivel 3", "one branch at level 3"),
          "Zori & Flora ≥30 (" + g.shops.map((b) => b.sold).join(" · ") + ")",
        );
      html += row(
        "expand",
        stagesText()[k + 1] + " · " + s.width * 8 + " m²",
        req.join(" · "),
        cash(s.cost),
        !canExpand(g),
      );
    }
    if (k)
      html += row(
        "team",
        tr("Echipa mea", "My team"),
        tr("Instruire și competențe", "Training and skills"),
        "↗",
      );
    if (k)
      routes().forEach((s, j) => {
        const perks = en
          ? [
              "+1 capacity · III +2 L/item for 4+",
              "I +4 VIP · II +1 retail · III mill at 25",
              "+1 per shipped item",
            ]
          : [
              "+1 capacitate · III +2 L/buc la 4+",
              "I +4 VIP · II +1 retail · III moară la 25",
              "+1 la expediere",
            ];
        html += row(
          "tech:" + j,
          s + " · " + g.tech[j] + "/3",
          perks[j] + tr(" · activă în Piață", " · select in Market"),
          g.tech[j] === 3 ? "MAX" : cash(techCost(g, j)),
          k <= g.tech[j] || g.tech[j] === 3 || g.cash < techCost(g, j),
        );
      });
    if (k >= 2)
      html += row(
        "manager",
        "Manager" + (g.manager ? " ✓" : ""),
        tr(
          "Instruiește toate posturile · offline 10% din max. 20 min",
          "Train all stations · offline 10% of 20 min max",
        ),
        cash(380),
        g.manager || g.cash < 380 || (g.trained & 31) !== 31,
      );
    if (k === 4)
      html += row(
        "partner",
        tr("Franciză", "Franchise") + " " + g.partners + "/30",
        tr("Locație nouă pe hartă", "New location on map") +
          " · " +
          (48 + 3 * g.partners) +
          " ★",
        cash(partnerCost(g)),
        g.partners >= 30 ||
          g.stars < 48 + 3 * g.partners ||
          g.cash < partnerCost(g),
      );
    html += button(
      "posts",
      tr("Vizitează un post pentru investiții", "Visit a station to invest"),
    );
    html += stagesText()
      .map(
        (n, j) =>
          `<p>${j <= k ? "✓" : "○"} ${n} · ${stages[j].width * 8} m² · ${[tr("Producție", "Production"), tr("Personal și brioșe", "Staff and brioche"), "Zori · Manager", "Flora · " + tr("Livrări", "Shipping"), tr("Parteneri", "Partners")][j]}</p>`,
      )
      .join("");
  }
  if (loc && (panel === "grow" || panel === "machine")) {
    html += row(
      "open:" + (loc - 1),
      location() + " LV " + b.level,
      tr("Extinde stocul și lotul", "Increase storage and batch"),
      b.level === 4 ? "MAX" : cash(rent(g, loc - 1)),
      b.level >= 4 || g.cash < rent(g, loc - 1),
    );
    if (loc > 2) {
      html +=
        "<p>" +
        tr("Cerere", "Demand") +
        " " +
        (1 + ((loc - 1 + season(g)) % 3) + Number(!b.special)) +
        " · " +
        tr("Cheltuieli", "Expenses") +
        " " +
        cash(b.expenses) +
        " · " +
        tr("Marfă MIEZ", "MIEZ stock") +
        " " +
        g.bins[2].length +
        "</p>";
      html += row(
        "special:" + (loc - 1),
        b.special ? "Premium" : "Standard",
        tr(
          "Premium 20 L · +3s, un client mai puțin. Standard 16 L.",
          "Premium 20 L · +3s, one fewer customer. Standard 16 L.",
        ),
        "⇄",
      );
    } else
      html += row(
        "special:" + (loc - 1),
        loc === 1
          ? tr("Mic dejun", "Breakfast")
          : tr("Aranjamente festive", "Event flowers"),
        loc === 1
          ? tr(
              "1 cafea + 1 cutie MIEZ · de la 24 L",
              "1 coffee + 1 MIEZ pack · from 24 L",
            )
          : tr(
              "Lot dublu · +12s · 21–29 L/buc.",
              "Double batch · +12s · 21–29 L each",
            ),
        b.special ? "✓" : "○",
      );
    html += row(
      "employ:" + (loc - 1),
      loc > 2
        ? tr("Responsabil", "Supervisor")
        : loc === 1
          ? "Barista"
          : tr("Florar", "Florist"),
      tr("Gestionează întregul circuit local", "Run the full local chain"),
      b.barista ? "✓" : "300 L",
      b.barista || g.cash < 300,
    );
  }
  if (panel === "map")
    html =
      district(g, loc, en, page) +
      button("trade", badge("box") + weather() + " · " + tr("Oferte", "Deals"));
  if (panel === "catalog") {
    const owned = !!(g.modules & (1 << sku));
    const labels = en
      ? ["Silo", "Mixer", "Proofer", "Showcase", "Sealer", "Sorting line"]
      : ["Siloz", "Malaxor", "Dospitor", "Vitrină", "Sigilator", "Sortator"];
    const cost = moduleCosts[sku],
      c = cap(g, sku);
    html =
      '<div class="catalog">' +
      labels
        .map((n, j) =>
          button(
            "sku:" + j,
            badge(station[j]) + n + (g.modules & (1 << j) ? " ✓" : ""),
          ),
        )
        .join("") +
      "</div>";
    html +=
      '<div class="showcase">' +
      button("spin:" + ((spin + 3) % 4), "↶") +
      '<img alt="' +
      labels[sku] +
      '" src="' +
      (view?.preview(sku, spin) || "") +
      '">' +
      button("spin:" + ((spin + 1) % 4), "↷") +
      "</div>";
    html +=
      "<h3>" +
      labels[sku] +
      " · " +
      tr("Capacitate", "Capacity") +
      " " +
      c +
      (owned ? " ✓" : " → " + (c + (sku === 0 ? 12 : 2))) +
      "</h3>";
    html += button(
      "install:" + sku,
      owned
        ? tr("Instalat", "Installed")
        : !k || !available(g, sku)
          ? tr("Etapa ", "Stage ") + (sku === 5 ? 4 : 2)
          : tr("Instalează", "Install") + " · " + cash(cost),
      owned || !k || !available(g, sku) || g.cash < cost,
    );
    if (available(g, sku))
      html +=
        '<div class="row">' +
        button("go:" + sku, tr("Vizitează", "Visit")) +
        (k && sku !== 3
          ? button("relocate:" + sku, tr("Mută", "Move")) +
            button("rotate:" + sku, "↻ 90°")
          : "") +
        "</div>";
  }
  if (panel === "decor") {
    for (const field of ["floor", "wall", "brand"] as const) {
      const colors =
        field === "wall"
          ? ["#ffcc89", "#8ac6ae", "#c18baf"]
          : ["#e1a363", "#f2bd88", "#deb390"];
      html +=
        "<h3>" +
        {
          floor: tr("Podea", "Floor"),
          wall: tr("Pereți", "Walls"),
          brand: tr("Firmă", "Sign"),
        }[field] +
        '</h3><div class="paints">' +
        colors
          .map((color, j) =>
            button(
              field + ":" + j,
              field === "brand"
                ? ["MIEZ", "MORI", "LUNA"][j]
                : '<i style="background:' +
                    color +
                    '">' +
                    (g[field] === j ? "✓" : "") +
                    "</i>",
            ),
          )
          .join("") +
        "</div>";
    }
  }
  if (panel === "grow" && !loc) {
    html +=
      "<h3>" +
      tr("Atelier · finisaj", "Workshop · finish") +
      '</h3><div class="paints">' +
      ["#438b77", "#138989", "#c44b37", "#7067aa"]
        .map((c, j) =>
          button(
            "paint:" + j,
            '<i style="background:' +
              c +
              '">' +
              (g.paint === j ? "✓" : "") +
              "</i>",
          ),
        )
        .join("") +
      "</div>";
  }
  if (panel === "trade") {
    html += `<p>${weather()} · ${demand(g)} / ${tr("lot", "batch")} · ${180 - (g.time % 180)}s</p>`;
    if (g.stage >= 3)
      html +=
        "<p>" +
        tr("Cerere angro rămasă", "Wholesale orders left") +
        " · " +
        g.wholesale +
        " · " +
        tr("se reînnoiește la contract", "renews with contract") +
        "</p>";
    const q = quote(g);
    const grade = g.contract ? g.grade : q.grade;
    html += row(
      "contract",
      g.contract
        ? tr("Contract activ", "Active contract")
        : ["Bistro Iris", "Hotel Arc", "Opera"][q.type],
      (g.contract || q.units) +
        " × " +
        recipes()[grade] +
        " · " +
        (g.stage >= 3 ? tr("expediază", "ship") : tr("vinde", "sell")) +
        " · " +
        (g.contract ? g.deadline - g.time : 90) +
        "s · +" +
        (g.contract ? g.reward : q.reward) +
        " L " +
        (g.vip ? "+2 ★" : "+1 ★"),
      g.offer > g.time ? g.offer - g.time + "s" : "−20 L",
      g.offer > g.time || g.cash < 20,
    );
    if (k >= 2 && !g.contract)
      html += row(
        "gala",
        "VIP · " +
          q.units +
          " × " +
          recipes()[q.grade] +
          " + " +
          (10 + k * 3) +
          " × " +
          recipes()[(q.grade + 1) % 3],
        tr(
          "Schimbă manual rețeta la lotul 2",
          "Switch recipe manually for lot 2",
        ) +
          " · 90s · +" +
          (q.reward + 180) +
          " L · +2 ★",
        "−60 L",
        g.cash < 60 || g.offer > g.time,
      );
    if (g.vip)
      html +=
        "<p>" +
        (g.second
          ? tr("Urmează", "Next") + ": " + recipes()[(g.grade + 1) % 3]
          : tr(
              "Lotul 2 · selectează manual rețeta",
              "Lot 2 · select the recipe manually",
            )) +
        "</p>";
    if (g.manager)
      (en
        ? ["Balanced", "Contract first", "Queue first"]
        : ["Echilibrat", "Prioritate contract", "Prioritate clienți"]
      ).forEach(
        (t, j) =>
          (html += row(
            "priority:" + j,
            t,
            j
              ? tr("Managerul alege rețeta", "Manager selects recipe")
              : tr("Rețetă manuală", "Manual recipe"),
            g.priority === j ? "✓" : "⇄",
            g.priority === j,
          )),
      );
    recipes().forEach((s, j) => {
      if (j <= k)
        html += row(
          "recipe:" + j,
          s,
          "−" + j + " L · +" + j * premium(g) + " L · +" + 3 * j + "s",
          j === g.recipe ? "✓" : "⇄",
          j === g.recipe,
        );
    });
    routes().forEach(
      (s, j) =>
        (html += row(
          "route:" + j,
          s,
          (en
            ? [
                "+1 dough per batch",
                "Higher premium margins",
                "Priority shipping · +45 L per order",
              ]
            : [
                "+1 aluat pe lot",
                "Marjă premium mai mare",
                "Expediere prioritară · +45 L/contract",
              ])[j],
          j === g.route ? "✓" : g.until > g.time ? g.until - g.time + "s" : "⇄",
          j === g.route || g.until > g.time,
        )),
    );
  }
  if (panel === "trade" && k && !loc) {
    const deal = flour(g);
    html +=
      "<h3>" +
      tr("Moară", "Mill") +
      " · " +
      deal.n +
      " × " +
      deal.price +
      " L</h3>";
    [
      tr("Piața locală", "Local market"),
      tr("Negociază cu moara", "Mill agreement"),
      tr("Curier", "Courier"),
    ].forEach((name, j) => {
      html += row(
        "mill:" + j,
        name,
        [
          tr("12 saci · 2 L/buc · 5s · 2/3", "12 sacks · 2 L each · 5s · 2/3"),
          tr(
            "12 L avans · reputație 50 (25 Artizan III) · 3 livrări de 8 la 1 L/buc · 11s. Calitate 1/3. Tarif local la loturi mici și în ultimele 30s de ploaie.",
            "12 L upfront · 50 reputation (25 Artisan III) · 3 deliveries of 8 at 1 L each · 11s. Quality 1/3. Local rate for small orders and final 30s of rain.",
          ),
          tr("18 saci · 3 L/buc · 2s · 3/3", "18 sacks · 3 L each · 2s · 3/3"),
        ][j],
        g.mill === j ? "✓ " + (g.negotiated || "") : "⇄",
        g.mill === j ||
          !!g.negotiated ||
          (j === 1 &&
            (g.cash < 12 ||
              g.reputation < (g.route === 1 && g.tech[1] === 3 ? 25 : 50))),
      );
    });
  }
  if (panel === "grow" && !loc && k)
    html =
      '<div class="tree">' +
      routes()
        .map(
          (r, j) =>
            "<div>" +
            badge((["bowl", "bun", "van"] as const)[j]) +
            r +
            [1, 2, 3]
              .map((n) => {
                const done = g.tech[j] >= n,
                  locked = k < n || g.tech[j] + 1 < n;
                return (
                  '<button class="' +
                  (done ? "done" : "") +
                  '" data-id="tech:' +
                  j +
                  '" ' +
                  (done || locked || g.cash < techCost(g, j)
                    ? "disabled"
                    : "") +
                  ">" +
                  (done
                    ? "✓ " + n
                    : locked
                      ? "🔒 " + n
                      : cash(techCost(g, j))) +
                  "</button>"
                );
              })
              .join("") +
            "</div>",
        )
        .join("") +
      "</div>" +
      html;
  const changed = sheet.dataset.page !== panel;
  sheet.dataset.page = panel;
  if (!loc && ["grow", "catalog", "decor"].includes(panel)) {
    html =
      '<div class="tabs">' +
      ["grow", "catalog", "decor"]
        .map((v, j) =>
          button(
            v,
            [
              tr("Plan", "Plan"),
              tr("Utilaje", "Machines"),
              tr("Stil", "Style"),
            ][j],
            panel === v,
          ),
        )
        .join("") +
      "</div>" +
      html;
  }
  if (panel === "settings") {
    const status = {
      new: tr(
        "Salvarea începe automat în această filă.",
        "Auto-save starts in this tab.",
      ),
      ready: tr(
        "Progres salvat pe acest dispozitiv.",
        "Progress saved on this device.",
      ),
      recovered: tr(
        "Am restaurat o copie validă a progresului.",
        "Recovered a valid copy of your progress.",
      ),
      blocked: tr(
        "Browserul nu permite salvarea. Descarcă o copie.",
        "Browser storage is unavailable. Download a backup.",
      ),
      conflict: tr(
        "Altă filă a salvat progresul. Redeschide jocul ca să continui de acolo.",
        "Another tab saved progress. Reopen the game to continue from it.",
      ),
      invalid: tr(
        "Ultima stare nu poate fi salvată. Copia anterioară rămâne intactă.",
        "The latest state could not be saved. The previous save is intact.",
      ),
      damaged: tr(
        "Salvarea nu a putut fi citită. Nu o suprascriem. Poți încărca o copie.",
        "Your save could not be read and won't be overwritten. Import a backup.",
      ),
    }[saves.status];
    html +=
      '<section class="save-box"><h3>' +
      tr("Salvare", "Save") +
      "</h3><p>" +
      status +
      '</p><div class="row">' +
      button("export", tr("↓ Descarcă copia", "↓ Download backup")) +
      button("import", tr("↑ Încarcă o salvare", "↑ Import save")) +
      "</div></section>";
  }
  const y = changed ? 0 : sheet.scrollTop;
  set(
    sheet,
    `<div class="row">${badge(panel === "journal" ? "cup" : panel === "map" ? "map" : panel === "trade" ? "trade" : "grow")}<strong role="heading" aria-level="2">${title}</strong>${button("close", icon(X) + "<span>" + tr("Închide", "Close") + "</span>")}</div>${html}`,
  );
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = y;
}
function jPlus(level: number, j: number) {
  return level ? j + 1 : j;
}
let shownSaveError = "";
function save() {
  saves.save(g);
  const problem = saves.status;
  if (
    problem !== shownSaveError &&
    ["blocked", "conflict", "invalid"].includes(problem)
  ) {
    shownSaveError = problem;
    notify(
      problem === "conflict"
        ? tr(
            "Progres salvat în altă filă. Redeschide jocul.",
            "Another tab saved. Reopen the game.",
          )
        : tr(
            "Progresul nou nu s-a salvat. Verifică Setări.",
            "New progress was not saved. Check Settings.",
          ),
    );
  }
}
function close() {
  panel = "";
  sheet.close();
}
sheet.oncancel = () => (panel = "");
async function refresh() {
  current = placing = -1;
  await view?.rebuild(loc);
  render();
}
function quick(i: number) {
  if (!g.shift || film || panel || placing >= 0) return false;
  const old = g.cash,
    learned = g.trained;
  if (
    !act(g, loc ? ["supply", "craft", "sell"][i] : "post", loc ? loc - 1 : i)
  ) {
    if (!loc && act(g, "rescue")) {
      save();
      render();
      notify(tr("Făină de urgență", "Emergency flour"));
      return true;
    }
    notify(
      !loc && g.repeats[i]
        ? tr("Serie în curs", "Batch running")
        : names()[i] +
            " · " +
            tr("Verifică stocul și timpul", "Check stock and timer"),
    );
    return false;
  }
  if (g.cash > old) reward();
  notify(
    learned !== g.trained
      ? tr("Lecție învățată!", "Lesson learned!")
      : g.cash !== old
        ? (g.cash > old ? "+" : "") + cash(g.cash - old)
        : buttons()[i] + " ✓",
  );
  save();
  render();
  return true;
}
function arrive(i: number) {
  current = i;
  render();
}
function choose(i: number) {
  if (move(g, placing, i)) {
    save();
    void refresh();
    notify(tr("Post mutat", "Station moved"));
  }
}
document.onclick = (e) => {
  const id = (e.target as Element).closest("button")?.dataset.id;
  if (film) {
    film = false;
    document.body.classList.remove("film");
    view?.film(false);
    return;
  }
  if (!id) return;
  calendar(g, Date.now());
  const [key, n] = id.split(":"),
    i = Number(n || 0);
  if (key === "guide-off" || key === "guide-done" || key === "guide-on") {
    rememberGuide(
      key === "guide-on" ? "on" : key === "guide-done" ? "done" : "off",
    );
    close();
    render();
    return;
  }
  if (key === "guide-act") {
    const s = !loc && guideMode === "on" && firstShift(g);
    if (s && s.id === i && !s.seconds && !s.waitingForGuest && !s.needsPrice)
      view?.direct(i);
    return;
  }
  if (
    [
      "hub",
      "catalog",
      "decor",
      "team",
      "journal",
      "queue",
      "posts",
      "machine",
      "trade",
      "grow",
      "map",
      "settings",
      "ledger",
    ].includes(key)
  )
    panel = key;
  else if (key === "page") page = i;
  else if (key === "chapter") chapter = i;
  else if (key === "sku") {
    sku = i;
    spin = g.turns[i];
  } else if (key === "spin") spin = i;
  else if (key === "relocate") {
    close();
    placing = i;
    view?.place(i);
  } else if (key === "export") {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([backup(g)], { type: "application/json" }),
    );
    a.download = "MIEZ-13.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  } else if (key === "import") {
    const file = document.createElement("input");
    file.type = "file";
    file.accept = ".json";
    file.onchange = async () => {
      try {
        const f = file.files?.[0];
        if (!f) return;
        if (f.size > 65536) throw Error();
        const state = readBackup(await f.text(), Date.now());
        if (
          !confirm(
            tr("Înlocuiești salvarea?", "Replace save?") +
              " " +
              cash(state.cash),
          )
        )
          return;
        if (!saves.replace(state)) {
          close();
          notify(tr("Salvarea nu a putut fi scrisă", "Could not write save"));
          return;
        }
        // The outgoing visibilitychange handler must also see the imported state.
        Object.assign(g, state);
        window.location.reload();
      } catch {
        close();
        notify(tr("Salvare invalidă", "Invalid save"));
      }
    };
    file.click();
  } else if (key === "close") close();
  else if (key === "lang") {
    en = !en;
    setSetting("lang8", en ? "en" : "ro");
  } else if (key === "sound") {
    sound = !sound;
    setSetting("snd8", sound ? "on" : "off");
  } else if (key === "portrait") {
    close();
    portrait = !portrait;
    view?.portrait(portrait);
    document.body.classList.toggle("cast-portrait", portrait);
    if (portrait)
      notify(
        tr(
          "Setări → Înapoi la camera de joc",
          "Settings → Back to game camera",
        ),
      );
  } else if (key === "film") {
    close();
    film = true;
    document.body.classList.add("film");
    view?.film(true);
  } else if (key === "visit") {
    close();
    loc = i;
    void refresh();
  } else if (key === "use" || key === "fast") {
    view?.direct(i);
    return;
  } else if (key === "focus") {
    close();
    current = -1;
    view?.go(i);
    notify(
      tr("Atinge bucătarul pentru echipament", "Tap the chef for equipment"),
    );
  } else if (key === "go") {
    close();
    current = -1;
    view?.go(i);
  } else if (key === "move") {
    close();
    placing = current;
    view?.place(placing);
  } else if (key === "cancel") {
    placing = -1;
    view?.place(-1);
  } else {
    const before = g.cash,
      learn = g.trained;
    if (key === "work") {
      if (current < 0 || !view?.near(current)) return;
      if (
        !act(
          g,
          loc ? ["supply", "craft", "sell"][current] : "post",
          loc ? loc - 1 : current,
        )
      ) {
        if (!loc && act(g, "rescue"))
          notify(tr("Făină de urgență", "Emergency flour"));
        else if (!loc && current === 1 && g.raw && g.recipe > g.cash)
          notify(
            tr("Alege pâine simplă în Piață", "Switch to bread in Market"),
          );
        else
          notify(
            tr(
              "Verifică stocul, spațiul și banii",
              "Check stock, space and cash",
            ),
          );
      } else {
        if (before < g.cash) reward();
        view?.play();
        notify(
          learn !== g.trained
            ? tr("A învățat!", "Trained!")
            : g.cash !== before
              ? (g.cash > before ? "+" : "") + cash(g.cash - before)
              : names()[current] + " ✓",
        );
      }
    } else if (act(g, key, i)) {
      if (panel === "ledger") {
        save();
        render();
        notify("✓");
        return;
      }
      if (key === "claim") {
        reward();
        if (before < g.cash) {
          const level = document.createElement("div");
          level.className = "level";
          level.innerHTML =
            badge("cup") +
            tr("Nivel ", "Level ") +
            (1 + Math.floor(g.xp / 100));
          sheet.dataset.reward = level.textContent!;
          setTimeout(() => delete sheet.dataset.reward, 1450);
        }
        notify(
          "+" + tasks(g)[i].xp + " XP" + (before < g.cash ? " · +12 L" : ""),
        );
        save();
        render();
        return;
      }
      if (before > g.cash) reward();
      if (key === "batch") {
        notify(
          g.batch === 1
            ? tr("Un singur lot", "One batch")
            : g.batch + tr(" loturi per comandă", " batches per command"),
        );
        save();
        render();
        return;
      }
      close();
      if (
        [
          "rotate",
          "floor",
          "wall",
          "brand",
          "paint",
          "expand",
          "install",
          "upgrade",
          "hire",
          "transfer",
          "manager",
          "open",
          "employ",
          "partner",
        ].includes(key)
      )
        void refresh();
      notify(
        key === "expand"
          ? stagesText()[g.stage] + " ✓"
          : g.cash === before
            ? "✓"
            : cash(g.cash - before) + " · ✓",
      );
    }
    if (key === "rotate" && panel) {
      close();
      notify(tr("Spațiu insuficient", "Not enough room"));
    }
    save();
  }
  render();
};
function wake() {
  calendar(g, Date.now());
  const delta = resume(g, Date.now());
  save();
  render();
  if (delta) notify("Offline · " + cash(delta));
}
let last = performance.now();
document.onvisibilitychange = () => {
  if (document.hidden) save();
  else {
    last = performance.now();
    wake();
  }
};
window.addEventListener("pagehide", save);
const resumedStatus = saves.status;
wake();
if (resumedStatus === "recovered")
  notify(tr("Progres recuperat din copie", "Progress recovered from backup"));
if (resumedStatus === "damaged") {
  panel = "settings";
  render();
}
world(g, arrive, choose, quick)
  .then((w) => {
    view = w;
    document.body.dataset.ready = "yes";
    render();
    if (new URLSearchParams(locationSearch()).has("profile"))
      Object.assign(window, { profile13: w.stats });
  })
  .catch((e) => {
    console.error(e);
    notify("WebGL · " + tr("Reîncarcă pagina", "Reload page"));
  });
function locationSearch() {
  return window.location.search;
}
setInterval(() => {
  if (document.hidden) return;
  const now = performance.now(),
    dt = Math.floor((now - last) / 1000);
  if (!dt) return;
  last += dt * 1000;
  const stars = g.stars,
    miss = g.failed,
    cash0 = g.cash,
    ready = canExpand(g);
  advance(g, Math.min(dt, 14400));
  g.stamp = Math.max(g.stamp, Date.now());
  if (g.time % 180 === 0)
    notify(tr("Rezultat ieri ", "Yesterday ") + cash(net(g.yesterday)));
  else if (g.stars !== stars) notify("+" + (g.stars - stars) + " ★");
  else if (g.vip && !g.second && g.recipe !== g.grade && g.time % 4 === 0)
    notify(tr("Alege", "Select") + " " + recipes()[g.grade]);
  else if (g.failed !== miss) notify(tr("Contract expirat", "Order expired"));
  else if (!ready && canExpand(g))
    notify(tr("Extindere disponibilă", "Expansion available"));
  else if (g.cash > cash0 && g.time % 5 === 0)
    notify("+" + cash(g.cash - cash0));
  save();
  render();
}, 200);
// The drag ghost never changes the economy. Commit exactly once on a valid release.
document.addEventListener("pointerdown", (start) => {
  const source = (start.target as Element).closest<HTMLButtonElement>(
    ".belt button,.pin",
  );
  if (
    !source ||
    !start.isPrimary ||
    loc ||
    film ||
    placing >= 0 ||
    panel ||
    !view
  )
    return;
  const item = source.dataset.id?.startsWith("use:");
  const id = item
    ? Number(source.dataset.id!.split(":")[1])
    : Number(source.dataset.index);
  if (!item && (id === 3 || !g.stage)) return;
  let ghost: HTMLDivElement | undefined;
  function drag(e: PointerEvent) {
    if (e.pointerId !== start.pointerId) return;
    if (!ghost) {
      if (Math.hypot(e.clientX - start.clientX, e.clientY - start.clientY) < 12)
        return;
      document.body.setPointerCapture(e.pointerId);
      ghost = document.createElement("div");
      ghost.className = "ghost";
      ghost.innerHTML = source!.querySelector("svg")!.outerHTML;
      document.body.append(ghost);
      document.body.classList.add("dragging");
      if (!item) {
        placing = id;
        view?.place(id);
        render();
      }
    }
    ghost.style.left = e.clientX + "px";
    ghost.style.top = e.clientY + "px";
  }
  function finish(e: PointerEvent) {
    if (e.pointerId !== start.pointerId) return;
    document.removeEventListener("pointermove", drag);
    document.removeEventListener("pointerup", finish);
    document.removeEventListener("pointercancel", finish);
    if (!ghost) return;
    ghost.remove();
    document.body.classList.remove("dragging");
    const target = Array.from(
      document.querySelectorAll<HTMLElement>(item ? ".pin" : ".free"),
    ).find((el) => {
      const r = el.getBoundingClientRect();
      return (
        Math.hypot(
          e.clientX - r.x - r.width / 2,
          e.clientY - r.y - r.height / 2,
        ) < 37 &&
        (!item || Number(el.dataset.index) === id)
      );
    });
    if (target && e.type === "pointerup") {
      if (item) view?.direct(id);
      else choose(Number(target.dataset.index));
    } else if (!item) {
      const pt = e.type === "pointerup" && view?.floor(e.clientX, e.clientY);
      if (pt && placeAt(g, id, pt)) {
        save();
        void refresh();
        notify(tr("Post mutat", "Station moved"));
        return;
      }
      if (pt) notify(tr("Păstrează culoarul liber", "Keep the aisle clear"));
      placing = -1;
      view?.place(-1);
      render();
    } else if (e.type === "pointerup")
      notify(tr("Trage la ", "Drop on ") + names()[id]);
  }
  document.addEventListener("pointermove", drag);
  document.addEventListener("pointerup", finish);
  document.addEventListener("pointercancel", finish);
});
