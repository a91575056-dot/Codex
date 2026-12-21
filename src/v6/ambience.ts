import type { Motion } from './session'

// Audio follows the visual scene only. AudioContext starts on a user gesture.
export class Ambience {
  private context?: AudioContext
  private bed?: GainNode
  private wind?: BiquadFilterNode
  private noise?: AudioBuffer
  private step = 0
  private bird = 0
  start() {
    try {
      if (!this.context) {
        const ac = (this.context = new AudioContext())
        const buffer = (this.noise = ac.createBuffer(1, 48000, 24000))
        const pcm = buffer.getChannelData(0)
        for (let i = 0; i < pcm.length; i++) pcm[i] = Math.random() * 2 - 1
        const source = ac.createBufferSource()
        source.buffer = buffer
        source.loop = true
        const filter = (this.wind = ac.createBiquadFilter())
        filter.type = 'lowpass'
        filter.frequency.value = 205
        const bed = (this.bed = ac.createGain())
        bed.gain.value = 0
        source.connect(filter).connect(bed).connect(ac.destination)
        source.start()
      }
      if (this.context.state === 'suspended') void this.context.resume().catch(() => {})
    } catch {
      this.silence()
    }
  }
  // Layer two short, differently filtered transients for paper or a wooden crate.
  foley(paper: boolean) {
    const ac = this.context
    if (!ac || !this.noise || ac.state !== 'running') return
    for (const offset of [0, 0.07]) {
      const source = ac.createBufferSource(),
        filter = ac.createBiquadFilter(),
        gain = ac.createGain()
      source.buffer = this.noise
      const t = ac.currentTime + offset
      filter.type = 'bandpass'
      filter.frequency.value = paper ? 2800 + offset * 15000 : 160 + offset * 920
      gain.gain.setValueAtTime(0.001, t)
      gain.gain.exponentialRampToValueAtTime(paper ? 0.07 : 0.4, t + (paper ? 0.027 : 0.003))
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16)
      source.connect(filter).connect(gain).connect(ac.destination)
      source.start(t, 0.37 + offset, 0.17)
    }
  }
  silence() {
    if (this.context && this.bed) this.bed.gain.setTargetAtTime(0, this.context.currentTime, 0.022)
  }
  update(enabled: boolean, out: boolean, night: number, motion: Motion) {
    const ac = this.context
    if (!enabled || !ac || ac.state !== 'running' || !this.noise || !this.bed || !this.wind) return
    const t = ac.currentTime
    this.wind.frequency.setTargetAtTime(out ? 360 + 90 * Math.sin(t * 1.32) : 146, t, 0.32)
    this.bed.gain.setTargetAtTime(out ? 0.055 - night * 0.012 : 0.028, t, 0.16)
    if ((motion === 'walk' || motion === 'run') && t >= this.step) {
      const f = ac.createBiquadFilter(),
        env = ac.createGain(),
        src = ac.createBufferSource()
      src.buffer = this.noise
      f.frequency.value = out ? 640 : 435
      env.gain.setValueAtTime(0.21, t)
      env.gain.exponentialRampToValueAtTime(0.001, t + 0.115)
      src.connect(f).connect(env).connect(ac.destination)
      src.start(t, t % 1.8, 0.12)
      this.step = t + (motion === 'run' ? 0.265 : 0.37)
    }
    if (out && night < 0.3 && t >= this.bird) {
      for (const d of [0, 0.17]) {
        const chirp = ac.createOscillator(),
          env = ac.createGain()
        chirp.frequency.setValueAtTime(1910 + d * 1000, t + d)
        chirp.frequency.linearRampToValueAtTime(2740, t + d + 0.072)
        env.gain.setValueAtTime(0, t + d)
        env.gain.linearRampToValueAtTime(0.009, t + d + 0.02)
        env.gain.linearRampToValueAtTime(0, t + d + 0.115)
        chirp.connect(env).connect(ac.destination)
        chirp.start(t + d)
        chirp.stop(t + d + 0.12)
      }
      this.bird = t + 8 + Math.random() * 7
    }
  }
}
