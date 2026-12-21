// Local traffic runs on a fixed clock. It never writes into the business ledger.
export type RoadUser = { x: number; z: number }
export const crossings = [-15, 3, 19, 36.5, 52]
export const junction = -8.226
export const parking = [-21, -1, 10.85, 24, 31, 57].map((x) => ({ x, z: 15.21, w: 4.44, d: 1.98 }))
export const period = 24
const phase = (time: number) => ((time % period) + period) % period
export function lightState(time: number): 'green' | 'amber' | 'red' {
  const t = phase(time)
  return t < 11 ? 'green' : t < 14 ? 'amber' : 'red'
}
// People only step off the curb after clearance and before the final five
// seconds of the protected interval. A slower person still has priority.
export function walkSignal(time: number) {
  const t = phase(time)
  return t >= 14 && t < 19
}
export type Vehicle = RoadUser & { dir: 1 | -1; speed: number; cruise: number; distance: number }
const half = 56,
  step = 1 / 30
const initial = [-28, -5, 16, 37, 59, -14, 6.5, 29, 46, 66]
export class Traffic {
  readonly cars: Vehicle[] = initial.map((x, i) => ({
    x,
    z: i < 5 ? 12.47 : 9.53,
    dir: i < 5 ? 1 : -1,
    speed: 5,
    cruise: 5.2 + (i % 3) * 0.45,
    distance: 0,
  }))
  private frame = 0
  private speeds = initial.map(() => 0)
  update(seconds: number, people: readonly RoadUser[]) {
    if (!Number.isFinite(seconds) || seconds < 0) return
    const end = Math.floor(seconds * 30 + 1e-6)
    // On reload, initialise from the previous cycle rather than replay months.
    if (end < this.frame || end - this.frame > period * 60) {
      this.frame = Math.max(0, Math.floor(end / (period * 30) - 1) * period * 30)
      this.cars.forEach((car, i) => {
        car.x = initial[i]
        car.speed = 5
        car.distance = 0
      })
    }
    while (this.frame < end) {
      const signal = lightState(this.frame * step)
      for (let i = 0; i < this.cars.length; i++) {
        const car = this.cars[i]
        let space = Infinity
        for (const other of this.cars)
          if (car !== other && car.dir === other.dir) {
            const gap = ((other.x - car.x) * car.dir + 2 * half) % (2 * half)
            space = Math.min(space, gap - 5.14)
          }
        if (signal !== 'green')
          for (const x of crossings) {
            const d = (x - car.x) * car.dir
            if (d >= 4.12 - 1e-7) space = Math.min(space, d - 4.12)
          }
        for (const p of people) {
          const d = (p.x - car.x) * car.dir
          if (d > 0 && Math.abs(p.z - car.z) < 1.95) space = Math.min(space, d - 3.14)
        }
        // A comfortable braking curve with a hard positional bound for a person
        // who unexpectedly enters the lane between updates.
        const room = Math.max(0, space)
        this.speeds[i] = Math.min(
          car.cruise,
          car.speed + step * 2.8,
          Math.sqrt(7.2 * room),
          room / step,
        )
      }
      this.cars.forEach((car, i) => {
        car.speed = this.speeds[i]
        car.distance += car.speed * step
        car.x += car.dir * car.speed * step
        if (car.x > half + 18) car.x -= 2 * half
        if (car.x < -half + 18) car.x += 2 * half
      })
      this.frame++
    }
  }
}

// Approaches meet the concrete at y=0. A short ramp at the curb avoids
// instant changes of height under the walk cycle.
export function roadHeight(p: RoadUser) {
  const onMain = Math.min(p.z - 8, 14 - p.z)
  const onBranch = Math.min(2.72 - Math.min(Math.abs(p.x - junction), Math.abs(p.x - 44)), p.z - 13.7)
  return -0.045 * Math.max(0, Math.min(1, Math.max(onMain, onBranch) / 0.18))
}
