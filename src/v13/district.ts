import { Game, shops, rent, partnerCost } from "./game";
export function district(g: Game, loc: number, en: boolean, page: number) {
  const name = en
    ? ["Mill", "Zori", "Flora", "Franchise"]
    : ["Moara", "Zori", "Flora", "Franciză"];
  const tr = (a: string, b: string) => (en ? b : a);
  const shop = (j: number) => {
    const c = ["#c14b32", "#e39130", "#b04472", "#207f79"][j];
    return `<svg viewBox="0 0 96 77" aria-hidden="true"><ellipse cx="49" cy="66" rx="45" ry="8" fill="#40604455"/><path fill="#fbe2ad" d="M12 29H83V65H12Z"/><path fill="#974326" d="M19 41H36V65H19Z"/><path fill="#4196a4" stroke="white" stroke-width="3" d="M42 41H76V57H42Z"/><path fill="${c}" d="M4 26L21 7H76L92 26V36H4Z"/><path fill="ivory" d="M15 35V26L28 7H36L26 26V35ZM40 35V26L43 7H54L52 26V35ZM65 35V26L60 7H70L77 26V35Z"/><circle cx="49" cy="16" r="14" fill="#fff4d7"/><text x="49" y="22" text-anchor="middle" font-size="17" fill="${c}">${["M", "☕", "✿", "★"][j]}</text></svg>`;
  };
  const tiles = [0, 1, 2, 3 + page]
    .map((id, j) => {
      const o = shops(g)[id - 1],
        owned = !id || !!o?.level;
      const action = owned
        ? "visit:" + id
        : j === 3
          ? "partner"
          : "open:" + (id - 1);
      const required = j + 1,
        locked = !owned && g.stage < required;
      const price = j === 3 ? partnerCost(g) : id ? rent(g, id - 1) : 0;
      const stars = 48 + 3 * g.partners;
      const hint =
        loc === id
          ? tr("Aici", "Here")
          : owned
            ? "Lv " + (o?.level || g.stage + 1) + " · " + (o?.sold ?? g.sold)
            : locked
              ? tr("Etapa ", "Stage ") + (required + 1)
              : j === 3 && g.stars < stars
                ? stars + " ★"
                : price + " L";
      return `<button data-id="${action}" ${loc === id || locked || (!owned && (g.cash < price || (j === 3 && (g.stars < stars || g.partners >= 30)))) ? "disabled" : ""}>${shop(j)}<span>${name[j]}${j === 3 ? " " + (page + 1) : ""}</span><small>${hint}</small></button>`;
    })
    .join("");
  return `<div class="district"><svg class="road" viewBox="0 0 320 410" preserveAspectRatio="none"><path stroke="#6ebfc9" stroke-width="45" fill="none" d="M270 -10Q100 90 200 190T72 440"/><path d="M-20 202Q50 163 146 211T330 182 M60 72L110 195L46 340 M270 93L239 234L281 345" fill="none" stroke="#ffe7bb" stroke-width="25"/><path d="M-20 202Q50 163 146 211T330 182" fill="none" stroke="#c78450" stroke-width="3" stroke-dasharray="10 8"/><g fill="#499165"><circle cx="143" cy="80" r="21"/><circle cx="171" cy="101" r="14"/><circle cx="44" cy="240" r="19"/><circle cx="12" cy="267" r="25"/><circle cx="296" cy="248" r="25"/></g></svg>${tiles}</div><div class="row"><button data-id="page:${page - 1}" ${!page ? "disabled" : ""}>‹</button>${name[3]} ${page + 1} / 30<button data-id="page:${page + 1}" ${page >= Math.min(29, g.partners) ? "disabled" : ""}>›</button></div>`;
}
