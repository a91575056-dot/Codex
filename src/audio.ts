// Small, mono foley library. Bake each cue once on first use, then replay a
// single buffer even for chords. No decoding, external audio, or game timers.
const durations = {
  tap: 0.13,
  error: 0.29,
  mix: 0.43,
  bake: 0.68,
  sell: 0.56,
  wait: 0.28,
  win: 1.06,
  start: 0.55,
}
type Cue = keyof typeof durations

function synthesize(ac: AudioContext, cue: Cue) {
  const rate = 24000 // Highest attack band is 6.1 kHz. Cache stays below 400 KiB.
  const buffer = ac.createBuffer(1, Math.ceil(rate * durations[cue]), rate)
  const out = buffer.getChannelData(0)

  // Each layer has a rounded attack and a decay that reaches zero without a click.
  function layer(
    at: number,
    duration: number,
    level: number,
    attack: number,
    sample: (remaining: number) => number,
  ) {
    const start = Math.round(at * rate)
    const count = Math.min(out.length - start, Math.round(duration * rate))
    const rise = Math.max(1, Math.round(attack * rate))
    for (let i = 0; i < count; i++) {
      const r = 1 - i / count
      const envelope = i < rise ? i / rise : (count - i) / (count - rise)
      out[start + i] += sample(r) * level * envelope * envelope
    }
  }

  function tone(at: number, pitch: number, length: number, level: number, bend = 0) {
    let phase = 0
    const step = (2 * Math.PI) / rate
    layer(at, length, level, 0.003, (r) => {
      const cube = r * r * r
      phase += step * (pitch + bend * cube * cube)
      return Math.sin(phase)
    })
  }

  // Band-limited noise between two one-pole filters for flour, fire and impacts.
  let seed = 75241
  function noise(
    at: number,
    length: number,
    level: number,
    low: number,
    high: number,
    rise = 0.002,
  ) {
    const fast = 1 - Math.exp((-2 * Math.PI * high) / rate)
    const slow = 1 - Math.exp((-2 * Math.PI * low) / rate)
    let a = 0,
      b = 0
    layer(at, length, level, rise, () => {
      seed = Math.imul(seed, 16807) | 0
      a += fast * (seed / 2147483648 - a)
      b += slow * (a - b)
      return a - b
    })
  }

  function chime(at: number, pitch: number, duration: number, level: number) {
    tone(at, pitch, duration, level)
    tone(at, 2.01 * pitch, duration * 0.65, level * 0.23)
    tone(at, 3.04 * pitch, duration * 0.27, level * 0.09)
  }

  switch (cue) {
    case 'tap':
      tone(0, 520, 0.095, 0.18, 285)
      tone(0.012, 1047, 0.116, 0.05)
      break
    case 'error':
      tone(0, 294, 0.125, 0.15, 85)
      tone(0.095, 196, 0.19, 0.18, 52)
      break
    case 'mix':
      for (const at of [0, 0.175]) {
        noise(at, 0.19, 0.38, 140, 1500, 0.009)
        tone(at, at ? 155 : 126, 0.105, 0.28, 168)
        noise(at + 0.014, 0.23, 0.11, 1400, 5500, 0.03)
      }
      break
    case 'bake':
      noise(0, 0.675, 0.72, 95, 890, 0.095)
      noise(0.025, 0.45, 0.21, 440, 3100, 0.06)
      for (const at of [0.07, 0.153, 0.19, 0.33]) noise(at, 0.036, 0.24, 870, 6100)
      chime(0.27, 784, 0.4, 0.1)
      break
    case 'sell':
      noise(0, 0.074, 0.25, 350, 4200)
      chime(0, 988, 0.28, 0.15)
      chime(0.083, 1319, 0.47, 0.16)
      tone(0.083, 395, 0.18, 0.13)
      break
    case 'wait':
      for (const at of [0, 0.155]) {
        noise(at, 0.036, 0.33, 640, 4900)
        tone(at, at ? 740 : 988, 0.088, 0.13, 83)
      }
      break
    case 'start':
      chime(0, 523, 0.265, 0.16)
      chime(0.085, 784, 0.46, 0.13)
      break
    case 'win':
      ;[523, 659, 784, 1047].forEach((pitch, i) =>
        chime(i * 0.09, pitch, i === 3 ? 0.74 : 0.34, 0.14),
      )
      tone(0.27, 262, 0.66, 0.13)
      chime(0.43, 1568, 0.57, 0.068)
  }
  return buffer
}

let enabled = true
let context: AudioContext | undefined
const samples = new Map<Cue, AudioBuffer>()
const voices = new Map<AudioBufferSourceNode, GainNode>()

function release(source: AudioBufferSourceNode) {
  const volume = voices.get(source)
  if (!volume) return
  const time = volume.context.currentTime
  volume.gain.setTargetAtTime(0, time, 0.003)
  source.stop(time + 0.018)
  voices.delete(source)
}

export function setAudio(on: boolean): void {
  enabled = on
  if (!on) voices.forEach((_, voice) => release(voice))
}

// Call from a user gesture to unlock iOS audio. Later animation cues may reuse it.
export function play(cue: Cue): void {
  if (!enabled || document.hidden || navigator.userActivation?.hasBeenActive === false) return
  try {
    if (!context || context.state === 'closed') context = new AudioContext()
    const ac = context
    if (ac.state !== 'running') void ac.resume().catch(() => {})
    const buffer = samples.get(cue) ?? synthesize(ac, cue)
    samples.set(cue, buffer)
    if (voices.size >= 4) release(voices.keys().next().value!)
    const source = ac.createBufferSource()
    const volume = ac.createGain()
    volume.gain.value = 0.54
    source.buffer = buffer
    source.connect(volume).connect(ac.destination)
    source.onended = () => {
      voices.delete(source)
      source.disconnect()
      volume.disconnect()
    }
    source.start()
    voices.set(source, volume)
  } catch {
    // The bakery remains playable when the browser disallows audio.
  }
}
