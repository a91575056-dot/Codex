import './style.css'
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
const key = 'miez-v3'
const prefs: Settings = { low: false, sound: true, speed: 1, saved: false }
const home = { x: 0.35, z: -0.08 },
  street = { x: 3, z: 6.5 }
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
  note.textContent = label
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
  top.innerHTML = `<div class="brand panel">${btn('help', pict('mix') + '<b>MIEZ</b>', 'logo', 'Cum joci')}<div id="day"></div>${btn('speed', prefs.speed + '×', 'speed', 'Schimbă viteza')}</div>
 <div class="funds panel">${btn('finance', pict('wallet') + '<strong id="cash"></strong>', 'cash', 'Bilanțul afacerii')}${btn('orders', pict('star') + '<strong id="rep"></strong>', 'rep', 'Reputație și comenzi')}</div>${tool('settings', 'Pauză și opțiuni')}`
  side.innerHTML =
    tool('home', 'Recentrează camera') +
    tool('plus', 'Apropie camera') +
    tool('minus', 'Depărtează camera') +
    tool(sim.run ? 'run' : 'walk', sim.run ? 'Mergi' : 'Aleargă', 'run') +
    tool(prefs.sound ? 'sound' : 'mute', 'Comută sunetul', 'sound')
  side.querySelector('[data-act=run]')!.classList.toggle('active', sim.run)
  lastDock = ''
}
const points = Object.keys(markers) as (keyof typeof markers)[]
const pins = points.map((a) => {
  const label = a === 'entry' ? 'Înapoi la brutărie' : pages[a]
  el('#pins').insertAdjacentHTML('beforeend', btn(a, pict(a), 'pin', label))
  return el('#pins [data-act="' + a + '"]')
})
function setText(node: HTMLElement, value: string) {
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
  const location = sim.outside ? 'entry' : 'street'
  if (location !== lastDock) {
    dock.innerHTML =
      btn('atelier', pict('atelier') + 'Atelier') +
      btn('storage', pict('storage') + 'Depozit') +
      btn('crew', pict('crew') + 'Echipă') +
      btn('finance', pict('finance') + 'Afacere') +
      btn(location, pict(location) + (sim.outside ? 'Brutărie' : 'Cartier'))
    lastDock = location
  }
  const task = g.tasks[0],
    walk = sim.player.job
  next = nextJob(g, 0)
  const job = task ?? walk ?? next
  const c = job ? g.customers.find((q) => q.product === job.product) : g.customers[0]
  const id = job?.product ?? c?.product ?? g.contract.product
  const label = c
    ? 'Comandă · ' + money(c.price)
    : job && g.contract.accepted
      ? 'Contract · ' + money(g.contract.reward)
      : job
        ? 'În lucru'
        : g.customers.length
          ? 'În așteptare'
          : rank(g) + ' · ' + g.sold + (g.sold === 1 ? ' vândut' : ' vândute')
  const title = job || c ? products[id].name : sim.outside ? 'Strada Teilor' : 'Brutăria Miez'
  const name = label + title + id
  if (lastOrder !== name) {
    order.innerHTML =
      (job || c ? pastry(id) : pict('orders')) +
      '<div><small>' +
      label +
      '</small><b>' +
      title +
      '</b></div><progress max="1"></progress>'
    lastOrder = name
  }
  const progress = order.querySelector('progress')!
  progress.hidden = !c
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
      sim.outside !== (a === 'entry') ||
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
function refresh() {
  const y = el('#sheet').scrollTop
  el('#sheet').innerHTML = content(stack.at(-1)!, sim.g, prefs)
  el('#sheet').scrollTop = y
}
function show(page: Page, back = false) {
  if (!back && stack.at(-1) !== page) stack.push(page)
  sim.paused = true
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
  last = performance.now()
  until = last
  stack = []
  hud()
}
function work(job: Job) {
  close()
  sim.dispatch(job)
}
function travel(out: boolean) {
  if (!sim.go(out ? street : home)) {
    toast('Termină mai întâi operația în curs.')
    return
  }
  toast(out ? 'Spre Strada Teilor' : 'Înapoi în brutărie')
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
    case 'next':
      if (next) work(next)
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
    case 'entry':
    case 'street':
      travel(a === 'street')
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
    case 'profile':
      prefs.low = !prefs.low
      world.setProfile(prefs.low)
      break
    case 'sound':
      prefs.sound = !prefs.sound
      setAudio(prefs.sound)
      shell()
      break
    case 'erase':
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
function draw(t: number) {
  requestAnimationFrame(draw)
  if (document.hidden || t < until - 1) return
  const delta = Math.max(0, (t - last) / 1000)
  const frame = 1000 / (prefs.low ? 30 : 60)
  until = Math.max(until + frame, t + frame * 0.6)
  last = t
  const elapsed = sim.paused ? 0 : delta * prefs.speed
  if (elapsed) sim.advance(elapsed)
  if (saveSoon || t > saveAt) {
    save()
    saveAt = t + 2600
  }
  if (sim.paused && modal.open) return
  world.draw(sim, Math.min(0.5, delta), elapsed)
  hud()
}
async function boot() {
  world = new World(document.querySelector('canvas')!)
  try {
    const p = JSON.parse(read(key + '-prefs') || '{}')
    prefs.low = p.low === true
    prefs.sound = p.sound !== false
    prefs.speed = p.speed === 2 ? 2 : 1
  } catch {}
  setAudio(prefs.sound)
  world.setProfile(prefs.low)
  await world.load()
  start(read(key))
  world.onPlace = (site) => action(site)
  world.onWalk = (p) => {
    if (sim.go(p)) {
      play('tap')
      saveSoon = true
    } else toast('Așteaptă să se elibereze brutarul.')
  }
  document.addEventListener('click', (e) => {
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
  window.addEventListener('pagehide', save)
  document.addEventListener('visibilitychange', () => {
    save()
    last = performance.now()
    until = last
  })
  window.addEventListener('resize', () => {
    if (sim.paused) world.draw(sim, 1, 0)
  })
  document.addEventListener('keydown', (e) => {
    if (modal.open) return
    if (e.key === 'Escape') show('settings')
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
