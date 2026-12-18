import '@fontsource/baloo-2/latin-800.css'
import '@fontsource/baloo-2/latin-ext-800.css'
import '@fontsource/nunito/latin-800.css'
import '@fontsource/nunito/latin-ext-800.css'
import './style.css'
import {
  start,
  next,
  turn,
  choose,
  assign,
  RECIPE,
  SHIFT_LENGTH,
  type Job,
  type Action,
  type Game,
} from './engine'
import { encode, decode } from './save'
import { update } from './scene'
import { item as icon } from './items'

const el = (id: string) => document.getElementById(id)!
const key = 'franciza-v1'
let saved = true
function read(k: string) {
  try {
    return localStorage.getItem(k)
  } catch {
    saved = false
    return null
  }
}
function write(k: string, v: string) {
  try {
    localStorage.setItem(k, v)
  } catch {
    saved = false
  }
}
let game = decode(read(key)),
  sound = read('sound') !== 'off'
let audio: AudioContext | undefined
function ping(good = true, sale = false) {
  if (!sound) return
  try {
    audio ??= new AudioContext()
    void audio.resume()
    const ac = audio
    const notes = !good ? [175] : sale ? [523, 659, 784, 1047] : [523, 784]
    notes.forEach((f, i) => {
      const o = ac.createOscillator(),
        v = ac.createGain(),
        t = ac.currentTime + 0.075 * i
      o.type = good ? 'sine' : 'triangle'
      o.frequency.value = f
      v.gain.setValueAtTime(0.09, t)
      v.gain.exponentialRampToValueAtTime(0.0001, t + 0.19)
      o.connect(v).connect(ac.destination)
      o.start(t)
      o.stop(t + 0.21)
    })
  } catch {
    /* play silently when audio is unavailable */
  }
}
const names = { mix: 'Frământă', bake: 'Coace', sell: 'Vinde', wait: 'Așteaptă' }
const tips = [
  'Atinge masa cu făină pentru a pregăti aluatul.',
  'Pune aluatul în cuptorul încins.',
  'Pâinea e gata! Atinge tejgheaua ca să o vinzi.',
]
const title = ['Pregătește aluatul', 'Coace pâinea', 'Servește clientul']
const profit = () => game.revenue - game.costs
const signed = (n: number) => (n > 0 ? '+' + n : String(n))
const btn = (id: string, label: string, style = '', extra = '') =>
  '<button data-do="' + id + '" class="' + style + '" ' + extra + '>' + label + '</button>'
const toggle = (id: string, label: string, on: boolean) =>
  btn(id, label, on ? 'chosen' : '', 'aria-pressed="' + on + '"')
const close = btn('close', icon('close'), 'close', 'aria-label="Închide"')
let panel: '' | 'settings' | 'reset' | 'ledger' = ''
let selected = [0, 1],
  error = '',
  timer = 0
function render() {
  const g = game,
    phase = g.phase,
    training = phase === 'training',
    shift = phase === 'shift'
  const job = training || phase === 'tutorial' ? RECIPE[g.history.length] : undefined
  const done = shift ? g.step : g.history.length,
    cap = shift ? SHIFT_LENGTH : 3
  el('hud').innerHTML =
    '<div class="day">' +
    icon('sun') +
    '<span>' +
    (phase === 'tutorial'
      ? 'Ziua 1'
      : 'Ziua ' + (2 * g.round + (shift || phase === 'result' ? 1 : 0))) +
    '</span></div>' +
    btn('ledger', icon('coin') + g.cash, 'money', 'aria-label="Bilanț, ' + g.cash + ' monede"') +
    btn(
      'sound',
      icon(sound ? 'sound' : 'mute'),
      'round',
      'aria-label="Sunet" aria-pressed="' + sound + '"',
    ) +
    btn('settings', icon('gear'), 'round', 'aria-label="Setări"')
  el('targets').innerHTML =
    RECIPE.map((j) =>
      btn(j, j === job ? icon('arrow') : '', 'spot ' + j, 'aria-label="' + names[j] + ' la post"'),
    ).join('') +
    '<div class="order">' +
    icon('bread') +
    (shift ? '×' + (g.demand - g.sold) : '') +
    '</div>'
  el('stock').innerHTML =
    '<span>' +
    icon('dough') +
    'Aluat <b>' +
    g.dough +
    '</b></span><span>' +
    icon('bread') +
    'Pâine <b>' +
    g.bread +
    '</b></span>' +
    btn('ledger', icon('coin') + 'Profit <b>' + signed(profit()) + '</b>')
  let heading = title[done] || 'Brutăria ta',
    detail = tips[done] || ''
  if (training)
    heading = (g.mode === 'record' ? 'Înregistrare' : 'Instruire') + ' · ' + names[RECIPE[done]]
  if (shift) {
    heading =
      'Comenzi ' +
      g.sold +
      '/' +
      g.demand +
      ' · ' +
      (cap - done) +
      (cap - done === 1 ? ' pas' : ' pași')
    const h = g.routine[g.cursor]
    if (h) {
      const will = turn(g, 'wait').helper
      detail =
        'Mira: ' +
        names[h] +
        '. ' +
        (!will
          ? g.bread
            ? 'Vinde pâinea disponibilă.'
            : g.dough
              ? 'Coace aluatul rămas.'
              : 'Pregătește aluatul.'
          : g.bread
            ? 'Poți vinde sau aștepta.'
            : 'Așteaptă ca să lucreze singură.')
    } else
      detail = g.bread
        ? 'Vinde pâinea proaspătă.'
        : g.dough
          ? 'Coace aluatul pregătit.'
          : 'Frământă, coace și vinde. Lucrezi singur.'
  }
  const progress = Array.from(
    { length: cap },
    (_, i) => '<i class="' + (i < done ? 'past' : i === done ? 'current' : '') + '"></i>',
  ).join('')
  el('guide').innerHTML =
    '<aside>' +
    icon(training && g.mode === 'record' ? 'record' : shift ? 'bread' : 'book') +
    '</aside><section><div class="caption"><strong>' +
    heading +
    '</strong><div class="dots">' +
    progress +
    '</div></div><p class="' +
    (error ? 'warn' : '') +
    '">' +
    (error || detail) +
    '</p></section>'
  const actions: Action[] = [...RECIPE]
  if (shift && g.routine.length) actions.push('wait')
  el('actions').innerHTML = actions
    .map((j) =>
      btn(
        j,
        icon(j) +
          '<span>' +
          names[j] +
          '</span><small>' +
          (j === 'wait' ? '1 pas' : (j === 'sell' ? '+6' : '−1') + icon('coin')) +
          '</small>',
        'key ' + j + (job === j ? ' active' : ''),
        'aria-label="' + names[j] + '"',
      ),
    )
    .join('')
  renderPanel()
}
function renderPanel() {
  const g = game
  const ledger =
    '<div class="receipt">Încasări <b>+' +
    g.revenue +
    '</b>Cheltuieli <b>−' +
    g.costs +
    '</b>Profit <b>' +
    signed(profit()) +
    '</b></div>'
  let body = ''
  if (panel === 'settings') {
    body =
      close +
      '<h2>Schimbul de ieri</h2><p>Franciza · Brutăria</p><p>O pâine costă 2 monede și se vinde cu 6. Fiecare acțiune consumă un pas. Mira lucrează simultan, din stocul de la începutul pasului. La același post, ai prioritate.</p>' +
      btn('scenario', 'Alege provocarea', 'wide') +
      '<small>Se anulează doar runda în curs.</small>' +
      btn('reset', 'Reia jocul de la zero', 'link') +
      '<small>' +
      (saved ? 'Progres salvat pe acest dispozitiv.' : 'Salvare locală indisponibilă.') +
      '</small>'
  } else if (panel === 'reset') {
    body =
      '<h2>Începi din nou?</h2><p>Vei pierde monedele și recordurile.</p>' +
      btn('erase', 'Da, reia tutorialul', 'wide') +
      btn('close', 'Renunță', 'link')
  } else if (panel === 'ledger') {
    body =
      close +
      '<h2>Bilanțul rundei</h2>' +
      ledger +
      '<p>Sold actual ' +
      g.cash +
      ' monede</p><p>Record 2 pâini · ' +
      g.best['2'] +
      '<br>Record 3 pâini · ' +
      g.best['3'] +
      '</p>' +
      btn('close', 'Înapoi la lucru', 'wide')
  } else if (g.phase === 'choice') {
    body =
      '<h2>Ultima comandă</h2><p>Ce alegi azi pentru tura de mâine?</p><h3>Cererea de mâine · 7 pași</h3><div class="switch">' +
      toggle('two', '2 pâini', g.demand === 2) +
      toggle('three', '3 pâini', g.demand === 3) +
      '</div><h3>Cum o instruiești pe Mira?</h3><div class="switch">' +
      toggle('record', 'Înregistrare', g.mode === 'record') +
      toggle('menu', 'Meniu', g.mode === 'menu') +
      '</div>' +
      btn(
        'loaf',
        icon('bread') +
          '<span>Pâine · +4<small>' +
          (g.cash < 2 ? 'Îți trebuie 2 monede.' : 'O înveți pe Mira. Mâine lucrați împreună.') +
          '</small></span>',
        'offer',
        '' + (g.cash < 2 ? 'disabled' : ''),
      ) +
      btn(
        'cake',
        icon('cake') +
          '<span>Tort · +7<small>Comandă plătită pe loc. Mâine lucrezi singur.</small></span>',
        'offer cake',
      ) +
      '<small>Scopul tău este profitul pe două zile.</small>'
  } else if (g.phase === 'assign') {
    const record = g.mode === 'record'
    const selectedJobs = selected.map((i) => g.history[i])
    body =
      '<h2>' +
      (record ? 'Tura înregistrată' : 'Programul Mirei') +
      '</h2><p>' +
      (record
        ? 'Atinge primul și ultimul gest. Mira repetă secvența selectată.'
        : 'Alege o rutină pe care Mira o va repeta mâine.') +
      '</p>' +
      (record
        ? '<div class="tape">' +
          g.history
            .map((j, i) => toggle('mark' + i, icon(j) + names[j], selected.includes(i)))
            .join('') +
          '</div>'
        : [
            [0, 1],
            [1, 2],
            [0, 1, 2],
          ]
            .map((indices, i) =>
              toggle(
                'preset' + i,
                indices.map((j) => names[RECIPE[j]]).join(' → '),
                indices.join() === selected.join(),
              ),
            )
            .join('')) +
      '<p>' +
      selectedJobs.map((j) => names[j]).join(' → ') +
      '</p><small>La fiecare pas al tău, Mira încearcă un gest. Poți și să aștepți.</small>' +
      btn('assign', 'Începe tura', 'wide', selected.length < 2 ? 'disabled' : '')
  } else if (g.phase === 'result') {
    const perfect = profit() === (g.demand === 3 ? 16 : 15)
    body =
      '<div class="medal">' +
      icon(perfect ? 'star' : 'coin') +
      '</div><h2>' +
      (perfect ? 'Profit maxim!' : 'Tura s-a încheiat') +
      '</h2><p>Ai livrat ' +
      g.sold +
      ' din ' +
      g.demand +
      ' pâini.</p>' +
      ledger +
      '<p>' +
      (g.demand === 3
        ? 'La trei comenzi, Mira poate pregăti și coace. Tu vinzi la pașii 3, 5 și 7.'
        : 'La două comenzi ai timp să lucrezi singur. Tortul îți aduce un profit mai mare.') +
      '</p>' +
      btn('another', 'Altă provocare', 'wide') +
      btn('repeat', 'Repetă scenariul', 'link')
  }
  const dialog = el('overlay')
  dialog.hidden = !body
  dialog.innerHTML = body ? '<article role="dialog" aria-modal="true">' + body + '</article>' : ''
  for (const id of ['hud', 'targets', 'stock', 'actions']) el(id).inert = !!body
}
function commit(g: Game, a?: Action, h?: Job | null) {
  clearTimeout(timer)
  game = g
  error = ''
  panel = ''
  write(key, encode(game))
  update(game, a, h)
  render()
}
el('game').addEventListener('click', (e) => {
  const id = (e.target as Element).closest('button')?.dataset.do
  if (!id) return
  const g = game
  if (['mix', 'bake', 'sell', 'wait'].includes(id)) {
    const a = id as Action,
      r = turn(g, a)
    if (r.error) {
      ping(false)
      error = r.error
      render()
      clearTimeout(timer)
      timer = window.setTimeout(() => {
        error = ''
        render()
      }, 1800)
      return
    }
    ping(true, a === 'sell' || r.helper === 'sell')
    if (r.game.phase === 'assign') selected = [0, 1]
    commit(r.game, a, r.helper)
    return
  }
  if (id === 'sound') {
    sound = !sound
    write('sound', sound ? 'on' : 'off')
    ping()
    render()
    return
  }
  ping()
  if (id === 'settings' || id === 'reset' || id === 'ledger') panel = id
  if (id === 'close') panel = ''
  if (id === 'erase') return commit(start())
  if (id === 'scenario' || id === 'repeat' || id === 'another')
    return commit(next(g, id === 'another' ? (g.demand === 2 ? 3 : 2) : g.demand, g.mode))
  if (id === 'two' || id === 'three') return commit(next(g, id === 'two' ? 2 : 3, g.mode))
  if (id === 'record' || id === 'menu') return commit(next(g, g.demand, id))
  if (id === 'loaf' || id === 'cake') return commit(choose(g, id))
  if (id.startsWith('mark')) {
    const i = Number(id.slice(-1))
    if (selected.length > 1) selected = [i]
    else
      selected = [0, 1, 2].filter(
        (k) => k >= Math.min(i, selected[0]) && k <= Math.max(i, selected[0]),
      )
  }
  if (id.startsWith('preset'))
    selected = [
      [0, 1],
      [1, 2],
      [0, 1, 2],
    ][Number(id.slice(-1))]
  if (id === 'assign')
    return commit(
      assign(
        g,
        selected.map((i) => g.history[i]),
      ),
    )
  renderPanel()
})
update(game)
render()
