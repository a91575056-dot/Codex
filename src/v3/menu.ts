import {
  Wheat,
  Flame,
  ConciergeBell,
  Package,
  UsersRound,
  ChartNoAxesCombined,
  MapPinned,
  ChefHat,
  Store,
  ScrollText,
  ChevronRight,
  CircleHelp,
  X,
  Pause,
  ArrowLeft,
  Minus,
  Plus,
  Volume2,
  VolumeX,
  Star,
  Sun,
  Play,
  Timer,
  Footprints,
  Scan,
  PersonStanding,
  Wallet,
  type IconNode,
} from 'lucide'
import {
  type Game,
  type Action,
  type Job,
  type Role,
  dayLength,
  hireCost,
  ownershipCost,
  products,
  ingredients,
  suppliers,
  rank,
  profit,
  upgradeCost,
  canWork,
} from './business'

export const symbols = {
  mix: Wheat,
  bake: Flame,
  serve: ConciergeBell,
  storage: Package,
  crew: UsersRound,
  finance: ChartNoAxesCombined,
  street: MapPinned,
  entry: Store,
  atelier: ChefHat,
  orders: ScrollText,
  help: CircleHelp,
  settings: Pause,
  sound: Volume2,
  mute: VolumeX,
  star: Star,
  sun: Sun,
  time: Timer,
  run: Footprints,
  walk: PersonStanding,
  home: Scan,
  wallet: Wallet,
  plus: Plus,
  minus: Minus,
}
export const sites = { mix: 'Plan de lucru', bake: 'Cuptor', serve: 'Tejghea' }
export const verbs = { mix: 'Frământă', bake: 'Coace', serve: 'Servește' }
export const pages = {
  ...sites,
  storage: 'Depozit',
  crew: 'Echipă',
  finance: 'Afacere',
  atelier: 'Atelier',
  orders: 'Comenzi',
  prices: 'Prețuri',
  settings: 'Pauză',
  help: 'Cum joci',
  restart: 'Partidă nouă',
}
export type Page = keyof typeof pages
export function icon(node: IconNode) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
    node
      .map(
        ([tag, a]) =>
          '<' +
          tag +
          ' ' +
          Object.entries(a)
            .map(([k, v]) => k + '="' + v + '"')
            .join(' ') +
          '/>',
      )
      .join('') +
    '</svg>'
  )
}
export function btn(act: string, label: string, cls = '', aria = '', disabled = false) {
  return (
    '<button data-act="' +
    act +
    '" class="' +
    cls +
    '" ' +
    (aria ? 'title="' + aria + '" aria-label="' + aria + '"' : '') +
    (disabled ? ' disabled' : '') +
    '>' +
    label +
    '</button>'
  )
}
export const pastry = (i: number) =>
  '<i class="food" style="background-position:' +
  (i % 3) * 50 +
  '% ' +
  Math.floor(i / 3) * 100 +
  '%"></i>'
export const money = (n: number) =>
  (n || 0).toLocaleString('ro-RO') + (Math.abs(n) === 1 ? ' leu' : ' lei')
export const duration = (s: number) =>
  Math.floor(Math.ceil(s) / 60) + ':' + ('0' + (Math.ceil(s) % 60)).slice(-2)
const amounts = (pack: number[]) =>
  pack
    .map((n, i) => (n ? n + ' ' + ingredients[i].toLowerCase() : ''))
    .filter(Boolean)
    .join(' · ')
const roles: Record<Role, string> = {
  baker: 'Brutar',
  clerk: 'Casier',
  all: 'Polivalent',
  repeat: 'Demonstrație',
}
const row = (name: string, info: string, controls: string, image = '') =>
  `<section>${image}<div class="grow"><b>${name}</b><small>${info}</small></div>${controls}</section>`
const jobs = (list: Job[]) =>
  list.map((j) => verbs[j.action] + ' · ' + products[j.product].name).join('<br>') ||
  'Înregistrează o operație în atelier.'
const panelLink = (key: Page) => btn(key, pages[key] + icon(ChevronRight), 'light')
const stations = Object.keys(sites) as Action[]
const suggestion = (g: Game, i: number) =>
  g.stock[i] && g.customers.some((c) => c.product === i) ? 'serve' : g.dough[i] ? 'bake' : 'mix'
export interface Settings {
  low: boolean
  sound: boolean
  speed: number
  saved: boolean
}
export function content(page: Page, g: Game, prefs: Settings) {
  const contract = g.contract
  const productRows = (action?: Action) =>
    products
      .map(({ name, recipe }, i) => {
        const a = action ?? suggestion(g, i)
        const status = canWork(g, { action: a, product: i })
        return row(
          name,
          (a === 'mix' ? amounts(recipe) + '<br>' : '') +
            `Aluat ${g.dough[i]} · Copt ${g.stock[i]} · ${money(g.prices[i])}`,
          btn('job:' + a + ':' + i, verbs[a], status.ok ? 'solid' : 'light', verbs[a] + ' · ' + name),
          pastry(i),
        )
      })
      .join('')
  const offer =
    `<h3>Contract de livrare</h3><article>` +
    row(
      contract.qty + ' × ' + products[contract.product].name,
      money(contract.reward) +
        ' · ' +
        (contract.accepted ? 'De livrat în ' : 'Oferta expiră în ') +
        duration(contract.left) +
        '<br>În stoc · ' +
        g.stock[contract.product],
      btn(
        contract.accepted ? 'deliver' : 'accept',
        contract.accepted ? 'Livrează' : 'Acceptă',
        'solid',
      ),
      pastry(contract.product),
    ) +
    '</article>'
  let body = ''
  switch (page) {
    case 'atelier':
    case 'mix':
    case 'bake':
    case 'serve':
      body =
        '<div class="bar">' +
        stations
          .map((a) => btn(a, icon(symbols[a]) + sites[a], page === a ? 'solid' : 'light'))
          .join('') +
        '</div>'
      body +=
        '<p>' +
        {
          atelier: 'Alege un produs sau un post pentru a lucra la o anumită etapă.',
          mix: 'Alege rețeta. Ingredientele se consumă când începi frământarea.',
          bake: 'Pregătește aluat la masa de lucru. Fiecare coacere costă 1 leu.',
          serve: 'Servește din stocul copt. Prețul se fixează la sosirea clientului.',
        }[page] +
        '</p>'
      body +=
        productRows(page === 'atelier' ? undefined : page) +
        '<div class="bar">' +
        panelLink('orders') +
        panelLink('storage') +
        panelLink('prices') +
        '</div>'
      break
    case 'orders':
      body = '<p>Clienții pleacă dacă timpul de așteptare expiră.</p>'
      body +=
        g.customers
          .map((c) => {
            const i = c.product,
              a = suggestion(g, i)
            return row(
              products[i].name,
              money(c.price) +
                ' · ' +
                duration(c.patience) +
                ' rămase<progress value="' +
                c.patience +
                '" max="' +
                c.maxPatience +
                '"></progress>',
              g.tasks.some((t) => t?.customer === c.id)
                ? 'În servire'
                : btn('job:' + a + ':' + i, verbs[a], 'solid'),
              pastry(i),
            )
          })
          .join('') ||
        '<article>Urmează un client în aproximativ ' +
          duration(g.nextArrival - g.time) +
          '.</article>'
      body += offer + '<div class="bar">' + panelLink('atelier') + panelLink('prices') + '</div>'
      break
    case 'storage':
      body =
        '<div class="inventory">' +
        ingredients
          .map((s, i) => '<div>' + s + '<strong>' + g.ingredients[i] + '</strong></div>')
          .join('') +
        '</div>'
      body +=
        '<h3>Furnizori</h3>' +
        suppliers
          .map((s, i) =>
            row(
              s.name,
              amounts(s.pack),
              btn('buy:' + i, money(s.cost), 'solid', 'Cumpără · ' + s.name),
            ),
          )
          .join('')
      body +=
        '<p>Livrare imediată. Când mai ai sub două măsuri de făină, moara acceptă și plata pe credit.</p><h3>În producție</h3>'
      body +=
        products
          .map(({ name }, i) =>
            row(
              name,
              'Aluat · ' + g.dough[i] + ' &nbsp; Copt · ' + g.stock[i],
              money(g.prices[i]),
              pastry(i),
            ),
          )
          .join('') +
        '<div class="bar">' +
        panelLink('atelier') +
        panelLink('prices') +
        '</div>'
      break
    case 'prices':
      body =
        '<p>Clienții noi compară prețul cu bugetul lor. Cei care au comandat deja păstrează prețul inițial.</p>'
      body += products
        .map((p, i) =>
          row(
            p.name,
            'Preț de bază · ' + money(p.price),
            '<div class="steps">' +
              btn(
                'price:' + i + ':-1',
                icon(Minus),
                'light',
                'Scade prețul · ' + p.name,
                g.prices[i] <= 1,
              ) +
              money(g.prices[i]) +
              btn(
                'price:' + i + ':1',
                icon(Plus),
                'light',
                'Crește prețul · ' + p.name,
                g.prices[i] >= 50,
              ) +
              '</div>',
            pastry(i),
          ),
        )
        .join('')
      break
    case 'crew':
      body =
        '<p>Brutarul produce, casierul servește. Un angajat polivalent face ambele lucruri, în funcție de cerere.</p>'
      g.workers.forEach((w, i) => {
        if (!i) return
        const task = g.tasks[i]
        body +=
          '<article>' +
          row(
            w.name + ' · ' + roles[w.role],
            money(w.wage) +
              '/zi · Abilitate ' +
              w.skill +
              '/10' +
              (task ? '<br>' + verbs[task.action] + ' · ' + products[task.product].name : ''),
            w.hired
              ? btn('dismiss:' + i, 'Renunță', 'text')
              : btn('hire:' + i, 'Angajează · ' + money(hireCost), 'solid'),
          )
        if (w.hired)
          body +=
            '<div class="bar">' +
            (Object.keys(roles) as Role[])
              .filter((r) => r !== 'repeat' || w.routine.length)
              .map((r) => btn('role:' + i + ':' + r, roles[r], w.role === r ? 'solid' : 'light'))
              .join('') +
            '</div>' +
            (w.role === 'repeat'
              ? '<p>Următorul pas · ' + (w.cursor + 1) + '<br>' + jobs(w.routine) + '</p>'
              : '') +
            btn(
              'train:' + i,
              'Transmite demonstrația',
              'light wide',
              'Transmite demonstrația · ' + w.name,
              !g.demo.length,
            )
        body += '</article>'
      })
      body +=
        '<h3>Demonstrația ta · ' +
        g.demo.length +
        '/6</h3><p>' +
        jobs(g.demo) +
        '</p><p>Se păstrează ultimele șase operații încheiate. Angajatul repetă copia primită și așteaptă dacă îi lipsește un ingredient sau un client.</p>' +
        btn('clear', 'Începe o demonstrație nouă', 'light wide')
      break
    case 'finance': {
      const b = g.ledger
      body = row(
        rank(g) + ' · Nivel ' + g.workers[0].skill,
        g.sold +
          (g.sold === 1 ? ' produs vândut' : ' produse vândute') +
          ' · ' +
          g.lost +
          (g.lost === 1 ? ' client pierdut' : ' clienți pierduți'),
        panelLink('prices'),
      )
      const book = [
        ['Încasări', b.revenue],
        ['Materii prime', -b.materials],
        ['Personal', -b.wages],
        ['Chirie', -b.rent],
        ['Utilități', -b.utilities],
        ['Profit net', profit(g)],
        ['Investiții', -b.investment],
      ] as const
      body +=
        '<article>' +
        book.map(([k, v]) => '<div class="sum">' + k + '<b>' + money(v) + '</b></div>').join('') +
        '</article>' +
        offer
      body +=
        '<h3>Modernizări</h3>' +
        stations
          .map((a) =>
            row(
              sites[a],
              'Nivel ' + g.level[a] + '/3 · +22% viteză pe nivel',
              upgradeCost(g, a)
                ? btn('upgrade:' + a, money(upgradeCost(g, a)), 'light', 'Modernizează · ' + sites[a])
                : 'Maxim',
              icon(symbols[a]),
            ),
          )
          .join('')
      body += row(
        'Spațiul brutăriei',
        g.owned
          ? 'Nu mai plătești chirie.'
          : 'Angajează cel puțin o persoană. Economisești 18 lei pe zi.',
        g.owned ? 'Cumpărat' : btn('own', 'Cumpără · ' + money(ownershipCost), 'solid'),
      )
      break
    }
    case 'settings':
      body =
        '<article>' +
        row(
          'Grafică',
          'Țintă de afișare',
          btn('profile', prefs.low ? '30 FPS · Eco' : '60 FPS · Înalt', 'light'),
        ) +
        row(
          'Sunet',
          'Operații și încasări',
          btn('sound', prefs.sound ? 'Pornit' : 'Oprit', 'light'),
        ) +
        row(
          'Viteză',
          'O zi durează ' + dayLength / prefs.speed + ' s',
          btn('speed', prefs.speed + '×', 'light'),
        ) +
        '</article>'
      body +=
        '<p>' +
        (prefs.saved
          ? 'Progres salvat local pe acest dispozitiv.'
          : 'Salvarea locală nu este disponibilă.') +
        '</p>' +
        btn('close', icon(Play) + 'Continuă', 'solid wide') +
        '<div class="bar">' +
        panelLink('help') +
        panelLink('restart') +
        '</div>'
      break
    case 'restart':
      body =
        '<p>Dacă începi de la zero, pierzi progresul local din Miez V3.</p>' +
        btn('settings', 'Păstrează partida', 'solid wide') +
        btn('erase', 'Șterge partida V3 și reîncepe', 'text wide')
      break
    case 'help':
      body =
        '<h3>Prima comandă</h3><p>Apasă Frământă și așteaptă ca brutarul să termine. Apasă apoi Coace și Servește. Atinge imaginea produsului ca să vezi toate comenzile.</p><h3>Mișcare</h3><p>Atinge podeaua pentru a merge. Trage pentru a roti camera și apropie sau depărtează două degete pentru zoom. Butonul cu urme comută alergarea. Din Cartier revii prin butonul Brutărie.</p><h3>Din brutar, proprietar</h3><p>Comandă materii prime în Depozit. Transmite unei persoane angajate ce ai făcut sau alege un rol automat. În Afacere poți ajusta prețurile, livra loturi și cumpăra spațiul.</p><p>Timpul se oprește cât timp consulți un meniu. O zi economică durează trei minute la viteza normală.</p>' +
        btn('close', 'Începe lucrul', 'solid wide')
  }
  return `<div class="sheethead">${btn('back', icon(ArrowLeft), 'text', 'Înapoi')}<h2 id="heading">${pages[page]}</h2><small>${money(g.cash)}</small>${btn('close', icon(X), 'light', 'Închide')}</div><div class="body">${body}</div>`
}
