// A single alpha atlas for the bakery objects, independent of the screen density.
const objects = [
  'bread',
  'dough',
  'coin',
  'cake',
  'mix',
  'bake',
  'sell',
  'wait',
  'book',
  'sun',
  'hat',
  'star',
  'wheat',
  'register',
  'bell',
  'pin',
] as const
const glyphs = {
  gear: '<path fill-rule="evenodd" d="M20 3h8l2 5 4 2 5-1 4 7-4 4v7l4 5-4 7-6-1-3 2-2 5h-8l-2-5-4-2-5 1-4-7 4-5v-7l-4-4 4-7 5 1 4-2z M31 24a7 7 0 1 0-14 0 7 7 0 1 0 14 0"/>',
  sound:
    '<path d="M4 17h9L26 6v36L13 31H4Z"/><path d="M31 17q6 7 0 14M37 10q12 14 0 28" stroke="currentColor" stroke-width="4.5" fill="none" stroke-linecap="round"/>',
  mute: '<path d="M4 17h9L26 6v36L13 31H4Z"/><path d="m32 18 11 11m0-11L32 29" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/>',
  close:
    '<path d="m12 12 24 24m0-24L12 36" stroke="currentColor" stroke-width="8" stroke-linecap="round"/>',
  check:
    '<path d="M6 24 18 36 42 12" stroke="currentColor" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  record:
    '<circle cx="24" cy="24" r="22" fill="#fff"/><circle cx="24" cy="24" r="17" fill="#f4474e"/>',
  arrow:
    '<path d="M11 4h26v16h7L24 43 4 20h7z" stroke="#a64317" stroke-width="6" stroke-linejoin="round"/><path d="M11 4h26v16h7L24 43 4 20h7z" fill="#ffd539" stroke="#fff1a7" stroke-width="3" stroke-linejoin="round"/><path d="M15 7h17L15 18z" fill="white"/>',
}
export function item(name: (typeof objects)[number] | keyof typeof glyphs) {
  if (name in glyphs)
    return (
      '<svg aria-hidden="true" viewBox="0 0 48 48" fill="currentColor">' +
      glyphs[name as keyof typeof glyphs] +
      '</svg>'
    )
  const k = objects.indexOf(name as (typeof objects)[number])
  return (
    '<span aria-hidden="true" class="art ' +
    name +
    '" style="background-position:' +
    ((k % 4) * 100) / 3 +
    '% ' +
    (Math.floor(k / 4) * 100) / 3 +
    '%"></span>'
  )
}
