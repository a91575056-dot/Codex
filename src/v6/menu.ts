import {marketToday, marketDay, delivery, venues, contestOffer, contestScore, changeCost, cooperativePrices, cooperativeCost, entryCost, outletOpen, flowerShopPrice} from './market'
const units=['produse','cafele','buchete'] as const
import { flowerPrice, milestones, cargo } from './enterprise'
import { shopBounds } from './nav'
import { Flower2, Warehouse } from 'lucide'
import {
  Coffee,
  Armchair,
  Trees,
  Moon,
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
  patrons,
  targetFor,
  type Patron,
  type Shift,
  type Furniture,
  shiftLabels,
  furnitureCosts,
  campaignCost,
  baristaWage,
  beansCost,
  cafeBuy,
  cafeLease,
  cafeRent,
  rival,
  expressReward,
  renovationCost,
  onDuty,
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

import { finishes } from './living'
export const symbols = {
  flora: Flower2,
  logistics: Warehouse,
  cafe: Coffee,
  coffee: Coffee,
  showroom: Armchair,
  decor: Armchair,
  map: MapPinned,
  park: Trees,
  moon: Moon,
  close: X,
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
  market:'Cerere',
  bank: 'Bancă',
  lessons: 'Programe',
  look: 'Personaj',
  flora: 'Flora',
  logistics: 'Marfă',
  goals: 'Parteneri',
  map: 'Cartier',
  coffee: 'Zori',
  decor: 'Forma',
  surrender: 'Închidere',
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
  profile: import('./quality').Profile
  lang: 'ro' | 'en'
  place: string
  stick: boolean
  look: number
  apron: number
  sound: boolean
  speed: number
  saved: boolean
  guide: boolean
  fps: boolean
  finish: number
  slot: number
  atCafe: boolean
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
    '</article>' +
    (contract.accepted
      ? contract.express
        ? '<p>Livrare expres · −10 reputație la întârziere.</p>'
        : ''
      : row(
          'Livrare expres · ' + money(expressReward(contract.reward)),
          '90 s · +35% la livrare, −10 reputație dacă întârzii.',
          btn('express', 'Expres', 'light'),
        ))
  const cafe = g.cafe,
    rivalShop = rival(g)
  const base=[suppliers[2].cost,beansCost,25]
  const auto = row(
    'Reaprovizionare',
    'Sub 2 măsuri se comandă pachetul mixt sau 10 doze, în limita banilor disponibili. Flora comandă 12 flori când un soi scade sub 3.<br>Livrări automate · '+venues.map((name,i)=>name+' '+money(delivery(g,i,base[i]))).join(' · '),
    btn('autoSupply', g.autoSupply ? 'Activă' : 'Oprită', g.autoSupply ? 'solid' : 'light'),
  )
  const prices = (prefix: string, n: number, min: number, max: number) =>
    '<div class="steps">' +
    btn(prefix + ':-1', icon(Minus), 'light', 'Scade suma', n <= min) +
    money(n) +
    btn(prefix + ':1', icon(Plus), 'light', 'Crește suma', n >= max) +
    '</div>'
  let body = ''
  switch (page) {
    case 'market':{
      const m=g.market,today=marketToday(g),tomorrow=marketToday(g,1)
      body='<div class="shopcard bank"><small>ZIUA '+(marketDay(g)+1)+' · CERERE</small><strong>'+today.label+'</strong>Mâine · '+tomorrow.label+'</div><article><div class="sum">Afacere<b>Azi · Mâine</b></div>'+
      venues.map((v,i)=>'<div class="sum">'+v+'<b>'+today.demand[i]+'% &nbsp; · &nbsp; '+tomorrow.demand[i]+'%</b></div>').join('')+
      '</article><p>100% este ritmul obișnuit al comenzilor. Prețul și reputația decid câte vinzi.</p>'+
      row('Concurență · '+rivalShop.name,products[rivalShop.product].name+' · '+money(rivalShop.price),panelLink('prices'))
      const c=m.contest
      body+='<h3>Standul de mâine</h3>'
      if(!c){
        body+='<p>Alege un stand pentru următoarea zi întreagă. Plătești '+money(entryCost)+' acum. Dacă nu atingi ținta, pierzi taxa. Încasările rămân ale tale.</p>'
        venues.forEach((v,i)=>{
          if(!outletOpen(g,i))return
          const offer=contestOffer(g,i)
          body+=row(v+' · '+tomorrow.demand[i]+'%',offer.target+' '+units[i]+' · +'+money(offer.reward),btn('biz:contest:'+i,'Rezervă','solid','Rezervă · '+v,g.cash<entryCost))
        })
      }else{
        const active=marketDay(g)===c.day
        body+=row(venues[c.venue]+' · '+(active?'În curs':'Rezervat'),contestScore(g)+' / '+c.target+' '+units[c.venue]+' · +'+money(c.reward)+'<br>'+(active?'Timp rămas':'Începe în')+' · '+duration((active?c.day+1:c.day)*dayLength-g.time),panelLink((['atelier','coffee','flora'] as const)[c.venue]))
      }
      if(m.last)body+=row('Ultimul rezultat · '+venues[m.last.venue],m.last.score+' / '+m.last.target+' · '+(m.last.paid?'+'+money(m.last.paid):'Țintă ratată'),m.wins+' ✓ / '+m.misses+' ×')
      body+='<h3>Cooperativa</h3><p>O singură rută la preț redus. Rezervarea costă '+money(cooperativeCost)+', iar mutarea costă '+money(changeCost)+'. Reducerea se aplică numai livrărilor automate.</p>'
      const cost=m.supplier<0?cooperativeCost:changeCost
      venues.forEach((v,i)=>{
        const current=delivery(g,i,base[i]),saved=current-cooperativePrices[i]
        body+=row(v+' · '+money(current),!saved?'Rută activă':money(cooperativePrices[i])+' · '+Math.ceil(cost/saved)+' livrări până la amortizare',!saved?'✓':btn('biz:coop:'+i,m.supplier===-1?'Rezervă':'Mută','light','Rută · '+v,!outletOpen(g,i)||g.cash<cost))
      })
      body+=auto
      break
    }
    case 'goals': {
      const p = g.plan
      body =
        '<p>Alege un partener pentru următoarele șapte zile din joc. Se numără produsele vândute la tejghea, loturile livrate și cafelele servite după semnare. Bonusul se plătește la termen. Dacă ratezi ținta, păstrezi încasările.</p>'
      if (p) {
        const t = targetFor(p.patron, g.honors - Number(p.won))
        const units = p.left ? g.sold - p.bread : p.bread,
          cups = p.left ? g.cafe.sold - p.cups : p.cups
        body +=
          '<div class="shopcard studio"><small>' +
          (p.left
            ? 'TIMP RĂMAS · ' + duration(p.left)
            : p.won
              ? 'FINALIZAT · +' + money(t.bonus)
              : 'TERMEN DEPĂȘIT') +
          '</small><strong>' +
          t.name +
          '</strong>Produse ' +
          units +
          ' / ' +
          t.bread +
          ' · Cafele ' +
          cups +
          ' / ' +
          t.cups +
          '</div>'
      }
      body += '<h3>Parteneriate reușite · ' + g.honors + '</h3>'
      if (!p?.left)
        body += (Object.keys(patrons) as Patron[])
          .map((key) => {
            const goal = targetFor(key, g.honors)
            return row(
              goal.name,
              [
                goal.bread ? goal.bread + ' produse' : '',
                goal.cups ? goal.cups + ' cafele' : '',
                'Bonus ' + money(goal.bonus),
              ]
                .filter(Boolean)
                .join(' · '),
              btn('sponsor:' + key, 'Semnează', 'solid'),
            )
          })
          .join('')
      body +=
        '<p>După fiecare reușită, țintele și bonusurile cresc cu 10% din valoarea inițială, până la +50%.</p>'
      break
    }
    case 'bank': {
      const a = g.plus
      body =
        '<div class="shopcard bank"><small>MIEZ &nbsp; / &nbsp; CONT CURENT</small><strong>' +
        money(a.balance) +
        '</strong>Credit · ' +
        money(a.debt) +
        ' / 400 lei</div><p>Dobândă zilnică de 3% din soldul creditului, rotunjită în sus. Următoarea plată · ' +
        money(Math.ceil(a.debt * 0.03)) +
        '</p>'
      for (const [key, name] of [
        ['deposit', 'Depune'],
        ['withdraw', 'Retrage'],
        ['borrow', 'Credit'],
        ['repay', 'Rambursează'],
      ]) {
        body +=
          '<article><b>' +
          name +
          '</b><div class="bar">' +
          [10, 50, 100].map((n) => btn('biz:' + key + ':' + n, money(n), 'light')).join('') +
          '</div></article>'
      }
      break
    }
    case 'flora': {
      const f = g.plus.flora,
        blooms = ['🌹', '🌻', '🌷']
      body =
        '<div class="shopcard floral"><small>FLORA &nbsp; / &nbsp; BOTANICA</small><strong>' +
        (!f.status ? 'Deschide florăria' : money(f.income - f.cost)) +
        '</strong>' +
        (!f.status
          ? 'Primești 15 flori la deschidere.'
          : f.sold + ' buchete · ' + f.lost + ' ratate · ' + f.waste + ' flori pierdute') +
        '</div>'
      if (!f.status)
        body += row('Închiriază', '14 lei / zi', btn('biz:leaseFlora', '75 lei', 'solid'))
      if (f.status) {
        if (f.delay)
          body += row('Următoarea comandă', duration(f.delay / 10), btn('close', 'Continuă', 'solid'))
        else if (prefs.place === 'flora') {
          body +=
            '<article class="bench"><small>Comandă · ' +
            duration(f.left) +
            ' · ' +
            money(flowerPrice(g)) +
            '</small><div>' +
            f.order.map((i) => blooms[i]).join(' ') +
            '</div><div>' +
            f.order.map((_, j) => blooms[f.draft[j]] || '﹍').join(' ') +
            '</div><div class="bar">' +
            blooms
              .map((v, i) =>
                btn(
                  'biz:stem:' + i,
                  v + ' ' + (f.stock[i] - f.draft.filter((j) => i === j).length),
                  'light',
                ),
              )
              .join('') +
            '</div><div class="bar">' +
            btn('biz:undo', 'Anulează', 'light', '', !f.draft.length) +
            btn('biz:tie', 'Leagă buchetul', 'solid', '', f.draft.length !== f.order.length) +
            '</div></article><p>Alege florile în ordinea cerută. Timpul stă pe loc în meniu. Florarul așteaptă când ai un buchet în lucru.</p>'
        } else
          body += row(
            'Comandă · ' + f.order.map((i) => blooms[i]).join(' '),
            duration(f.left),
            btn('florist', 'Vizitează', 'solid'),
          )
        body +=
          row(
            'Stoc · ' + f.stock.join(' / '),
            'Cumpără 4 din fiecare soi',
            btn('biz:flowers', '25 lei', 'light'),
          ) +
          row(
            'Florar',
            '32 lei / zi · ' + Math.max(9, 22 - 0.3 * f.sold).toFixed(1) + ' s / buchet',
            btn('biz:florist', f.staff ? 'Concediază' : 'Angajează', 'light'),
          ) +
          row(
            'Vitrină frigorifică',
            'Pierzi 25% din stoc ' + (f.cool ? 'la 3 zile' : 'zilnic') + ' · 3 lei / zi cu răcire',
            f.cool ? '✓' : btn('biz:cooler', '85 lei', 'light'),
          ) +
          panelLink('logistics')
      }
      if (f.status !== 2)
        body += row('Cumpără spațiul', 'Fără chirie', btn('biz:buyFlora', money(flowerShopPrice), 'light'))
      break
    }
    case 'logistics': {
      const a = g.plus,
        names = ['Miez', 'Zori', 'Flora'],
        routes = ['entry', 'cafe', 'florist']
      body =
        '<div class="shopcard bank"><small>DOCK 9 &nbsp; / &nbsp; INVENTAR</small><strong>' +
        a.bag.length +
        ' / ' +
        (a.cart ? 3 : 1) +
        ' colete</strong>' +
        (a.bag.map((i) => names[i]).join(' · ') || 'Fără marfă') +
        '</div>'
      if (prefs.place !== 'depot')
        body += row('Depozit en-gros', 'Ridică marfa personal.', btn('depot', 'Vizitează', 'solid'))
      else
        names.forEach(
          (name, i) =>
            (body += row(
              name,
              ['Ingrediente · 24 / 16 / 12 / 10', '10 doze', '12 flori'][i],
              btn(
                'biz:pickup:' + i,
                money([38, 13, 16][i]),
                'solid',
                '',
                a.bag.length >= (a.cart ? 3 : 1),
              ),
            )),
        )
      for (const i of new Set(a.bag))
        body += row(
          names[i],
          '× ' + a.bag.filter((j) => j === i).length,
          prefs.place === cargo[i]
            ? btn('biz:unload:' + i, 'Descarcă', 'solid')
            : btn(routes[i], 'Transportă', 'light'),
        )
      if (!a.cart)
        body += row('Cărucior', 'Capacitate · 3 colete', btn('biz:cart', '60 lei', 'light'))
      break
    }
    case 'lessons':
      body =
        '<p>Salvează până la șase operații din atelier. Alege un coleg liber pentru a repeta programul.</p>' +
        g.plus.lessons
          .map(
            (list, i) =>
              '<article>' +
              row(
                'Program ' + (i + 1),
                jobs(list),
                btn(
                  'biz:lesson:' + i,
                  list.length ? 'Înlocuiește' : 'Salvează',
                  'light',
                  '',
                  !g.demo.length,
                ),
              ) +
              '<div class="bar">' +
              g.workers
                .map((w, j) =>
                  j && w.hired
                    ? btn(
                        'biz:teach:' + i + ':' + j,
                        w.name,
                        'solid',
                        '',
                        !list.length || !!g.tasks[j],
                      )
                    : '',
                )
                .join('') +
              '</div></article>',
          )
          .join('')
      break
    case 'look':
      body =
        '<div class="looks">' +
        ['Luca', 'Mira', 'Alex', 'Sara', 'Teo', 'Iris']
          .map((n, i) => btn('lookId:' + i, n, prefs.look === i ? 'solid' : 'light'))
          .join('') +
        '</div><p>Șorț</p><div class="bar">' +
        ['214c43', '95432e', '253c60', '543125']
          .map((v, i) =>
            btn(
              'apron:' + i,
              '<i class="swatch" style="background:#' +
                v +
                '">' +
                (prefs.apron === i ? '✓' : '') +
                '</i>',
              'light',
              'Șorț ' + (i + 1),
            ),
          )
          .join('') +
        '</div>' +
        btn('close', 'Continuă', 'solid')
      break
    case 'map':
      body =
        `<div class="plan"><small>STRADA TEILOR</small>
       <div>${btn('showroom', icon(Armchair) + 'Forma')}${btn('entry', icon(Store) + 'Miez')}${btn('cafe', icon(Coffee) + 'Zori')}</div>
       ${btn('street', 'Trotuar · nr. 3', 'pavement')}
       <div class="route" aria-hidden="true"></div>
       ${btn('park', icon(Trees) + 'Promenadă', 'garden')}</div>
       <div class="bar">${btn('florist', icon(Flower2) + 'Flora', 'light')}${btn('depot', icon(Warehouse) + 'Dock 9', 'light')}${btn('plaza', 'Piață', 'light')}</div><div class="bar">${panelLink('flora')}${panelLink('logistics')}</div><p>Alege o destinație. Brutarul urmează traseul și așteaptă verdele la trecere. Trage cu degetul ca să privești în jur.</p>` +
        row(
          'Zori · cafenea',
          cafe.status === 'closed'
            ? 'Disponibilă pentru închiriere'
            : cafe.queue + ' în așteptare · ' + cafe.beans + ' doze',
          panelLink('coffee'),
          icon(Coffee),
        ) +
        row(
          'Forma · mobilier',
          'Amenajează brutăria de la distanță.',
          panelLink('decor'),
          icon(Armchair),
        ) +
        row('Miez · brutărie', g.customers.length + ' în așteptare', panelLink('orders'), icon(Store))
      break
    case 'surrender':
      body =
        '<p>Restitui spațiul Zori, eliberezi barista și pierzi comenzile și cafeaua rămasă. Investiția inițială nu se restituie.</p>' +
        btn('back', 'Păstrează cafeneaua', 'solid wide') +
        btn('endLease', 'Încheie închirierea', 'text wide')
      break
    case 'coffee': {
      const c = cafe,
        first = c.orders[0]
      body =
        '<div class="shopcard"><small>STRADA TEILOR &nbsp; / &nbsp; 05</small><strong>' +
        icon(Coffee) +
        ' Zori</strong>' +
        {
          closed: 'Spațiu liber',
          rent: 'În chirie · ' + money(cafeRent) + '/zi',
          owned: 'Proprietate',
        }[c.status] +
        '</div>'
      if (c.status === 'closed')
        body +=
          '<p>Deschizi cu 8 doze și o primă comandă. Dimineața vin mai mulți clienți. Servește personal în cafenea sau angajează un barista.</p>' +
          row(
            'Închiriază',
            money(cafeRent) + '/zi după deschidere',
            btn('leaseCafe', money(cafeLease), 'solid'),
          )
      else
        body +=
          row(
            first ? 'Cafea · ' + money(first.price) : 'Se așteaptă clienți',
            c.queue +
              ' în coadă · ' +
              c.beans +
              ' doze' +
              (first ? '<br>Mai ai ' + duration(first.expires - g.time) : ''),
            prefs.atCafe
              ? btn('brew', 'Servește', 'solid', 'Servește cafea', !first || !c.beans)
              : btn('cafe', 'Mergi la Zori', 'solid'),
          ) +
          row('Preț pe cană', 'Comenzi noi', prices('coffeePrice', c.price, 1, 30)) +
          row(
            'Cafea · 10 doze',
            'Preparare · 1 leu / cană',
            btn('beans', money(beansCost), 'light'),
          ) +
          row(
            'Barista',
            money(baristaWage) + '/zi · servire automată',
            btn('barista', c.barista ? 'Eliberează' : 'Angajează', c.barista ? 'light' : 'solid'),
          ) +
          auto
      if (c.status !== 'owned')
        body += row(
          'Cumpără spațiul',
          'Fără chirie. Taxa inițială de închiriere nu se deduce.',
          btn('buyCafe', money(cafeBuy), 'light'),
        )
      body +=
        '<h3>De la deschidere</h3>' +
        row(
          c.sold + ' servite · ' + c.lost + ' pierdute',
          'Încasări ' + money(c.revenue) + ' · costuri curente ' + money(c.cost),
          money(c.revenue - c.cost),
        )
      if (!prefs.atCafe && !first) body += btn('cafe', 'Vizitează cafeneaua', 'solid wide')
      if (c.status === 'rent') body += btn('surrender', 'Restituie spațiul', 'text wide')
      break
    }
    case 'decor': {
      const names = { plant: 'Plantă', shelf: 'Raft', table: 'Masă' },
        perks = {
          plant: '+1 leu la bugetul clienților',
          table: '+20 s răbdare la sosire',
          shelf: '+2 făină la fiecare comandă de la moară',
        }
      const cost = renovationCost(g)
      body =
        '<div class="shopcard studio"><small>FORMA &nbsp; / &nbsp; DESIGN INTERIOR</small><strong>Amenajare Miez</strong>Alege piesa și atinge planul · grilă 25 cm</div><div class="bar slots">' +
        g.furniture
          .map((v, i) =>
            btn(
              'slot:' + i,
              i + 1 + ' · ' + (v ? names[v] : 'Liber'),
              prefs.slot === i ? 'solid' : 'light',
            ),
          )
          .join('') +
        '</div>'
      if (g.furniture[prefs.slot]) {
        const p = g.plus.spots[prefs.slot]
        body +=
          '<div class="layout">' +
          shopBounds
            .filter((q) => Math.abs(q.x) < 5 && Math.abs(q.z) < 4)
            .map(
              (q) =>
                '<i style="left:' +
                (q.x + 5 - q.w / 2) * 10 +
                '%;top:' +
                (q.z + 4 - q.d / 2) * 12.5 +
                '%;width:' +
                q.w * 10 +
                '%;height:' +
                q.d * 12.5 +
                '%"></i>',
            )
            .join('') +
          g.plus.spots
            .map((v, i) =>
              g.furniture[i]
                ? '<b style="left:' +
                  (v.x + 5) * 10 +
                  '%;top:' +
                  (v.z + 4) * 12.5 +
                  '%;background:' +
                  (i === prefs.slot ? '#b7472d' : '#124b42') +
                  '">' +
                  (i + 1) +
                  '</b>'
                : '',
            )
            .join('') +
          '</div><div class="bar">' +
          ['←', '↑', '↓', '→', '↻ ' + p.r * 90 + '°']
            .map((v, i) => btn('move:' + i, v, 'light'))
            .join('') +
          '</div>'
      }
      body += (Object.keys(names) as Furniture[])
        .map((item) => {
          const current = g.furniture.indexOf(item)
          const here = current === prefs.slot
          return row(
            names[item],
            perks[item],
            btn(
              'put:' + (here ? 'none' : item),
              here
                ? 'Retrage'
                : current >= 0
                  ? 'Mută'
                  : g.stored.includes(item)
                    ? 'Amplasează'
                    : money(furnitureCosts[item]),
              here ? 'light' : 'solid',
            ),
          )
        })
        .join('')
      body +=
        '<p>Piesa înlocuită revine în magazie. O poți muta gratuit.</p><h3>Finisaje incluse</h3><div class="bar hues">' +
        finishes
          .map(({ name, color }, i) =>
            btn(
              'finish:' + i,
              '<i style="background:#' + color.toString(16).padStart(6, '0') + '"></i>' + name,
              prefs.finish === i ? 'selected' : 'light',
            ),
          )
          .join('') +
        '</div>'
      body +=
        row(
          'Renovare · ' + g.reno + '/3',
          'Pe nivel · +5% frecvență și +1 leu buget pentru vizitatorii brutăriei.',
          cost ? btn('renovate', money(cost), 'solid') : 'Maxim',
        ) + btn('entry', 'Vezi brutăria', 'light wide')
      break
    }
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
        panelLink('logistics') +
        '<div class="inventory">' +
        ingredients
          .map((s, i) => '<div>' + s + '<strong>' + g.ingredients[i] + '</strong></div>')
          .join('') +
        '</div>'
      body +=
        auto +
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
      body += row(
        'Oferta zilei · ' + rivalShop.name,
        products[rivalShop.product].name +
          ' · Dacă ceri mai mult, bugetul pentru acest produs scade cu 2 lei.',
        money(rivalShop.price),
      )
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
        panelLink('lessons') +
        '<p>Brutarul produce, casierul servește. Un angajat polivalent face ambele lucruri, în funcție de cerere. Salariul este pe zi completă și se plătește proporțional cu timpul în tură. Un salariu mai mare accelerează munca, oboseala o încetinește.</p>'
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
        if (w.hired)
          body +=
            row(
              onDuty(g, i) ? 'În tură' : 'În repaus',
              'Oboseală ' + Math.round(w.fatigue) + '% · ' + shiftLabels[w.shift],
              prices('wage:' + i, w.wage, 8, 32),
            ) +
            '<div class="bar">' +
            (Object.keys(shiftLabels) as Shift[])
              .map((sh) =>
                btn('shift:' + i + ':' + sh, shiftLabels[sh], w.shift === sh ? 'solid' : 'light'),
              )
              .join('') +
            '</div>'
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
      const active=g.market.contest
      const note=active?venues[active.venue]+' · '+contestScore(g)+' / '+active.target+' '+units[active.venue]:marketToday(g).demand.map((v,i)=>venues[i]+' '+v+'%').join(' · ')
      body+=row(marketToday(g).label,note,panelLink('market'))
      const goal = milestones(g)[g.plus.tier]
      body +=
        '<div class="bar">' +
        panelLink('bank') +
        panelLink('flora') +
        panelLink('logistics') +
        '</div>'
      if (goal)
        body += row(
          'Etapa ' + (g.plus.tier + 1) + ' / 4',
          goal.label,
          btn('biz:claim', '+ ' + money(goal.reward), 'solid', '', !goal.ready),
        )
      const book = [
        ['Dobândă', -g.plus.interest],
        ['Încasări', b.revenue],
        ['Materii prime', -b.materials],
        ['Personal', -b.wages],
        ['Chirie', -b.rent],
        ['Marketing', -b.marketing],
        ['Utilități', -b.utilities],
        ['Profit net', profit(g)],
        ['Investiții', -b.investment],
      ] as const
      body +=
        '<div class="bar">' +
        panelLink('coffee') +
        panelLink('decor') +
        panelLink('goals') +
        '</div>' +
        row(
          'Campanie locală',
          g.campaign
            ? 'Mai ai ' + duration(g.campaign)
            : 'O zi · cerere mai frecventă în ambele spații',
          btn(
            'campaign',
            g.campaign ? 'Activă' : money(campaignCost),
            'solid',
            'Promovează afacerile',
            !!g.campaign,
          ),
        ) +
        '<h3>Bilanț cumulat · toate afacerile</h3>'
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
          btn(
            'profile',
            prefs.profile === 'auto'
              ? 'Auto · 30 / 60'
              : prefs.profile === 'eco'
                ? '30 FPS · Eco'
                : '60 FPS · Înalt',
            'light',
          ),
        ) +
        row(
          'Contor FPS',
          'Cadre pe secundă · medie locală la 2 s',
          btn('meter', prefs.fps ? 'Pornit' : 'Oprit', 'light'),
        ) +
        row(
          'Limbă / Language',
          '',
          btn('lang', prefs.lang === 'ro' ? 'English' : 'Română', 'light'),
        ) +
        row('Joystick', '', btn('stick', prefs.stick ? 'Pornit' : 'Oprit', 'light')) +
        row(
          'Mod cinematic',
          'Trage pentru rotire · joystick pentru deplasare · două atingeri pentru meniu',
          btn('cinema', 'Cameră', 'light'),
        ) +
        panelLink('look') +
        row(
          'Sunet',
          'Ambianță și operații',
          btn('sound', prefs.sound ? 'Pornit' : 'Oprit', 'light'),
        ) +
        row(
          'Ghid interactiv',
          'Primele vânzări și extindere',
          btn('guide', prefs.guide ? 'Pornit' : 'Oprit', 'light'),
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
        '<p>Dacă începi de la zero, pierzi progresul local din Miez V6.</p>' +
        btn('settings', 'Păstrează partida', 'solid wide') +
        btn('erase', 'Șterge partida V6 și reîncepe', 'text wide')
      break
    case 'help':
      body =
        '<h3>Prima comandă</h3><p>Apasă Frământă și așteaptă ca brutarul să termine. Apasă apoi Coace și Servește. Atinge imaginea produsului ca să vezi toate comenzile.</p><h3>Mișcare</h3><p>Atinge podeaua pentru a merge. Trage pentru a roti camera și apropie sau depărtează două degete pentru zoom. Butonul cu urme comută alergarea. Din Cartier alegi Miez ca să revii. Vizitează Zori pentru servire manuală sau intră în Forma ca să alegi mobilier. Pe stradă, așteaptă verdele la trecere.</p><h3>Din brutar, proprietar</h3><p>Comandă materii prime în Depozit. Transmite unei persoane angajate ce ai făcut sau alege un rol automat. În Afacere poți ajusta prețurile, livra loturi și cumpăra spațiul.</p><p>Timpul se oprește cât timp consulți un meniu. O zi economică durează trei minute la viteza normală.</p>' +
        btn('close', 'Începe lucrul', 'solid wide')
  }
  return `<div class="sheethead">${btn('back', icon(ArrowLeft), 'text', 'Înapoi')}<h2 id="heading">${pages[page]}</h2><small>${money(g.cash)}</small>${btn('close', icon(X), 'light', 'Închide')}</div><div class="body">${body}</div>`
}
