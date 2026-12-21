import type { Game } from "./game";
const sum = (a: number[]) => a.reduce((s, v) => s + v, 0);
const count = (n: number) => n.toString(2).split("1").length - 1;
export function calendar(g: Game, now: number) {
  if (!Number.isSafeInteger(now) || now < 0) return;
  const day = Math.floor(now / 86400000);
  [day, Math.floor((day + 3) / 7)].forEach((period, i) => {
    if (period <= g.period[i]) return;
    g.period[i] = period;
    g.start[i] = i ? sum(g.medals) : g.happy;
    g.claimed[43 + i] = 0;
  });
}
export function tasks(g: Game, en = false) {
  const list: {
    title: string;
    value: number;
    goal: number;
    xp: number;
    paid: boolean;
  }[] = [];
  function add(
    ro: string,
    eng: string,
    value: number,
    goals: number[],
    base = 10,
  ) {
    goals.forEach((goal, j) =>
      list.push({
        title: en ? eng : ro,
        value: Math.min(value, goal),
        goal,
        xp: base * (1 + j),
        paid: !!g.claimed[list.length],
      }),
    );
  }
  add("Produse vândute", "Products sold", g.sold, [2, 50, 500, 2500]);
  add("Clienți mulțumiți", "Happy customers", g.happy, [1, 15, 100, 400]);
  add(
    "Contracte onorate",
    "Contracts fulfilled",
    sum(g.medals),
    [1, 8, 48, 100],
  );
  add(
    "Specialiști instruiți",
    "Trained specialists",
    count(g.trained),
    [1, 3, 5],
  );
  add("Instalații montate", "Modules installed", count(g.modules), [1, 2, 4]);
  add("Modernizări", "Upgrades", sum(g.equipment), [1, 4, 8]);
  add("Cercetări", "Research", sum(g.tech), [1, 3, 6]);
  add(
    "Sortimente premiate",
    "Awarded recipes",
    g.medals.filter(Boolean).length,
    [1, 2, 3],
  );
  add("Gale VIP", "VIP galas", g.galas, [1, 3, 10]);
  add("Vânzări Zori", "Zori sales", g.shops[0].sold, [1, 30, 200]);
  add("Vânzări Flora", "Flora sales", g.shops[1].sold, [1, 30, 200]);
  add("Prima tarabă · vinde", "First stall · sell", g.sold, [1], 20);
  add("Extinde atelierul", "Expand the workshop", g.stage, [1], 30);
  add("Deschide patiseria", "Open the pâtisserie", g.stage, [2], 40);
  add("Pornește fabrica", "Launch the factory", g.stage, [3], 50);
  add("Creează rețeaua", "Build the network", g.stage, [4], 60);
  add("Delegare · manager", "Delegate · manager", +g.manager, [1], 35);
  add("Prima franciză", "First franchise", g.partners, [1], 50);
  add(
    "Azi · clienți mulțumiți",
    "Today · happy customers",
    g.happy - g.start[0],
    [5],
    15,
  );
  add(
    "Săptămâna UTC · contracte",
    "UTC week · contracts",
    sum(g.medals) - g.start[1],
    [6],
    30,
  );
  add("Zile profitabile", "Profitable days", g.goodDays, [3], 30);
  add("Revizii", "Repairs", g.serviced, [2], 20);
  add("Promovări", "Promotions", sum(g.rank), [1], 25);
  return list;
}
export function claim(g: Game, i: number) {
  const t = tasks(g)[i];
  if (!t || t.paid || t.value < t.goal) return false;
  g.claimed[i] = 1;
  const levels = Math.floor((g.xp + t.xp) / 100) - Math.floor(g.xp / 100);
  g.xp += t.xp;
  g.cash += levels * 12;
  return true;
}
