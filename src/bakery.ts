// The shop is painted on a 240 × 240 logical screen. All primitives snap to
// integer spans, including the arcs. Cache the static pass between frames.
type Brush = CanvasRenderingContext2D
const ink = '#4b2938', shadow = '#713845', bark = '#984637', cedar = '#c4663c'
const honey = '#e9984c', gold = '#ffc760', wheat = '#ffe496', ivory = '#fff6cf'
const moss = '#28564b', leaf = '#61974e', lime = '#a5c858', spruce = '#20434a'
const peacock = '#287575', aqua = '#5cb6a1', mint = '#b6dfa0'
const red = '#bd3d3a', berry = '#f55b43'

function pixels(ctx: Brush) {
  const box = (x:number, y:number, w:number, h:number, c:string) => {
    ctx.fillStyle = c
    ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))
  }
  const rim = (x:number,y:number,w:number,h:number,c:string,b=ink) => {
    box(x,y,w,h,b)
    box(x+1,y+1,w-2,h-2,c)
  }
  const oval = (x:number,y:number,w:number,h:number,c:string) => {
    for (let j=-h;j<=h;j++) {
      const d = Math.round(w*Math.sqrt(1-(j/(h+.35))**2))
      box(x-d,y+j,d*2+1,1,c)
    }
  }
  const line = (x:number,y:number,u:number,v:number,c:string,w=1) => {
    const d = Math.max(1,Math.abs(x-u),Math.abs(y-v))
    for(let i=0;i<=d;i++) box(x+(u-x)*i/d,y+(v-y)*i/d,w,w,c)
  }
  return {box,rim,oval,line}
}

export function drawBakery(ctx: Brush) {
  const {box,rim,oval,line} = pixels(ctx)
  let seed = 731
  function pick(max:number) {
    seed = (seed*16807)%2147483647
    return Math.floor(seed*max/2147483647)
  }

  function plank(x:number,y:number,w:number,h:number){
    rim(x,y,w,h,bark)
    box(x+1,y+1,w-2,h-3,cedar)
    box(x+1,y+1,w-2,1,honey)
    box(x+2,y+1,Math.floor(w/3),1,gold)
    for(let j=0;j<w/10;j++) box(x+2+pick(w-8),y+2+pick(h-4),pick(5)+1,1,pick(2)?bark:honey)
  }

  function bread(x:number,y:number,kind=0) {
    if(kind===2) {
      // Three oblique slashes on a long batard.
      for(let i=-6;i<=6;i++){
        const w = Math.abs(i)===6?2:Math.abs(i)===5?3:4
        const px = x-Math.round(i*.75)
        box(px-w,y+i,w*2+1,1,shadow)
        box(px-w+1,y+i,w*2-1,1,bark)
        if (i<5) box(px-w+1,y+i,w*2-2,1,honey)
        if (i<4) box(px-w+1,y+i,w,1,gold)
      }
      for(let i=-1;i<=1;i++){
        line(x-3+i*2,y-1-i*3,x+1+i*2,y-i*3,ivory)
        box(x-1+i*2,y+1-i*3,3,1,cedar)
      }
    } else {
      const w=kind?5:8
      oval(x,y,w,5,shadow)
      oval(x,y,w-1,4,bark)
      oval(x,y-1,w-1,3,honey)
      oval(x-1,y-2,w-3,2,gold)
      if(kind) {
        box(x-3,y-2,6,1,ivory);box(x-1,y-3,2,4,wheat)
      } else for(let j=-1;j<=1;j++){
        line(x-1+4*j,y-1,x+4*j,y-3,cedar)
        line(x+4*j,y,x+1+4*j,y-3,ivory)
      }
      box(x-1,y+2,4,1,cedar)
    }
  }

  function pottery(x:number,y:number,w:number,h:number,teal=false) {
    const [d,c,l] = teal?[spruce,peacock,aqua]:[bark,cedar,honey]
    oval(x,y,w+2,2,'#53243462')
    rim(x-w+2,y-h+1,2*w-3,h,d)
    box(x-w+3,y-h+2,w+1,h-3,c)
    box(x-w+4,y-h+3,2,h-4,l)
    rim(x-w,y-h,2*w+1,4,d)
    box(x-w+1,y-h+1,w+2,1,l)
    box(x-w+1,y-h+1,2,1,wheat)
  }
  function plant(x:number,y:number,w:number,h:number,bloom=false) {
    for(let j=0;j<25;j++){
      const dy = pick(h)
      const dx = Math.round((pick(2*w)-w)*Math.sqrt(1-(dy/h)**2))
      const X=x+dx,Y=y-dy
      line(x,y,X,Y,moss,2)
      oval(X,Y,2+pick(2),2,moss)
      oval(X,Y-1,2,1,j%3===0?'#458052':leaf)
      line(X,Y-1,X+(dx<0?-2:2),Y-2,j%3?lime:mint)
    }
    if(bloom) for(let j=0;j<6;j++){
      const X=x+pick(w*2-2)-w+1, Y=y-4-pick(h-3)
      oval(X,Y,2,2,j%2?red:cedar)
      box(X-1,Y-2,3,3,j%2?berry:gold)
      box(X-1,Y-1,1,1,ivory)
    }
  }
  function jar(x:number,y:number,w:number,h:number,c:string) {
    rim(x,y-h,w,h,shadow)
    box(x+1,y-h+1,w-3,h-3,c)
    box(x+1,y-h+2,1,3,ivory)
    box(x+2,y-5,w-4,3,wheat)
    rim(x,y-h-1,w,3,red)
    for(let i=1;i<w-1;i+=3)box(x+i,y-h,1,2,ivory)
  }

  // Plaster, baseboard and diamond-shaped ceramic floor.
  box(0,0,240,240,'#efa963')
  box(0,0,240,22,'#d88550')
  for(let i=0;i<68;i++){
    const x=pick(240),y=pick(18)*4
    box(x,y,4+pick(8),3,pick(2)?'#e39153':'#fbb964')
  }
  box(0,61,240,22,shadow)
  for(let i=0;i<240;i+=9) {
    box(i,63,8,17,bark)
    box(i,63,6,15,cedar)
    box(i,63,1,14,honey)
  }
  plank(0,59,241,6)
  box(0,77,240,7,ink);box(0,78,240,3,bark)
  const tile = ['#e49a64','#eea86e','#efb679','#f7c789','#f6c185','#efb675','#e49863']
  box(0,83,240,157,'#ca7953')
  for(let i=0;i<19;i++) for(let j=-1;j<10;j++) {
    const X=j*28 + (i%2)*14, Y=83+i*9
    const k = (i%2?1:4)+pick(3)-1
    for(let v=-8;v<=8;v++){
      const d=13-Math.round(Math.abs(v)*1.55)
      box(X-d,Y+v,2*d+1,1,tile[k])
      box(X-d,Y+v,1,1,v<0?'#ffdd95':'#c87651')
      if(v>0)box(X+d-1,Y+v,2,1,'#bc674943')
    }
    box(X-6,Y-2+pick(5),3,1,'#ffe69c55')
    box(X+1+pick(3),Y+pick(3),2,1,'#b55b4444')
  }
  box(0,83,240,6,'#89394770')
  box(0,84,240,11,'#8f414431')
  for(const x of [0,226]){
    box(x,84,14,156,'#92404755')
    box(x,84,14,156,'#7b324221')
  }

  // Radiant morning light and the shadow of the window muntin.
  for(let i=0;i<117;i++){
    const X=24+Math.round(i*.47)
    box(X,85+i,70,1,'#fff59019')
    if (i<38 || i>44) {
      box(X,85+i,31,1,'#fff7932e')
      box(X+37,85+i,33,1,'#fff7932e')
    }
  }

  // Timber and sunlit hills across the window.
  for(const x of [1,85,128,227]){
    rim(x,-1,10,84,bark)
    box(x+1,0,5,80,cedar)
    box(x+1,0,1,76,honey)
    for(let i=0;i<8;i++)box(x+pick(5)+1,pick(70),1,pick(7)+2,bark)
  }
  plank(0,-3,242,10)
  box(12,10,74,53,bark)
  rim(13,7,72,54,cedar)
  rim(16,10,66,47,'#74d2db')
  box(17,21,64,15,'#99ebe4');box(17,32,64,19,'#fff1ba')
  for(const [x,y] of [[32,21],[51,28],[65,19]]) {
    oval(x,y,5,3,ivory);oval(x+5,y+1,5,2,ivory);box(x-7,y+2,18,1,ivory)
  }
  for(const [x,y] of [[33,46],[58,43],[71,41]]){
    oval(x,y,16,10,'#6ab695')
    oval(x-3,y+2,17,10,'#95ce65')
  }
  // A tiny tiled roof and distant poplars.
  box(30,38,15,13,ivory);box(33,41,3,5,peacock);box(40,41,3,5,bark)
  box(31,29,3,8,cedar)
  for(let i=0;i<9;i++) box(37-i,30+i,i*2+2,1,i%3?berry:cedar)
  for(const [x,y] of [[24,31],[55,37],[69,29],[62,34]]){
    oval(x,y+3,3,8,'#4a9d68'); oval(x-1,y+1,2,6,'#85c453')
  }
  box(17,47,64,9,lime)
  for(let i=0;i<48;i++)box(17+pick(60),43+pick(13),pick(4)+1,1,pick(2)?ivory:leaf)
  box(16,32,66,3,bark);box(16,32,66,1,gold)
  box(47,10,4,46,bark);box(48,10,2,46,honey);box(48,11,1,45,wheat)
  box(17,11,64,2,'#98424556')
  // Mint drapes, scalloped hems, brass tiebacks.
  for(const side of [1,-1]) {
    const left=side===1?12:85
    for(let j=0;j<46;j++){
      const w=Math.ceil(7+11*((j-28)/26)**2)
      for(let k=0;k<=w;k++) {
        const c=k===w?ink:k%5===0?peacock:k%5===1?mint:k%5<4?aqua:peacock
        box(left+k*side,9+j,1,1,j===28?gold:j===29?bark:c)
      }
    }
  }
  plank(9,55,80,6)
  // Sill plants and trailing greenery.
  plant(25,50,8,8,true); pottery(25,57,6,8)
  plant(73,49,7,10);pottery(73,57,6,9,true)
  for(let i=0;i<3;i++){
    let x=8+i*6
    for(let j=0;j<8-i*2;j++){
      x+=pick(3)-1
      box(x,4+j*4,1,5,moss)
      oval(x+(j%2?2:-2),7+j*4,2,2,moss)
      box(x+(j%2?1:-3),5+j*4,3,2,leaf)
      box(x+(j%2?1:-3),5+j*4,1,1,lime)
    }
  }

  // Apothecary shelf, preserve jars, copper pans.
  box(93,26,38,5,'#82404477')
  jar(95,24,8,10,berry); jar(104,24,10,12,peacock);jar(115,24,9,9,honey)
  plank(90,24,40,5)
  for(const [x,y] of [[98,44],[110,49],[121,42]]){
    rim(x-1,29,3,y-29,cedar)
    oval(x,y,6,6,ink);oval(x,y,5,5,bark)
    oval(x-1,y-1,4,4,honey);oval(x,y,3,3,cedar)
    box(x-3,y-3,2,1,wheat);box(x+1,y+3,2,1,honey)
  }
  // Table-high cupboard with warm bread on the top.
  rim(87,67,47,23,shadow)
  for(let i=0;i<4;i++){
    rim(89+i*11,72,10,15,bark,ink)
    box(91+i*11,73,6,11,cedar)
    box(93+i*11,74,2,2,gold)
  }
  plank(85,66,51,6)
  bread(96,62); bread(111,62); jar(120,66,8,9,red)

  function flour(x:number,y:number){
    oval(x+2,y,15,4,'#84384077')
    oval(x,y-9,12,10,shadow)
    oval(x,y-10,11,9,'#cd8956');oval(x-1,y-11,9,9,'#f2c982')
    oval(x-5,y-11,4,7,wheat)
    rim(x-8,y-22,17,6,ivory,shadow)
    oval(x,y-19,9,2,shadow);oval(x,y-20,8,2,wheat)
    box(x-7,y-18,13,1,ivory)
    box(x,y-12,1,7,bark)
    for(let i=0;i<3;i++){
      line(x-1,y-8-i*2,x-3,y-10-i*2,bark)
      line(x+1,y-8-i*2,x+3,y-10-i*2,cedar)
    }
  }
  flour(19,92);flour(39,88)
  plant(6,96,10,15);pottery(6,109,8,13,true)

  // Oven masonry, iron door, wood stack.
  oval(172,95,44,8,'#67283564')
  rim(160,-2,23,38,cedar)
  for(let j=0;j<6;j++){
    box(161,j*6+1,21,1,bark);box(165+(j%2)*9,j*6+1,1,6,bark)
    box(161,j*6+2,20,1,honey)
  }
  rim(157,15,29,7,bark);box(158,16,27,2,honey)
  const brick = ['#c55137','#de7041','#e68042','#b64936']
  for(let j=0;j<58;j++){
    const d = j<32?Math.round(34*Math.sqrt(1-((32-j)/32)**2)):34
    const y=18+j
    box(169-d-1,y,d*2+3,1,ink)
    for(let k=0;k<=d*2;k++){
      const x=169-d+k
      const row=Math.floor(j/6)
      const col=Math.floor((x+row%2*7)/13)
      const mort=j%6===0||(x+row%2*7)%13===0
      const c=mort?bark:j%6===1?honey:brick[(row*3+col*5)%4]
      box(x,y,1,1,c)
    }
    if(j>1) {
      box(169-d,y,2,1,honey)
      box(169+d-3,y,4,1,'#74334570')
    }
  }
  const arch = (w:number,h:number,c:string)=>{
    oval(169,64,w,h,c)
    box(169-w,64,w*2+1,11,c)
  }
  arch(27,26,ink);arch(26,25,'#a96043');arch(25,24,'#f8b758')
  arch(23,22,'#d38648')
  for(let i=0;i<=10;i++){
    const a=Math.PI*i/10
    line(169+26*Math.cos(a),64-25*Math.sin(a),169+19*Math.cos(a),64-18*Math.sin(a),bark)
  }
  rim(165,36,9,10,honey,shadow);box(166,37,7,2,wheat);box(168,40,3,4,gold)
  box(143,69,53,1,bark)
  arch(20,19,ink);arch(18,17,'#442234')
  arch(16,13,'#662432');arch(14,10,'#992b24')
  box(152,71,35,4,red)
  oval(169,72,15,2,'#ff941d')
  // A brick ledge and tiled base.
  rim(135,78,69,20,bark)
  for(let j=0;j<4;j++) {
    box(136,79+j*5,67,1,shadow)
    for(let i=0;i<5;i++)box(139+i*13+6*(j%2),80+j*5,1,4,shadow)
  }
  rim(146,83,47,14,ink)
  for(let j=0;j<2;j++)for(let i=0;i<6-j;i++){
    const X=150+7*i+j*4,Y=93-j*6
    oval(X,Y,3,3,bark);oval(X-1,Y-1,2,2,honey);box(X-1,Y-1,2,2,bark)
  }
  rim(131,74,77,8,'#a15d45')
  box(132,75,75,2,'#ffc06a');box(150,75,38,1,wheat)
  for(let i=0;i<5;i++)box(139+i*15,76,1,5,shadow)
  // Peel resting against the hearth.
  line(125,91,141,35,ink,4)
  line(126,91,142,36,honey,2)
  oval(129,84,7,10,ink);oval(129,83,6,9,cedar)
  oval(128,82,5,8,honey);line(126,87,129,76,cedar)
  // Right storage niche.
  rim(207,9,27,78,shadow)
  for(let i=0;i<3;i++){
    const y=30+i*22
    if(i===1){jar(210,y,9,12,red);jar(220,y,10,15,aqua)}
    else {bread(214,y-5,1);bread(224,y-5,1);bread(219,y-12)}
    plank(205,y,31,5)
  }
  plant(229,93,12,22,true);pottery(229,110,11,18,true)
  flour(212,104)

  // Preparation table, legs and breadboard.
  oval(57,139,44,10,'#6d34395e')
  for(const x of [23,83]){
    rim(x,120,9,21,bark);box(x+1,126,4,12,cedar);box(x+1,137,7,2,shadow)
  }
  rim(23,115,69,20,shadow)
  plank(24,128,67,7)
  for(let i=0;i<3;i++){
    rim(24+22*i,118,22,12,bark)
    box(26+22*i,120,18,7,cedar)
    box(32+22*i,122,6,3,shadow);box(32+22*i,122,6,1,gold)
  }
  rim(18,94,78,28,honey)
  for(let i=0;i<4;i++){
    box(19,95+i*6,76,1,gold)
    box(19,100+i*6,76,1,cedar)
    for(let j=0;j<4;j++)box(20+pick(64),96+i*6+pick(4),2+pick(7),1,cedar)
  }
  box(19,119,76,2,cedar)
  rim(42,99,40,18,wheat,bark)
  box(43,115,38,1,honey)
  for(let i=0;i<32;i++)box(44+pick(36),100+pick(14),pick(3)+1,1,ivory)
  oval(62,109,10,5,'#bf7646')
  oval(61,107,10,5,honey);oval(61,106,10,5,'#f4c179');oval(60,105,9,4,ivory)
  box(58,107,3,1,wheat);box(63,105,2,1,wheat)
  // Folded cloth and mixing bowl.
  rim(23,107,13,25,ivory,shadow)
  box(25,108,2,23,aqua);box(32,108,2,23,aqua)
  box(24,128,11,1,peacock);box(24,119,11,1,'#98424588')
  oval(32,105,10,7,ink);oval(32,105,9,6,peacock)
  oval(30,104,7,6,aqua);oval(32,102,11,5,spruce)
  oval(32,102,10,4,mint);oval(32,102,8,3,peacock)
  oval(31,102,7,2,ivory);box(27,108,2,1,ivory)
  line(34,101,41,89,shadow,3);line(34,101,41,89,honey)
  // Rolling pin across the board.
  line(67,119,92,101,bark,3);line(67,119,92,101,gold)
  for(let i=0;i<15;i++) {
    box(71+i,114-Math.round(i*.72),5,7,shadow)
  }
  for(let i=0;i<15;i++) {
    const X=72+i,Y=114-Math.round(i*.72)
    box(X,Y,3,5,cedar);box(X,Y,2,3,honey);box(X,Y,1,1,wheat)
  }
  jar(84,102,8,10,berry)
  oval(51,161,3,2,'#e594563d')

  // Teal runners, main entrance, and decorative edging.
  function rug(x:number,y:number,w:number,h:number) {
    for(let i=x;i<x+w;i+=3)box(i,y-2,2,h+4,spruce)
    rim(x,y,w,h,peacock,spruce)
    rim(x+3,y+2,w-6,h-4,peacock,aqua)
    for(let i=x+8;i<x+w-6;i+=8){
      box(i,y+4,2,1,mint);box(i,y+h-5,2,1,mint)
    }
    for(let j=y+9;j<y+h-6;j+=9)for(let i=x+9;i<x+w-8;i+=9) {
      box(i,j,1,3,aqua);box(i-1,j+1,3,1,aqua)
    }
  }
  rug(110,203,101,28)
  rug(-18,165,67,41)
  // Customer counter. Green painted panelling, inset gold trim, wood top.
  oval(160,194,59,8,'#76383c70')
  rim(107,167,108,28,shadow)
  rim(108,171,106,21,peacock)
  for(let i=0;i<4;i++){
    const X=111+i*25
    rim(X,174,24,16,peacock,spruce)
    box(X+1,175,22,1,aqua)
    rim(X+3,177,18,11,peacock,aqua)
    box(X+11,180,2,5,gold);box(X+9,181,6,2,wheat)
  }
  box(108,191,106,2,honey)
  rim(104,151,114,24,honey)
  for(let j=0;j<3;j++){
    box(105,152+j*6,112,1,gold)
    box(105,157+j*6,112,1,cedar)
  }
  box(105,170,112,3,cedar); box(105,170,112,1,gold)
  for(let i=0;i<3;i++){
    const X=107+i*28
    rim(X,153,28,16,bark)
    box(X+1,154,26,12,'#763239')
    for(let j=0;j<3;j++){
      bread(X+6+j*7,156,i===2?2:1)
    }
    if(i===0){bread(X+10,162);bread(X+20,163,1)}
    if(i===1){bread(X+7,163,1);bread(X+16,162,1);bread(X+22,163,1)}
    if(i===2){bread(X+9,161,2);bread(X+17,161,2)}
    box(X+1,166,26,1,gold)
    box(X+1,167,26,1,cedar)
  }
  // Brass and teal till.
  rim(192,158,24,10,spruce)
  box(193,160,22,2,aqua)
  box(194,163,20,3,peacock);box(200,164,7,1,gold)
  rim(194,148,20,13,peacock)
  rim(196,145,16,9,spruce)
  box(197,146,14,1,aqua)
  box(200,148,8,3,wheat);box(204,148,1,3,cedar)
  for(let i=0;i<4;i++) for(let j=0;j<2;j++)box(197+i*4,155+j*3,3,2,j?ivory:honey)

  // Flower barrels and bread racks at the edges, framing the floor.
  plant(232,174,11,19,true);pottery(232,189,10,16)
  plant(6,145,8,19);pottery(6,158,8,14)
  function crate(x:number,y:number){
    rim(x,y-23,41,23,shadow)
    for(let i=0;i<5;i++)bread(x+7+7*i,y-21+pick(3),2)
    for(let i=0;i<5;i++)bread(x+6+7*i,y-15+pick(3),2)
    plank(x-1,y-12,43,7);plank(x-1,y-6,43,7)
    for(const X of [x+2,x+34]){
      rim(X,y-12,5,13,cedar);box(X+1,y-11,1,11,honey)
      box(X+2,y-10,1,1,ink);box(X+2,y-3,1,1,ink)
    }
  }
  crate(-8,198)
  plant(48,193,12,18,true);pottery(48,207,11,15,true)
  crate(211,244)
  plant(4,223,17,17,true);pottery(4,241,14,19)
  // Foreground doorsill
  plank(-2,229,86,13)
  rim(14,215,50,21,cedar);plank(12,213,54,7)
  bread(22,213);bread(39,213);bread(54,214)
  plant(73,223,12,14);pottery(73,237,10,16)
  rim(0,237,240,8,bark)
  box(1,238,238,1,honey)
  box(102,237,110,3,gold)
}

export function effects(ctx: Brush, time:number) {
  const {box,oval} = pixels(ctx)
  const phase=time*6
  oval(169,67,23+Math.floor(Math.sin(phase)),17,'#ff732512')
  for(let i=0;i<6;i++) {
    const x=156+i*5
    const h = 7+Math.round(2*Math.sin(phase*2+i*4)+3*Math.sin(phase+i)+(i===2||i===3?7:0))
    for(let j=0;j<h;j++){
      const w = Math.ceil(4*(h-j)/h)
      const offset = Math.round(Math.sin(j*.5+phase+i)*j*.16)
      box(x-w+offset,72-j,w*2,1,j<h*.55?'#ffb026':'#ff671c')
      if(j<h*.5)box(x-w+offset+1,72-j,w*2-2,1,j<h*.23?ivory:'#ffe956')
    }
  }
  for(let i=0;i<4;i++){
    box(159+i*6+Math.sin(time*3+i)*2,67-(i*7+time*13)%17,1,2,gold)
  }
  for(let i=0;i<21;i++){
    const x=20+(i*47)%85+4*Math.sin(i+time*.7)
    const y=42+(i*37+time*6)%110
    if(Math.sin(i*15+time*2)>.74)box(x,y,1,1,'#fff9c7dd')
  }
}
