// Original pixel sprites. The origin of the 25 × 44 grid is above the feet.
// Each costume shares a skeleton so a worker can change jobs during a turn.
type Person = 'baker' | 'helper' | 'girl' | 'boy' | 'elder'
type Palette = Record<string, string>
const common = {
  '#': '#352035', w: '#fffdf0', W: '#fff0d3', g: '#dad0ce', G: '#9a8197',
  y: '#ffd461', Y: '#da7843', n: '#653648', N: '#41283a', u: '#96513e',
  a: '#f55a4e', A: '#bd3540', R: '#82213f', z: '#ff9e58',
  k: '#213140', e: '#44283d', o: '#b4644b',
}
const lightSkin = { d: '#bf6353', f: '#ec9565', F: '#ffbf84', L: '#ffdda3', P: '#ff8065' }
const flour = { s: '#fffbed', S: '#e7dada', D: '#9c879e' }
const chestnut = { B: '#70363a', b: '#ac4a31', j: '#e07739', H: '#ffb04f' }
// Hair, skin, inner shirt, then the four costume colors from shade to light.
const colors: Record<Person, Palette> = {
  baker: {
    ...common, ...lightSkin, ...flour, ...chestnut,
    t: '#204469', T: '#177782', m: '#21aca7', M: '#63e4cf',
  },
  helper: {
    ...common, ...lightSkin, ...flour, B: '#512943', b: '#813a40', j: '#bd5938', H: '#f28640',
    t: '#831c42', T: '#c82e44', m: '#fa5b43', M: '#ff9654',
  },
  girl: {
    ...common, ...lightSkin, ...flour, B: '#a14b35', b: '#db7733', j: '#ffb84e', H: '#ffe18b',
    t: '#592a69', T: '#9446a4', m: '#cd6dc3', M: '#ffb3de',
  },
  boy: {
    ...common, B: '#332339', b: '#533146', j: '#7b4446', H: '#ab5942',
    d: '#973b41', f: '#c95b40', F: '#e98b55', L: '#ffb96d', P: '#f36349',
    s: '#51b994', S: '#248b79', D: '#225466',
    t: '#903942', T: '#df642f', m: '#ffa82b', M: '#ffdf5d',
  },
  elder: {
    ...common, B: '#846884', b: '#b2a5b8', j: '#e9ded8', H: '#fff4d7',
    d: '#723239', f: '#964437', F: '#be6541', L: '#dc8953', P: '#e65b46',
    s: '#5678a3', S: '#425580', D: '#332749',
    t: '#312442', T: '#414780', m: '#5c75a3', M: '#93a7bb',
  },
}

type Stripe = [x: number, y: number, width: number, pigment: string]
const strips = new Map<string, Stripe[]>()

// Compile each drawing into opaque horizontal runs once. Dots are transparent.
function scan(drawing: string): Stripe[] {
  const cached = strips.get(drawing)
  if (cached) return cached
  const result: Stripe[] = []
  drawing.trim().split(/\s+/).forEach((row, y) => {
    for (let x = 0; x < row.length;) {
      const start = x
      const pigment = row.charAt(x++)
      while (row.charAt(x) === pigment) x++
      if (pigment !== '.') result.push([start, y, x-start, pigment])
    }
  })
  strips.set(drawing, result)
  return result
}

const toque = `
.........#######.........
.......##wwwwwww##.......
...####wwwwwwwwwww####...
..#wwwwwwwwwwwwwwwwwww#..
.#wwwwwwwwwwwwwwwwwwwwg#.
.#wwwwwWwwwwwwwwwWwwwwg#.
#wwwwwWWwwwwwwwwwWwwwWgg#
#wwwwWWgwwwwwwwwwgWwWWgg#
#WwwWWggWwwwwwwwWgWWWggG#
.#gWWggggWWwwwWWggggggG#.
..#gggGGGGgggggGGGGGGG#..
...###wwwwwwwwwwwwwgg#...
....#wwwwwwwwwwwwwwgg#...
....#WwwwwwwwwwwwwWgg#...
....#gggWWWWWWWWggggG#...
....#################....
`
const scarf = `
........#########........
......##aaazzaaaa##......
....##azzzaaaaaaaaA##....
...#azzzzaaaWWaaaAAA#....
..#azzaaaaaaWaaaAAAAA#...
..#zaaaaWWaaaaaAAAwAA#...
.#zaaaaaWaaaAAAAAAwAAR#..
.#aaaaaaaAAAAAARRRRRRR#..
.#aaAAAAARRRRRR#######...
.##AARRRR#######.........
...######................
`
const tie = `
..###.....
.#zzz##...
.#zaaaA###
.#aaaAAaaa
..#AAAzzaA
.#aaAAaaA#
#zaaA#AA#.
#aaA#....f
###.......
`
const cap = `
.......#########.........
.....##sssssSSSS##.......
....#sssssSSSSSsSS#......
...#ssssssSSSssSSSS#.....
...#ssssssSSsSySSSS#.....
..#sssssSSSSSyyySSSD#....
..#ssssSSSSSSSySSDDD#....
..#ssSSSSSSSSSSDDDDD#....
..#SSSSSDDD###########...
..#DDD###ssssssSSSSSSS##.
..####..###SDDDDDDDDDDD#.
...........############..
`
const hair = `
........##########.......
.....###jjjjjjjbbb##.....
....#jHHjjjjjbbjjbbb#....
...#jHjjjbbbbbbjjjbBb#...
..#jjjjjbBbbBbbBjjbbB#...
..#jjbbbBBbbBbbbBjjbBB#..
.#jjbbbbBbbBbBbbBBbbBB#..
.#jbbbBBbbbBLBBbBLBBbB#..
.#bbBBbBBBbLLLBBLLLLBB#..
.#bBBbbBLBLLLLLLLLLFFB#..
.#bBbbBLLLLLLLLLLLFFFf#..
.#BBbBLLLLLLLLLLLFFFFf#..
.#BBbBLLLLLLLLLLFFFFFf#..
.##BBfLLLLLLLLLFFFFFFf#..
.##dfLLLLLLLLLFFFFFFff#..
.#fLffLLLLLLFFFFFFFFff#..
.#fLdfFFFFFFFFFFFFFFfd#..
..#dfdFFFFFFFFFFFFFFfd#..
...###fFFFFFFFFFFFFfd#...
......##ffFFFFFFFffd#....
........###dddddd###.....
...........######........
`
const sideLocks = `
..##.
.#jb#
#Hjb#
#jjb#
.#bb#
.#jb#
#jjb#
#jbB#
.###.
`
const bow = `
.##...##.
#Mm#.#Mm#
#MmmyymT#
#mTTyymT#
#TT#.#TT#
.##...##.
`
const coat = `
....#########....
..##sMmSSSmmS##..
.#sssmMmsmMmsSS#.
.#sSSmMmmmMmsSS#.
.#SDTMmmmmmmmTD#.
..#tMmmmmmmmmTT#.
..#tMmmmmmmmmTT#.
..#tmmmTTTTTmTT#.
..#TmmmMmmmTmTt#.
..#TmmmMmmmTmTt#.
..#tTmmmTTTmTTt#.
..#ttTTTTTTTttt#.
...############..
`
const shoes = `
.#ttt#.
.#ttt#.
.#NNN#.
.#nuun#
#nunnn#
#######
`
const left = `
..####.
.#sssS#
#sssSSD
#ssSSD#
#SSSD#.
#DDDD#.
.#LLF#.
.#LFf#.
..###..
`
const right = `
.###..
#sSS#.
#sSSD#
.#SDD#
.#FFD#
.#Fff#
..###.
`
const reach = `
..####....
.#ssSS###.
#sssS#LLF#
#ssSS#LFf#
#SSSD#ff#.
.#######..
`

/** Draw in native scene pixels at the character's foot position, time in seconds. */
export function person(
  ctx: CanvasRenderingContext2D,
  kind: Person,
  x: number, y: number, time: number, walk: boolean,
  face: -1 | 1, work: boolean,
): void {
  const palette = colors[kind]
  const baker = kind === 'baker'
  const helper = kind === 'helper'
  const girl = kind === 'girl'
  const boy = kind === 'boy'
  const elder = kind === 'elder'
  const phase = time + (baker ? 0 : helper ? .41 : girl ? .94 : boy ? 1.5 : 2.2)
  const stride = Math.sin(phase * 13)
  const lift = walk ? Math.round(2 * stride) : 0
  const knead = work ? Math.round(Math.sin(time * 17)) : 0
  const breathe = Math.sin(phase * 3.3) > .25 ? -1 : 0
  const blink = phase % 3.6 > 3.45

  function stamp(px: number, py: number, block: string) {
    for (const [dx, dy, length, color] of scan(block)) {
      ctx.fillStyle = palette[color]!
      ctx.fillRect(px + dx, py + dy, length, 1)
    }
  }

  ctx.save()
  ctx.translate(Math.round(x), Math.round(y))
  ctx.fillStyle = 'rgba(64,24,39,0.31)'
  ctx.fillRect(-11,-2,22,4)
  ctx.fillRect(-8,-3,16,1)
  ctx.fillRect(-8,2,16,1)
  ctx.scale(face, 1)
  ctx.translate(-12, -44)
  stamp(5 + lift, 38 - Math.max(0,lift), shoes)
  stamp(13 - lift, 38 + Math.min(0,lift), shoes)
  ctx.translate(0, walk ? -Math.abs(lift) : work ? knead : breathe)
  stamp(17, 29 + lift, right)
  stamp(4, 28, coat)
  if (elder || boy || girl) {
    stamp(8,29,`
      tTmmMmTTt
      tMmmmmmtTt
      .tTTTTTtt
      ..tmMmt
      ..tMmt
      ..tTTt
      ...##
    `)
  } else {
    stamp(9,31,'y....y')
    stamp(10,34,'MMMMM')
  }
  if (work) {
    stamp(17, 29 + knead, reach)
    stamp(4, 30 + knead, reach)
  } else {
    stamp(2, 30 - lift, left)
  }

  ctx.translate(0, work ? 1 : 0)
  stamp(0, 10, hair)
  if (girl) {
    stamp(0, 20, sideLocks)
    stamp(21, 20, sideLocks)
    stamp(0, 14, bow)
  }
  if (helper) {
    stamp(0, 6, scarf)
    stamp(-2, 12, tie)
  }
  if (baker) stamp(0, 0, toque)
  if (boy) stamp(0, 5, cap)
  if (elder) {
    stamp(8, 13, 'HHHHHjjjbb\nHjjjjjbbB')
    stamp(8, 20, 'bbbb....bbbb')
    stamp(7, 21, `
      .yyyyy..yyyyy.
      ywwwwwyywwwwwy
      ywwwwwyywwwwwy
      ywwwWwyywwwWwy
      .YYYYY..YYYYY.
    `)
    stamp(10, 26, '.jjj.jjj.\njHHjjjHHj\njjjb.bjjj\nbb.....bb')
  } else {
    stamp(6, 25, 'PPPf.......PPPf')
    stamp(13, 26, '.ee.\n.oo.')
  }
  for (const px of [9, 17]) {
    stamp(px, blink ? 23 : 21, blink ? '###' : '#k#\n#w#\n#k#\n.e.')
  }
  ctx.restore()
}
