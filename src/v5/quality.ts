export type Profile = 'auto' | 'high' | 'eco'
// Schmitt thresholds keep detail fixed near a boundary. Only secondary
// ornament changes, not the silhouette or geometry used for navigation.
export function detailBand(previous: number, d: number) {
  if (d > 42) return 2
  if (d < 19) return 0
  if (previous === 2 && d > 37) return 2
  if (previous === 0 && d < 24) return 0
  return 1
}
export class Budget {
  profile: Profile = 'auto'
  scale = 1
  low = false
  private frames: number[] = []
  private slow = 0
  private fast = 0
  private elapsed = 0
  set(mode: Profile) {
    this.profile = mode
    this.scale = 1
    this.low = mode === 'eco'
    this.reset()
  }
  reset() {
    this.frames = []
    this.elapsed = this.slow = this.fast = 0
  }
  observe(ms: number) {
    if (this.profile !== 'auto' || ms <= 0 || ms > 1000) return false
    this.frames.push(ms)
    this.elapsed += ms
    if (this.elapsed < 1600 || this.frames.length < 12) return false
    const q = this.frames.sort((a, b) => a - b)[Math.floor(0.75 * this.frames.length)]
    this.frames = []
    this.elapsed = 0
    const heavy = q > (this.low ? 37 : 20)
    this.slow = heavy ? this.slow + 1 : 0
    this.fast = q < (this.low ? 35 : 17.8) ? this.fast + 1 : 0
    if (this.slow >= 2 && (this.scale > 0.71 || !this.low)) {
      if (this.scale > 0.71) this.scale = Math.max(0.7, Math.round(this.scale * 10 - 1) / 10)
      else this.low = true
    } else if (this.fast >= 5 && this.scale < 0.99) {
      this.scale = Math.min(1, this.scale + 0.1)
    } else if (this.fast >= 9 && this.low) {
      this.low = false
      this.scale = 0.8
    } else return false
    this.reset()
    return true
  }
}
