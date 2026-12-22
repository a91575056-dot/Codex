import { quantity, type Game } from "./game";

export type ShiftStation = 0 | 1 | 2 | 3 | 4;
export type ShiftStep = {
  step: number;
  id: ShiftStation;
  title: readonly [string, string];
  help: readonly [string, string];
  action: readonly [string, string];
  seconds: number;
  waitingForGuest?: boolean;
  needsPrice?: boolean;
  rescue?: boolean;
};

export function firstShift(g: Game): ShiftStep | null {
  if (g.stage || g.sold || !g.shift) return null;
  const seconds = (id: ShiftStation) => Math.max(0, g.jobs[id] - g.time);
  if (g.bins[2].length) {
    const waitingForGuest = !g.line.length;
    const needsPrice = !waitingForGuest && !seconds(3) && !quantity(g, 3);
    return {
      step: 4,
      id: 3,
      title: ["Vinde prima pâine", "Sell your first loaf"],
      help: needsPrice
        ? [
            "Clientul nu acceptă prețul. Verifică prețul pâinii în „Bani și prețuri”.",
            "The customer won't pay this price. Check the bread price in Money & prices.",
          ]
        : waitingForGuest
          ? [
              "Pâinea e gata și pusă în cutie. Așteaptă să vină un client la tejghea.",
              "The bread is boxed. Wait for a customer to reach the counter.",
            ]
          : [
              "Pâinea e gata. Servește clientul de la tejghea și încasează banii.",
              "Your bread is ready. Serve the customer at the counter and collect payment.",
            ],
      action: ["Servește clientul", "Serve customer"],
      seconds: seconds(3),
      waitingForGuest,
      needsPrice,
    };
  }
  if (g.bins[1].length || g.pending[3].length)
    return {
      step: 3,
      id: 4,
      title: ["Pune pâinea în cutie", "Box the bread"],
      help: [
        "Dă pâinea coaptă la masa de ambalare, ca să o poți vinde.",
        "Take the baked bread to the packing bench so you can sell it.",
      ],
      action: ["Ambalează pâinea", "Pack bread"],
      seconds: seconds(4),
    };
  if (g.bins[0].length || g.pending[2].length)
    return {
      step: 2,
      id: 2,
      title: ["Coace aluatul", "Bake the dough"],
      help: [
        "Trimite aluatul la cuptor. Brutarul se deplasează singur când apeși.",
        "Send the dough to the oven. The baker walks over when you press the button.",
      ],
      action: ["Pornește cuptorul", "Start oven"],
      seconds: seconds(2),
    };
  if ((!g.raw && !g.pending[1].length) || g.pending[0].length) {
    const rescue = !g.pending[0].length && !quantity(g, 0);
    return {
      step: 1,
      id: 0,
      title: ["Ia făină pentru aluat", "Get flour for your dough"],
      help: rescue
        ? [
            "Dacă nu mai ai bani sau stocuri, verifică făina de urgență.",
            "If you have no cash or stock, check for emergency flour.",
          ]
        : [
            "Nu mai ai făină. Aprovizionează-te, apoi vei putea frământa.",
            "You are out of flour. Restock so you can mix more dough.",
          ],
      action: rescue
        ? ["Cere făină de urgență", "Request emergency flour"]
        : ["Cumpără făină", "Buy flour"],
      seconds: seconds(0),
      rescue,
    };
  }
  return {
    step: 1,
    id: 1,
    title: ["Pregătește primul aluat", "Make your first dough"],
    help: [
      "Ai făină în stoc. Apasă butonul și brutarul pornește mixerul.",
      "You have flour in stock. Press the button and your baker starts the mixer.",
    ],
    action: ["Frământă aluatul", "Mix dough"],
    seconds: seconds(1),
  };
}
