import { Budget } from './quality'
import { translate, localize } from './locale'
const budget = new Budget()
import './style.css'
import { Ambience } from './ambience'
import { Vector3 } from 'three'
import { destinations, roomAt } from './shops'
import type { Shift, Furniture, Patron } from './business'
const ambience = new Ambience()
import { play, setAudio } from '../audio'
import { type Action, type Job, type Role, products, dayLength, nextJob, rank } from './business'
import { Session } from './session'
import { World, markers } from './world'
import {
  btn,
  content,
  icon,
  symbols,
  verbs,
  pastry,
  money,
  pages,
  type Page,
  type Settings,
} from './menu'

const el = (id: string) => document.querySelector<HTMLElement>(id)!
const modal = document.querySelector('dialog')!
const key = 'miez-v6'
const prefs: Settings = {
  profile: 'auto',
  place: 'bakery',
  lang: 'ro',
  stick: false,
  look: 0,
  apron: 0,
  sound: true,
  speed: 1,
  saved: false,
  guide: true,
  fps: false,
  finish: 0,
  slot: 0,
  atCafe: false,
}
const home = { x: 0.35, z: -0.08 },
  street = { x: 2.55, z: 6.42 }
const read = (name: string) => {
  try {
    return localStorage.getItem(name)
  } catch {
    return null
  }
}
const pict = (key: keyof typeof symbols) => icon(symbols[key])
const tool = (name: keyof typeof symbols, title: string, act: string = name) =>
  btn(act, pict(name), 'tool', title)
const top = el('header'),
  dock = el('nav'),
  side = el('aside'),
  cta = el('#cta') as HTMLButtonElement,
  order = el('#order')
let stack: Page[] = []
let sim: Session,
  world: World,
  last = 0,
  until = 0,
  saveAt = 0,
  saveSoon = true,
  lastOrder = '',
  lastDock = '',
  next: Job | null = null
let toastTimer = 0
function toast(label: string) {
  window.clearTimeout(toastTimer)
  const note = el(modal.open ? 'dialog .note' : '#toast')
  note.textContent = translate(label, prefs.lang)
  note.hidden = false
  toastTimer = window.setTimeout(() => {
    note.textContent = ''
  }, 2400)
}
function save() {
  try {
    localStorage.setItem(key, sim.save())
    localStorage.setItem(key + '-prefs', JSON.stringify(prefs))
    prefs.saved = true
  } catch {
    prefs.saved = false
  }
  saveSoon = false
}
function shell() {
  top.innerHTML = `<div class="brand panel">${btn('help', pict('mix') + '<b>MIEZ</b>', 'logo', 'Cum joci')}<span id="sun"></span><div id="day"></div>${btn('speed', prefs.speed + '×', 'speed', 'Schimbă viteza')}</div>
 <div class="funds panel">${btn('finance', pict('wallet') + '<strong id="cash"></strong>', 'cash', 'Bilanțul afacerii')}${btn('orders', pict('star') + '<strong id="rep"></strong>', 'rep', 'Reputație și comenzi')}</div>${tool('settings', 'Pauză și opțiuni')}`
  side.innerHTML =
    tool('home', 'Recentrează camera') +
    tool('plus', 'Apropie camera') +
    tool('minus', 'Depărtează camera') +
    tool(sim.run ? 'run' : 'walk', sim.run ? 'Mergi' : 'Aleargă', 'run') +
    tool(prefs.sound ? 'sound' : 'mute', 'Comută sunetul', 'sound')
  side.querySelector('[data-act=run]')!.classList.toggle('active', sim.run)
  localize(top, prefs.lang)
  localize(side, prefs.lang)
  el('#joystick').hidden = !(world.cinematic || prefs.stick)
  lastDock = ''
}
const points = Object.keys(markers) as (keyof typeof markers)[]
const pins = points.map((a) => {
  const label =
    a === 'cafe'
      ? 'Cafenea · Zori'
      : a === 'showroom'
        ? 'Mobilier · Forma'
        : a === 'entry'
          ? 'Înapoi la brutărie'
          : pages[a]
  el('#pins').insertAdjacentHTML('beforeend', btn(a, pict(a), 'pin', label))
  return el('#pins [data-act="' + a + '"]')
})
function setText(node: HTMLElement, value: string) {
  value = translate(value, prefs.lang)
  if (node.textContent !== value) node.textContent = value
}
function hud() {
  const g = sim.g
  const day = Math.floor(g.time / dayLength) + 1
  const min = (360 + Math.floor(((g.time % dayLength) / dayLength) * 1440)) % 1440
  setText(
    el('#day'),
    'Ziua ' +
      day +
      ' · ' +
      ('0' + Math.floor(min / 60)).slice(-2) +
      ':' +
      ('0' + (min % 60)).slice(-2),
  )
  setText(el('#cash'), money(g.cash))
  setText(el('#rep'), String(g.reputation))
  const sky = world.night > 0.5 ? 'moon' : 'sun'
  if (el('#sun').dataset.sky !== sky) {
    el('#sun').innerHTML = pict(sky)
    el('#sun').dataset.sky = sky
  }
  if (!lastDock) {
    dock.innerHTML = (['atelier', 'storage', 'crew', 'finance', 'map'] as const)
      .map((a) => btn(a, pict(a) + pages[a]))
      .join('')
    localize(dock, prefs.lang)
    lastDock = 'map'
  }
  guide()
  const task = g.tasks[0],
    walk = sim.player.job
  next = nextJob(g, 0)
  const job = task ?? walk ?? next
  const c = job ? g.customers.find((q) => q.product === job.product) : g.customers[0]
  const id = job?.product ?? c?.product ?? g.contract.product
  let label = c
    ? 'Comandă · ' + money(c.price)
    : job && g.contract.accepted
      ? 'Contract · ' + money(g.contract.reward)
      : job
        ? 'În lucru'
        : g.customers.length
          ? 'În așteptare'
          : rank(g) + ' · ' + g.sold + (g.sold === 1 ? ' vândut' : ' vândute')
  let title = job || c ? products[id].name : sim.outside ? 'Strada Teilor' : 'Brutăria Miez'
  const area =
    world.room === 'flora'
      ? 'flora'
      : world.room === 'depot'
        ? 'logistics'
        : world.room === 'cafe'
          ? 'coffee'
          : world.room
            ? 'decor'
            : world.onStreet
              ? 'map'
              : null
  const serving = area === 'coffee' && g.cafe.queue > 0 && g.cafe.beans > 0
  if (area) {
    title = area === 'map' ? 'Strada Teilor' : area === 'coffee' ? 'Cafeneaua Zori' : 'Mobilier Forma'
    label =
      area === 'map'
        ? sim.waiting
          ? 'Așteaptă verdele'
          : sim.player.walking
            ? 'În drum'
            : 'Cartier'
        : area === 'coffee'
          ? g.cafe.status === 'closed'
            ? 'Spațiu liber'
            : g.cafe.queue + ' în coadă · ' + g.cafe.beans + ' doze'
          : 'Renovare · ' + g.reno + '/3'
  }
  if (area === 'flora') {
    title = 'Flora'
    label = g.plus.flora.status
      ? g.plus.flora.delay
        ? 'Următoarea comandă · ' + Math.ceil(g.plus.flora.delay / 10) + ' s'
        : g.plus.flora.sold + ' buchete'
      : 'Spațiu liber'
  }
  if (area === 'logistics') {
    title = 'Dock 9'
    label = g.plus.bag.length + ' / ' + (g.plus.cart ? 3 : 1) + ' colete'
  }
  order.dataset.act = area || 'orders'
  const name = label + title + id
  if (lastOrder !== name) {
    order.innerHTML =
      (area ? pict(area) : job || c ? pastry(id) : pict('orders')) +
      '<div><small>' +
      label +
      '</small><b>' +
      title +
      '</b></div><progress max="1"></progress>'
    localize(order, prefs.lang)
    lastOrder = name
  }
  const progress = order.querySelector('progress')!
  progress.hidden = !c || !!area
  if (c) {
    progress.value = c.patience / c.maxPatience
    progress.classList.toggle('warn', c.patience < 20)
  }
  cta.disabled = !!(task || walk)
  let text = walk
    ? 'În drum'
    : next
      ? verbs[next.action]
      : c && !g.tasks.some(Boolean)
        ? 'Verifică'
        : 'Comenzi'
  if (task) text = { mix: 'Frământare', bake: 'Coacere', serve: 'Servire' }[task.action]
  if (area && !walk && !task)
    text =
      area === 'map' ? 'Hartă' : area === 'decor' ? 'Amenajează' : serving ? 'Servește' : 'Cafenea'
  if (!walk && !task && (area === 'flora' || area === 'logistics'))
    text = area === 'flora' ? 'Florărie' : 'Marfă'
  const hero = el('#hero')
  hero.hidden = area !== 'map'
  if (!hero.hidden) {
    const pos = world.project(head.set(sim.player.x, 2.1, sim.player.z))
    if (pos) hero.style.transform = 'translate(' + pos.x + 'px,' + pos.y + 'px)'
    else hero.hidden = true
  }
  setText(cta, text)
  cta.style.setProperty('--progress', (task ? 100 * (1 - task.left / task.duration) : 0) + '%')
  const used: { x: number; y: number }[] = []
  const controls = side.getBoundingClientRect()
  points.forEach((a, i) => {
    const p = world.project(markers[a]),
      pin = pins[i]
    pin.hidden =
      !p ||
      g.tasks.some((t) => t?.action === a) ||
      world.overlapsFace(p) ||
      (a === 'entry' && !world.district.facade.visible) ||
      !(area === 'map'
        ? ['entry', 'cafe', 'showroom'].includes(a)
        : area
          ? a === area
          : ['mix', 'bake', 'storage', 'serve'].includes(a)) ||
      (!el('#coach').hidden &&
        p.y < el('#coach').getBoundingClientRect().bottom + 23 &&
        p.x < el('#coach').getBoundingClientRect().right + 24) ||
      p.x < 27 ||
      p.x > innerWidth - 27 ||
      p.y < 82 ||
      (p.x > controls.left - 24 && p.y > controls.top - 23 && p.y < controls.bottom + 23) ||
      p.y > innerHeight - (innerWidth < 840 && innerHeight > 500 ? 174 : 113) ||
      used.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 49)
    if (p && !pin.hidden) {
      used.push(p)
      pin.style.transform =
        'translate3d(' + Math.round(p.x - 22) + 'px,' + Math.round(p.y - 22) + 'px,0)'
      pin.classList.toggle('hot', a === job?.action)
    }
  })
}
const head = new Vector3()
let hint = ''
function guide() {
  const g = sim.g,
    coach = el('#coach'),
    speech = el('#dialogue')
  const target = sim.player.job || g.tasks[0] || nextJob(g, 0)
  let act = 'next',
    line = ''
  if (prefs.guide && !sim.outside) {
    if (g.sold === 0) {
      if (sim.player.job || g.tasks[0]) {
        line = sim.player.job
          ? 'Brutarul merge la post…'
          : 'În lucru · ' + products[g.tasks[0]!.product].name
        act = 'busy'
      } else if (target)
        line = {
          mix: '1/5 · Frământă primul aluat',
          bake: '2/5 · Coace produsul',
          serve: '3/5 · Servește clientul',
        }[target.action]
      else {
        line = 'Verifică stocul'
        act = 'storage'
      }
    } else if (!g.workers.slice(1).some((w) => w.hired) && g.cafe.status === 'closed') {
      act = 'crew'
      line = '4/5 · Angajează un coleg'
    } else if (g.cafe.status === 'closed') {
      act = 'map'
      line = '5/5 · Vizitează Zori'
    }
  }
  if (line !== hint) {
    coach.hidden = !line
    coach.innerHTML = line
      ? btn(
          act,
          pict(act === 'busy' ? 'time' : act === 'next' ? 'star' : (act as 'crew' | 'map')) + line,
          '',
          '',
          act === 'busy',
        ) + btn('guide', pict('close'), '', 'Ascunde ghidul')
      : ''
    localize(coach, prefs.lang)
    hint = line
  }
  speech.hidden = true
  if (!world.onStreet || g.time % 14 > 5.6) return
  const who = Number(g.time % 14 > 2.8),
    a = world.talkers[who]
  const pos = world.project(head.set(a.x, 2.03, a.z))
  if (!pos || pos.x < 85 || pos.x > innerWidth - 103 || pos.y < 120 || pos.y > innerHeight - 148)
    return
  const chat =
    world.night > 0.5
      ? ['Încă e deschis?', 'Uite, e lumină!']
      : g.cafe.status !== 'closed'
        ? ['Mergem la Zori?', 'Iau două cafele!']
        : ['Miroase a pâine…', 'Tocmai au scos-o!']
  speech.hidden = false
  speech.style.transform = 'translate(' + pos.x + 'px,' + pos.y + 'px) translate(-50%,-100%)'
  setText(speech, chat[who])
}
function refresh() {
  prefs.place = sim.outside ? (roomAt(sim.player) ?? 'street') : 'bakery'
  prefs.atCafe = roomAt(sim.player) === 'cafe'

  const y = el('#sheet').scrollTop
  el('#sheet').innerHTML = content(stack.at(-1)!, sim.g, prefs)
  if(stack.at(-1)==='map')el('.plan').insertAdjacentHTML('afterend',btn('course',prefs.lang==='ro'?'Poligon auto · Intră':'Driving course · Enter','solid wide'))
  localize(el('#sheet'), prefs.lang)
  el('#sheet').scrollTop = y
}
function show(page: Page, back = false) {
  if (!back && stack.at(-1) !== page) stack.push(page)
  stopStick()
  sim.paused = true
  ambience.silence()
  save()
  el('#toast').textContent = ''
  el('dialog .note').textContent = ''
  refresh()
  if (!modal.open) modal.showModal()
  el('#sheet').scrollTop = 0
}
function close() {
  modal.close()
  sim.paused = false
  resetSample()
  last = performance.now()
  until = last
  stack = []
  hud()
}
function work(job: Job) {
  close()
  sim.dispatch(job)
}
const places = {
  entry: home,
  street,
  ...destinations,
  florist: destinations.flora,
  plaza: { x: 44, z: 5.6 },
  park: { x: 3, z: 16.97 },
}
function travel(place: keyof typeof places) {
  if (modal.open) close()
  if (!sim.go(places[place]))
    toast(
      sim.g.tasks[0]
        ? 'Termină mai întâi operația în curs.'
        : 'Ești la destinație sau calea este blocată.',
    )
  else
    toast(
      {
        flora: 'Spre Flora',
        florist: 'Spre Flora',
        plaza: 'Spre piață',
        depot: 'Spre Dock 9',
        entry: 'Spre brutărie',
        street: 'Spre Strada Teilor',
        cafe: 'Spre cafeneaua Zori',
        showroom: 'Spre magazinul Forma',
        park: 'Spre promenadă',
      }[place],
    )
}
function brew() {
  if (roomAt(sim.player) !== 'cafe') return travel('cafe')
  if (sim.handle({ type: 'coffee' }).ok) {
    if (modal.open) close()
    world.pour(sim.g.time)
    play('sell')
    toast('Cafea servită')
  }
}
function action(act: string) {
  play('tap')
  const [a, b, c] = act.split(':'),
    i = Number(b)
  saveSoon = true
  if (Object.hasOwn(pages, a)) {
    show(a as Page)
    return
  }
  switch (a) {
    case 'course':
      close();sim.paused=true
      world.vehicle.enter(world.vehicle.entry)
      world.yaw=-1.15;world.pitch=.74;world.zoom=.87
      el('main').hidden=true;stick.hidden=true;panel.hidden=false
      break
    case 'leaveCar':
      if(!world.vehicle.leave())return toast('Oprește în dreptul unui loc auriu.')
      endCourse();break
    case 'abort':
      world.vehicle.reset();endCourse();break
    case 'orbit':
      world.orbitRate=world.orbitRate?0:.14;break
    case 'next':
      if (world.room === 'cafe') {
        if (sim.g.cafe.queue && sim.g.cafe.beans) brew()
        else show('coffee')
      } else if (world.room)
        show(world.room === 'flora' ? 'flora' : world.room === 'depot' ? 'logistics' : 'decor')
      else if (world.onStreet) show('map')
      else if (next) work(next)
      else show(sim.g.customers.length && !sim.g.tasks.some(Boolean) ? 'storage' : 'orders')
      break
    case 'job':
      work({ action: b as Action, product: Number(c) })
      break
    case 'close':
      close()
      break
    case 'back':
      stack.pop()
      if (stack.length) show(stack.at(-1)!, true)
      else close()
      break
    case 'home':
      world.home()
      break
    case 'plus':
      world.magnify(1.24)
      break
    case 'minus':
      world.magnify(1 / 1.24)
      break
    case 'run':
      sim.run = !sim.run
      toast(sim.run ? 'Alergare' : 'Mers')
      shell()
      break
    case 'plaza':
    case 'depot':
    case 'florist':
    case 'entry':
    case 'street':
    case 'park':
    case 'cafe':
    case 'showroom':
      travel(a)
      break
    case 'sponsor':
      sim.handle({ type: 'sponsor', patron: b as Patron })
      break
    case 'leaseCafe':
    case 'buyCafe':
    case 'beans':
    case 'barista':
    case 'campaign':
    case 'renovate':
    case 'express':
    case 'autoSupply':
      sim.handle({ type: a })
      break
    case 'endLease':
      if (sim.handle({ type: a }).ok) stack.pop()
      break
    case 'brew':
      brew()
      break
    case 'coffeePrice':
      sim.handle({ type: a, price: sim.g.cafe.price + i })
      break
    case 'shift':
      sim.handle({ type: a, worker: i, shift: c as Shift })
      break
    case 'wage':
      sim.handle({ type: a, worker: i, wage: sim.g.workers[i].wage + Number(c) })
      break
    case 'guide':
      prefs.guide = !prefs.guide
      break
    case 'finish':
      world.finish = prefs.finish = i
      world.draw(sim, 0, 0)
      break
    case 'slot':
      prefs.slot = i
      break
    case 'put':
      if (
        sim.handle({
          type: 'furniture',
          slot: prefs.slot,
          item: b === 'none' ? null : (b as Furniture),
        }).ok
      )
        world.draw(sim, 0, 0)
      break
    case 'price':
      sim.handle({ type: a, product: i, price: sim.g.prices[i] + Number(c) })
      break
    case 'role':
      sim.handle({ type: a, worker: i, role: c as Role })
      break
    case 'buy':
      sim.handle({ type: a, supplier: i })
      break
    case 'hire':
    case 'dismiss':
    case 'train':
      sim.handle({ type: a, worker: i })
      break
    case 'upgrade':
      sim.handle({ type: a, action: b as Action })
      break
    case 'own':
    case 'accept':
    case 'deliver':
    case 'clear':
      sim.handle({ type: a })
      break
    case 'speed':
      prefs.speed = prefs.speed === 1 ? 2 : 1
      shell()
      break
    case 'meter':
      prefs.fps = !prefs.fps
      break
    case 'biz':
      if (sim.handle({ type: 'enterprise', action: act.slice(4) }).ok) {
        if (['tie', 'claim', 'unload'].includes(b)) play('sell')
        if (prefs.sound && ['pickup', 'unload', 'stem', 'tie'].includes(b))
          ambience.foley(b === 'stem' || b === 'tie')
      }
      break
    case 'placeAt':
    case 'move': {
      const slot = prefs.slot,
        p = sim.g.plus.spots[slot]
      const snap = (v: number) => Math.round(v * 4) / 4
      const x = a === 'placeAt' ? i : snap(p.x + [-0.25, 0, 0, 0.25, 0][i]),
        z = a === 'placeAt' ? Number(c) : snap(p.z + [0, -0.25, 0.25, 0, 0][i])
      if (
        sim.handle({ type: 'place', slot, x, z, r: (p.r + Number(a === 'move' && i === 4)) % 4 }).ok
      )
        world.draw(sim, 0, 0)
      break
    }
    case 'lang':
      prefs.lang = prefs.lang === 'ro' ? 'en' : 'ro'
      document.documentElement.lang = prefs.lang
      hint = '!'
      lastOrder = ''
      shell()
      break
    case 'lookId':
    case 'apron':
      if (a === 'lookId') prefs.look = i
      else prefs.apron = i
      world.portrait = 10 + prefs.look * 4 + prefs.apron
      world.draw(sim, 0, 0)
      break
    case 'stick':
      prefs.stick = !prefs.stick
      shell()
      break
    case 'clean':
      film.hidden = stick.hidden = true
      break
    case 'cinema':
      if (modal.open) close()
      stopStick()
      world.orbitRate=0;world.cinematic = !world.cinematic
      film.hidden = !world.cinematic
      el('main').hidden = world.cinematic
      world.offset.set(0, 0, 0)
      el('#toast').textContent = ''
      document.body.classList.remove('vertical')
      shell()
      window.dispatchEvent(new Event('resize'))
      break
    case 'crop':
      document.body.classList.toggle('vertical')
      window.dispatchEvent(new Event('resize'))
      break
    case 'profile':
      prefs.profile = prefs.profile === 'auto' ? 'eco' : prefs.profile === 'eco' ? 'high' : 'auto'
      budget.set(prefs.profile)
      world.setBudget(budget.low, budget.scale)
      break
    case 'sound':
      prefs.sound = !prefs.sound
      setAudio(prefs.sound)
      if (!prefs.sound) ambience.silence()
      else ambience.start()
      shell()
      break
    case 'erase':
      prefs.slot = prefs.finish = world.finish = 0
      start(null)
      close()
      world.home(false)
      world.renderer.shadowMap.needsUpdate = true
      shell()
      save()
      break
  }
  if (modal.open && a !== 'back') {
    save()
    refresh()
  }
  hud()
}
function start(raw: string | null) {
  sim = Session.load(raw, world.nav)
  sim.onSignal = (event, label) => {
    saveSoon = true
    if (event === 'sale') {
      play('sell')
      toast('Vânzare · ' + label)
    }
    if (event === 'error' || event === 'notice') {
      toast(label)
      if (event === 'error') play('error')
    }
    if (event === 'mix' || event === 'bake') play(event)
    if (event === 'customer') play('wait')
  }
}
// Count actual submitted animation frames. An interval excludes paused and
// background time. The meter never uses simulation speed or the target rate.
const meter = el('#fps')
let startSample = 0,
  samples = 0
function resetSample() {
  budget.reset()
  startSample = 0
  samples = 0
  meter.hidden = !prefs.fps
  meter.textContent = '… FPS'
}
function measureFrame(t: number) {
  if (!startSample) {
    startSample = t
    return
  }
  samples++
  const elapsed = t - startSample
  if (elapsed >= 2000) {
    setText(
      meter,
      ((samples * 1000) / elapsed).toFixed(1).replace('.', ',') +
        ' FPS · ' +
        (elapsed / samples).toFixed(1) +
        ' ms · ' +
        Math.round(budget.scale * 100) +
        '%',
    )
    startSample = t
    samples = 0
  }
}
const stick = el('#joystick'),
  film = el('#film')
let padX = 0,
  padZ = 0,
  repeat = 0,
  holding = false
function stopStick() {
  if (holding && !world.cinematic && !sim.player.job && (sim.player.z <= 7.8 || sim.player.z >= 14.2))
    sim.player.path = []
  holding = false
  padX = padZ = repeat = 0
  stick.firstElementChild!.removeAttribute('style')
}
function steer(e: PointerEvent) {
  const rect = stick.getBoundingClientRect()
  const x = e.clientX - rect.left - rect.width / 2,
    z = e.clientY - rect.top - rect.height / 2,
    len = Math.max(32, Math.hypot(x, z))
  padX = x / len
  padZ = z / len
  stick.firstElementChild!.setAttribute(
    'style',
    'transform:translate(' + 32 * padX + 'px,' + 32 * padZ + 'px)',
  )
}
stick.onpointerdown = (e) => {
  stick.setPointerCapture(e.pointerId)
  holding = true
  steer(e)
}
stick.onpointermove = (e) => {
  if (stick.hasPointerCapture(e.pointerId)) steer(e)
}
stick.onlostpointercapture = stopStick
function drive(dt: number) {
  if (!holding || Math.hypot(padX, padZ) < 0.14) return
  if (world.cinematic) {
    world.moveCamera(padX * dt * 5, padZ * dt * 5)
    return
  }
  repeat -= dt
  if (repeat > 0) return
  repeat = 0.115
  const a = world.heading,
    x = padX * Math.cos(a) + padZ * Math.sin(a),
    z = padZ * Math.cos(a) - padX * Math.sin(a)
  const p = sim.player
  if (p.z > 7.8 && p.z < 14.2) return
  const cross = (p.z > 7.1 && p.z <= 7.8 && z > 0.55) || (p.z > 14.2 && p.z < 14.9 && z < -0.55)
  sim.go({ x: p.x + x * 0.68, z: cross ? (z > 0 ? 14.6 : 7.45) : p.z + z * 0.68 })
}
const panel=el('#course')
function endCourse(){sim.paused=false;panel.hidden=true;el('main').hidden=false;world.home();shell();resetSample()}
panel.querySelectorAll<HTMLElement>('[data-drive]').forEach(b=>{
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);world.vehicle.hold.add(b.dataset.drive!)}
 b.onlostpointercapture=()=>world.vehicle.hold.delete(b.dataset.drive!)
})
window.addEventListener('blur',()=>world.vehicle.hold.clear())
function draw(t: number) {
  requestAnimationFrame(draw)
  if (document.hidden || t < until - 1) return
  const delta = Math.max(0, (t - last) / 1000)
  if (!sim.paused && budget.observe(delta * 1000)) world.setBudget(budget.low, budget.scale)
  const frame = 1000 / (budget.low ? 30 : 60)
  until = Math.max(until + frame, t + frame * 0.6)
  last = t
  const elapsed = sim.paused ? 0 : delta * prefs.speed
  if(world.vehicle.active){
    const car=world.vehicle
    car.step(delta)
    world.draw(sim,Math.min(delta,.5),0)
    el('#km').textContent=Math.round(Math.abs(car.speed)*3.6)+' km/h · '+(car.blocked?'!':car.parkingIndex>=0?'P ✓':'P → 31 / 57 m')
    return
  }
  if (elapsed) {
    drive(delta)
    sim.advance(elapsed)
  }
  if (saveSoon || t > saveAt) {
    save()
    saveAt = t + 2600
  }
  if (sim.paused && modal.open) return
  ambience.update(prefs.sound, world.onStreet, world.night, sim.player.motion)
  world.draw(sim, Math.min(0.5, delta), elapsed)
  if (prefs.fps) measureFrame(t)
  if (!world.cinematic) hud()
}
async function boot() {
  world = new World(document.querySelector('canvas')!)
  try {
    const p = JSON.parse(read(key + '-prefs') || read('miez-v5-prefs') || read('miez-v4-prefs') || '{}')
    prefs.guide = p.guide !== false
    prefs.fps = p.fps === true
    if (Number.isInteger(p.finish) && p.finish >= 0 && p.finish < 4)
      prefs.finish = world.finish = p.finish
    if ([0, 1, 2].includes(p.slot)) prefs.slot = p.slot
    prefs.profile = ['auto', 'eco', 'high'].includes(p.profile) ? p.profile : p.low ? 'eco' : 'auto'
    prefs.lang = p.lang === 'en' ? 'en' : 'ro'
    document.documentElement.lang = prefs.lang
    prefs.stick = p.stick === true
    if (Number.isInteger(p.look) && p.look >= 0 && p.look < 6 && [0, 1, 2, 3].includes(p.apron)) {
      prefs.look = p.look
      prefs.apron = p.apron
      world.portrait = 10 + p.look * 4 + p.apron
    }
    prefs.sound = p.sound !== false
    prefs.speed = p.speed === 2 ? 2 : 1
  } catch {}
  setAudio(prefs.sound)
  budget.set(prefs.profile)
  world.setBudget(budget.low, budget.scale)
  await world.load()
  resetSample()
  start(read(key) ?? read('miez-v5') ?? read('miez-v4') ?? read('miez-v3'))
  document.addEventListener('pointerdown', () => {
    if (prefs.sound) ambience.start()
  })
  world.onPlace = (site) => action(site)
  world.onWalk = (p) => {
    if (sim.go(p)) {
      play('tap')
      saveSoon = true
    } else toast('Așteaptă să se elibereze brutarul.')
  }
  document.addEventListener('click', (e) => {
    const grid = (e.target as Element).closest('.layout')
    if (grid) {
      const q = grid.getBoundingClientRect()
      action(
        'placeAt:' +
          (Math.round((40 * (e.clientX - q.left)) / q.width) / 4 - 5) +
          ':' +
          (Math.round((32 * (e.clientY - q.top)) / q.height) / 4 - 4),
      )
      return
    }
    const button = (e.target as Element).closest<HTMLButtonElement>('button[data-act]')
    if (button && !button.disabled) action(button.dataset.act!)
  })
  modal.addEventListener('cancel', (e) => {
    e.preventDefault()
    close()
  })
  modal.addEventListener('click', (e) => {
    if (e.target === modal) close()
  })
  let previous = -500
  world.canvas.addEventListener('pointerup', (e) => {
    if (world.cinematic && film.hidden && e.timeStamp - previous < 420) {
      film.hidden = stick.hidden = false
    }
    previous = e.timeStamp
  })
  window.addEventListener('pagehide', save)
  document.addEventListener('visibilitychange', () => {
    save()
    ambience.silence()
    resetSample()
    last = performance.now()
    until = last
  })
  window.addEventListener('resize', () => {
    if (sim.paused) world.draw(sim, 1, 0)
  })
  document.addEventListener('keydown', (e) => {
    if (modal.open||world.vehicle.active) return
    if (e.key === 'Escape') world.cinematic ? action('cinema') : show('settings')
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
      world.rotate(e.key === 'ArrowLeft' ? -0.25 : 0.25)
  })
  world.canvas.addEventListener('webglcontextlost', () => {
    save()
    toast('Afișarea 3D s-a întrerupt. Reîncarcă pagina pentru a continua.')
  })
  world.draw(sim, 1, 0)
  shell()
  hud()
  el('main').hidden = false
  el('#load').remove()
  last = performance.now()
  requestAnimationFrame(draw)
}
boot().catch((err) => {
  console.error(err)
  el('#load p').innerHTML =
    'Scena 3D nu s-a încărcat. Verifică accesul la internet și suportul WebGL 2.<br><br><button>Reîncearcă</button>'
  el('#load button').onclick = () => location.reload()
})
