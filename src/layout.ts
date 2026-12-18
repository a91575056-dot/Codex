/** The stage stays square. Only the unoccupied decorative edges may be clipped. */
export function layout(w: number, h: number) {
  const wide = w / h >= 0.99
  if (wide) {
    const panel = Math.min(
      Math.max(262, w - h * 0.82),
      w * 0.46,
      Math.max(w - h * 1.115, Math.min(340, w * 0.33)),
    )
    const u = Math.min(panel / 350, h / 470, 1.65)
    return { wide, panel, u, bar: Math.min(h * 0.2, 78 * u), dock: h - Math.min(h * 0.2, 78 * u) }
  }
  const u = Math.min(w / 390, h / 790, 1.55)
  const bar = Math.max(62 * u, Math.min(102 * u, (h - w) * 0.225))
  const dock = Math.max(209 * u, (h - w) * 0.62, h - bar - w * 1.24)
  return { wide, panel: w, u, bar, dock }
}
export function fit() {
  const game = document.getElementById('game')!
  const bounds = game.getBoundingClientRect(),
    style = getComputedStyle(game)
  const w = bounds.width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
  const h = bounds.height - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom)
  const { wide, panel, u, bar, dock } = layout(w, h)
  game.classList.toggle('wide-screen', wide)
  for (const [name, value] of Object.entries({ panel, u, bar, dock }))
    game.style.setProperty('--' + name, value + 'px')
  const view = document.getElementById('viewport')!
  const side = Math.max(view.clientWidth, view.clientHeight)
  game.style.setProperty('--size', side + 'px')
}
