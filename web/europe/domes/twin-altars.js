// The two churches at the Forum share a street, but their chancels are very
// different. The coordinates here are relative to each triumphal arch.
import { PI, TAU, tex, lit, ivory, frame, arch } from './stonework.js'
import { pair, bronze, gilt, candle, lintel } from './sanctuary.js'
import { relief } from './carved-relief.js'
import { nomeCeiling, baldacchino, conchAngles } from './nome-apse.js'
import { conchWall, pediment, sienaColumn, rearVault, returnAt, shoulder, springCourse as archCourse, crown as archCrown, throat } from './loreto-conch.js'
import { nomeReturn } from './nome-orders.js'
import { fringe, candlesticks, bronzeShaft, sacredImage, altarCloth } from './nome-gilt.js'

const pale=0xe9e3dc,ochre=0xcfa586,umbria=0x785744,verde=0x435147,stone=0xa29683
function niche(b,z,map,plinth){
  b.frame(0,z,0,()=>{
    b.box(-.048,3.62,0,.099,4.56,1.283,0x8c705a)
    frame(b,-.105,1.458,0,1.26,4.52,.043,.04,ochre)
    b.wall(-.119,1.501,0,1.175,4.405,tex('loretoPanel'))
    arch(b,-.137,plinth,0,.935,2.778,.074,pale,0x241e1e,.524)
    if(map)b.wall(-.17,plinth-.319,0,1.036,3.305,tex(map))
    b.box(-.232,plinth-.087,0,.463,.152,1.19,stone)
    b.box(-.218,plinth-.284,0,.369,.247,.818,ochre)
    b.box(-.209,plinth-.539,0,.346,.319,.606,0x997356)
  })
}

function loretoCeiling(b,width,spring,rise,cut,back){
  const R=width*.5
  // Upper edge of the fore-bay is pierced by a genuine hexagon. Each of
  // its arrises follows the vault instead of hovering above its crown.
  const centre=2.624,r=.936,h=10.287
  const point=(p,q,t)=>p.map((x,i)=>x+(q[i]-x)*t)
  const at=(x,z)=>{
    const g=Math.sqrt(Math.max(0,1-(z/R)**2)),v=x/cut
    // The far side drops to the photographed string course. The arch
    // seen behind the lamp and the mouth of the conch share one edge.
    const y=(spring+rise*g)*(1-v)+(archCourse+(archCrown-archCourse)*g)*v
    const u=Math.max(0,(Math.abs(z)-r)/(R-r))
    const w=z+Math.sign(z)*u*v*(throat-R)
    return [[x,y,w],[.5+z/width*(1-.071*v),.321-.203*v+g*(.675-.708*v)]]
  }
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]]
  const cuts=[]
  // Hexagon faces are subdivided where a ray intersects an outer corner.
  for(let j=0;j<6;j++){
    const a=PI/6+j*PI/3,d=a+PI/3
    const p=[centre+r*Math.cos(a),r*Math.sin(a)],q=[centre+r*Math.cos(d),r*Math.sin(d)]
    const breaks=[0,1]
    for(const [sx,sz] of corners){
      const x=sx<0?-centre:cut-centre,z=sz*R
      const k=(x*p[1]-z*(p[0]-centre))/(z*(q[0]-p[0])-x*(q[1]-p[1]))
      if(k>0&&k<1&&(p[0]+k*(q[0]-p[0])-centre)*x>0)breaks.push(k)
    }
    breaks.sort((u,v)=>u-v)
    for(let i=1;i<breaks.length;i++){
      for(let t=0;t<5;t++){
        const v=point(p,q,breaks[i-1]+(breaks[i]-breaks[i-1])*t/5)
        const x=v[0]-centre,z=v[1]
        const max=Math.min((x>0?cut-centre:centre)/Math.abs(x),R/Math.abs(z))
        cuts.push([v,[centre+x*max,z*max]])
      }
    }
  }
  for(let i=0;i<cuts.length;i++){
    const p=cuts[i],q=cuts[(i+1)%cuts.length]
    for(let j=0;j<11;j++){
      const first=Math.sin(j*PI/22),last=Math.sin((j+1)*PI/22)
      const frame=[at(...point(...p,first)),at(...point(...q,first)),at(...point(...q,last)),at(...point(...p,last))]
      b.surface(frame.map(v=>v[0]),tex('baldachinL',0xfff1e4,null,1.79),frame.map(v=>v[1]))
    }
    // The radial grid around the hexagon meets the triumphal arch and
    // the conch at unequal intervals. Close the haunches on the actual
    // profile of the vault, including its short corner facets.
    const e=at(...p[1])[0],f=at(...q[1])[0]
    if(Math.abs(e[0]-f[0])<1e-5){
      b.surface([e,f,[f[0],spring+rise+.09,f[2]],[e[0],spring+rise+.09,e[2]]],ochre)
    }else{
      const toWall=([x,y,z])=>[x,y,Math.sign(z)*(R+(shoulder-R)*x/cut)]
      b.surface([e,f,toWall(f),toWall(e)],0x614d41)
    }
    const a=at(...p[0])[0],c=at(...q[0])[0]
    const u=[a[0],h,a[2]],v=[c[0],h,c[2]]
    b.beam(a,c,.047,0x302c29)
    // The upper face occupies just the top polygon of hexL. The bright
    // returns around it are visible only from within the chapel.
    const uv=([x,,z])=>[(74+z*64)/148,1-(26-(x-centre)*21)/70]
    const glass=tex('hexL',0xf7f8f7,uv,1.043)
    const l=[a[0],h-.209,a[2]],m=[c[0],h-.209,c[2]]
    b.surface([a,c,m,l],0x282732,null,.321)
    b.surface([l,m,v,u],tex('hexL'),[[.313,.133],[.327,.133],[.327,.298],[.313,.298]],.59)
    b.surface([[centre,h,0],u,v],glass)
  }
  // The arch over the altar is behind the hexagonal lantern.
  const lip=tex('conchoidL',0xddd2c4,([,y,z])=>[.5+z/4.898,.014+(y-archCourse)/2.561])
  b.ring(cut+.015,archCourse,0,throat+.036,archCrown-archCourse+.045,.062,.134,lip,64,0,PI)
  rearVault(b,cut,back)
}

// Thin green and white marble panels around a stepped porphyry pedestal.
// The datum is the visible flat marble by the gate.
function loretoPier(b,z,side) {
  const h=1.715
  b.box(-.185,h/2,z,.598,h,1.019,0x8c786a)
  const panel=tex('dadoL',0xffffff,([,v,u])=>[.667+.481*(u-z),v/h],1.291)
  b.wall(-.493,.046,z,.944,h-.074,panel)
  for(const s of pair)b.box(-.475,h*.5,z+.492*s,.066,h,.046,0xaf9785)
  const profile=tex('plinthL',0xffffff,([,y,v])=>[.5+(v-z)/1.058,.556+(y-h)*.588])
  for(const [a,c,d,w]of [[0,.137,.576,1.063],[.137,.187,.565,1.057],
    [.187,.329,.524,.977],[.329,.397,.474,.951],[.397,.506,.446,.927],
    [.506,.568,.461,.939],[.568,.661,.42,.847]]){
    b.box(-d*.5,h+(a+c)*.5,z,d,c-a,w,profile)
  }
  const top=10.169,bottom=h+.659
  b.box(-.196,(bottom+top)/2,z,.388,top-bottom,.796,0xb3a58d)
  for(let j=0;j<9;j++){
    const f=bottom+(top-bottom)*j/9
    const rib=tex('shaftL',0xfffefa,([,v,u])=>[.5+(u-z)/.784,
      j%2?1-(v-f)*9/(top-bottom):(v-f)*9/(top-bottom)],.946)
    b.wall(-.403,f,z,.782,(top-bottom)/9,rib)
  }
  const trim=side*2.361
  b.wall(-.414,h,trim,.277,7.04-h,tex('sideL',0xe3dfda))
  // Photograph the bracket separately from its diffusers.
  b.cylinder(-.481,z,4.096,4.704,.028,bronze,9)
  relief(b,tex('sconceL'),[89,111],[
    [34,38,52],[49,35,54],[55,24,72],[66,11,81],[74,19,79],
    [81,38,54],[92,36,58],[104,36,55],[110,43,53],
  ],[-.537,3.938,z],[46,110],.00947,.082,bronze,1.112)
  for(const t of [-1,0,1]){
    const off=z+t*.296,Y=t?4.371:4.632
    b.beam([-.51,4.346,z],[-.629,Y,off],.023,bronze)
    b.cylinder(-.629,off,Y,Y+.039,.069,0xad8443,9)
    b.cylinder(-.629,off,Y+.038,Y+(t?.224:.324),t?.087:.127,lit(0xfff0c8),10,t?.059:.079)
  }
}

// The broad red panels and the shorter, recessed pair beyond them are
// distinct slabs. Their crops end before the piano and the flowers.
function loretoShoulder(b,side,cut){
  const z=x=>(cut*.5-x)*side
  const rim=0xb9ac99,grey=0x91887e,cream=0xd1c7b8
  const first=side<0?'rosatoLeft':'rosatoRight',next=side<0?'varcoLeft':'varcoRight'
  for(const [start,end,d] of [[-.405,.783,.129],[.79,1.639,.101],[1.648,3.415,.061],[3.42,5.627,.088]]){
    const mid=z((start+end)*.5),w=end-start
    b.box(-.5*d,.851,mid,d,1.705,w,grey)
    for(const [y,r,p,m]of [[.043,.083,.079,grey],[.102,.036,.089,rim],
      [.159,.083,.048,cream],[.242,.076,.026,rim],[.286,.018,.041,grey],
      [1.492,.066,.025,rim],[1.556,.065,.047,grey],[1.613,.061,.049,0x957759],
      [1.669,.044,.076,rim],[1.711,.036,.084,grey]]){
      b.box(-d-.5*p,y,mid,p,r,w,m)
    }
    const front=start<0,door=start<1.6
    const width=front?.607:door?.528:w-.211
    const h=door?1.089:1.052
    const x=-d-.011,centre=front?z(.102):mid
    const key=front?first:door?next:'behindRail'
    b.wall(x,.351,centre,width,h,tex(key,door?0xffeee1:0xffb5b8,null,front?1.468:door?1.673:1.498))
    frame(b,x-.016,.329,centre,width+.048,h+.044,.032,.029,rim)
    frame(b,x-.007,.311,centre,width+.093,h+.081,.012,.018,cream)
    if(front)for(const s of pair){
      const at=mid+s*.525
      b.box(-d-.021,.877,at,.043,1.155,.061,cream)
      b.wall(-d-.045,.387,at,.052,.994,tex(first,0xffece7,null,1.382))
    }
  }
}

function loretoLamps(b,s){
  // The paired suspended lamps project onto the altar uprights in the
  // photograph. They are modelled here and omitted from the stone crops.
  const x=1.647,z=s*1.814,y=2.291,dark=0x543425,brass=0xbf9663
  b.cylinder(x,z,y+.236,7.938,.0047,dark,6)
  b.lathe(x,z,[[y-.136,.022],[y-.113,.062],[y-.061,.099],
    [y+.023,.125],[y+.072,.118],[y+.081,.146],[y+.103,.143,brass],
    [y+.124,.079],[y+.186,.047],[y+.204,.084],[y+.222,.086,brass]],dark,14)
  b.bead(x,y+.283,z,.064,lit(0xf9b982),10,.084)
  const arm=z-s*.134
  b.cylinder(x,arm,y+.088,y+.359,.012,brass,8)
  b.cylinder(x,arm,y+.198,y+.237,.027,brass,9,.034)
  b.cylinder(x,arm,y+.309,y+.354,.048,brass,10,.018)
  b.beam([x,y+.089,z],[x,y+.133,arm],.022,brass)
  b.box(x,y+.609,arm,.029,.199,.026,dark)
  b.box(x,y+.617,arm,.033,.027,.135,dark)
}

function loretoGate(b,s) {
  // From the frontal close-up each half has five turned stone stems,
  // between two framed panels. The clear passage faces the second octagon.
  const x=3.568,middle=1.334,post=.276,light=0xc3b9ad,edge=0xaaa296
  const z=s*middle
  for(const [lo,hi,depth,width,m]of [[0,.082,.489,1.563,edge],[.082,.128,.521,1.583,light],
    [.128,.151,.448,1.532,edge],[.151,.187,.429,1.541,light],
    [.187,.208,.395,1.521,edge],[.737,.768,.408,1.544,light],
    [.768,.859,.417,1.559,edge],[.859,.882,.433,1.584,edge],[.882,.911,.481,1.589,light]]){
    b.box(x,(lo+hi)/2,z,depth,hi-lo,width,m)
  }
  b.wall(x-.211,.769,z,1.535,.089,tex('friezeL',0xfff7ec,null,2.142))
  for(const t of pair){
    const u=z+t*(middle-.559-post/2)
    b.box(x,.473,u,.399,.543,post,light)
    b.wall(3.363,.226,u,.234,.495,tex('railL',0xfff3e8,null,1.554))
    frame(b,3.358,.226,u,.239,.499,.018,.021,light)
  }
  for(let j=0;j<5;j++){
    const Z=z+(j-2)*.199
    // Each baluster is sampled from its own part of the right balustrade.
    // The reverse side is not visible in this photograph.
    const mid=[.083,.298,.505,.717,.912][j]
    const spindle=tex('balusterL',0xffa07e,([,v,u])=>[mid+(u-Z)*.536,.034+(v-.204)*1.727],2.277)
    b.lathe(x,Z,[[.201,.083],[.229,.083],[.239,.069],[.259,.076],
      [.286,.077],[.305,.058],[.371,.044],[.428,.063],[.467,.087],
      [.491,.077],[.502,.083],[.515,.077],[.543,.053],[.624,.038],
      [.661,.057],[.679,.046],[.693,.068],[.717,.069],[.724,.081],[.746,.081]],spindle,12)
  }
  // The tassels hang from the two bends of a tied cord, not from posts.
  const cord=0x4b2424,X=3.428,Z=s*.408,Y=.544
  b.beam([X,.746,s*.559],[X,Y,Z],.018,cord)
  b.bead(X,Y,Z,.031,cord,9)
  b.cylinder(X,Z,.196,.541,.009,cord,8)
  b.lathe(X,Z,[[.036,.036],[.153,.031],[.17,.019],[.183,.023],
    [.196,.015],[.204,.019],[.216,.009]],cord,10)
  const rope=v=>[X,Y-.054*(1-v*v),Z*v]
  for(let j=0;j<8;j++)b.beam(rope(j/8),rope((j+1)/8),.016,cord)
}

function loretoTable(b,y,r,cut,back){
  // The first white riser is behind the cord, with a second at the
  // rear of the freestanding altar. Keep the sanctuary bed solid below.
  const x=5.435
  const top=y,landing=4.299
  // The surveyed paving is bounded by the original 4.49 m passage.
  // Complete the two exposed margins beneath the flared chapel walls
  // without moving that pavement, its first riser, or the walkable gate.
  const step=landing-.05
  for(const s of pair){
    const z=s*(r+(shoulder-r)*step/cut)
    const last=cut+(shoulder-r)*(back-cut)/(shoulder-returnAt)
    b.surface([[0,.0034,s*r],[step,.0034,s*r],[step,.0034,z]],0xbebbb1)
    b.surface([[step,0,s*r],[step,0,z],[step,top,z],[step,top,s*r]],0x9d978b)
    b.surface([[step,top,s*r],[step,top,z],[cut,top,s*shoulder],[last,top,s*r]],0xd2cec4)
  }
  b.box((landing+9.09)/2,(top-.033)*.5,0,9.09-landing,top-.033,4.49,0x898580)
  b.box((landing+9.083)/2-.025,top-.017,0,9.083-landing+.05,.034,4.49,0xd2cec4)
  b.box(7.65,.185,0,2.83,.118,3.52,0x9a9184)
  b.box(7.622,.263,0,2.881,.038,3.553,0xd6d4cc)
  b.box(7.887,.349,0,2.301,.14,3.381,0x8e837a)
  b.box(7.873,.429,0,2.337,.036,3.427,0xcecbc2)
  // White scrolls on the two front supports and the opening below.
  for(const s of pair){
    const z=s*.677
    b.box(x,y+.424,z,.777,.847,.483,0xc5bdb4)
    b.disc(x-.397,y+.284,z,.228,.228,0xb7aea0)
    b.ring(x-.399,y+.284,z,.201,.201,.019,.021,pale)
    b.disc(x-.424,y+.284,z,.131,.131,0xc7bdb2)
    b.ring(x-.427,y+.284,z,.117,.117,.013,.014,0xa2998e)
    b.disc(x-.445,y+.284,z,.061,.061,0xd3c7bc)
  }
  b.box(x,y+.902,0,.793,.275,2.625,0x9f968b)
  b.box(x,y+1.07,0,.934,.084,2.857,0xddd5c9)
  b.wall(x-.475,y+.974,0,2.88,.14,0xdcd1c7)
  const linen=tex('laceL',0xfff1dc,null,1.348)
  // Use the continuous clean lace strip once. The temporary objects on
  // the mensa are outside the crop.
  for(let j=0;j<24;j++){
    const a=-1.44+.12*j,c=a+.12
    const point=(u,v)=>[x-.478-.007*Math.cos(u*PI/.12),y+.978-.092*v,u]
    b.surface([point(a,1),point(c,1),point(c,0),point(a,0)],linen,
      [[j/24,0],[(j+1)/24,0],[(j+1)/24,1],[j/24,1]])
  }
}

export function loretoSanctuary(b,width,depth,spring,rise,top,y){
  const r=width/2,cut=5.644,back=depth-.048,end=returnAt
  loretoCeiling(b,width,spring,rise,cut,back)
  b.wall(back,0,0,2*end+.062,top,0x3f312a)
  const fore=Math.hypot(cut,shoulder-r)
  for(const s of pair){
    b.frame(cut*.5,s*(r+shoulder)/2,s*Math.atan2(cut,r-shoulder),()=>{
      b.wall(0,0,0,fore+.038,spring+.12,0x574338)
      loretoShoulder(b,s,cut)
      for(const x of [.17,1.616,4.009,5.53]){
        const z=(.5*cut-x)*s
        b.box(-.071,3.381,z,.21,3.309,.255,0x7d6249)
        b.wall(-.191,1.733,z,.174,3.216,tex('loretoPanel'))
      }
      // The two outer Maderno angels are hidden by the doorway in all
      // available photographs. Retain the documented niches unfilled.
      const side=b.elevation([[0,0],[1.643,1.643],[2.682,2.332],[6.09,4.88]])
      niche(side,(cut/2-.893)*s,null,2.682)
      niche(side,(cut/2-4.789)*s,s<0?'agnesL':'ceciliaL',2.682)
      frame(side,-.056,2.166,0,2.064,3.921,.078,.091,0x76583b)
      side.wall(-.082,2.224,0,1.944,3.784,0x43362d)
      lintel(b,-.06,archCourse-.249,0,fore,.291,.191,0x725644,0x4a382e)
    })
    conchWall(b,s,cut,back)
    b.box(cut,archCourse*.5,shoulder*s,.391,archCourse,.367,stone)
    b.wall(cut-.201,1.543,shoulder*s,.331,archCourse-1.681,tex('loretoPanel'))
    loretoLamps(b,s)
    loretoGate(b,s)
  }
  // Siena marble columns, split podium and verde antico pediment.
  // The rear panel and the icon use the same scale in both directions.
  // The complete source crop includes part of each adjoining return.
  const axis=back-.603,base=y+1.009,scale=1/60,h=v=>base+(542-v)*scale
  const altar=tex('altarL',0xffffff,([,a,z])=>[(133+z/scale)/267,(a-base)/(327*scale)])
  b.wall(axis,base,0,3.17,h(314)-base,altar)
  pediment(b,axis,h)
  b.box(axis-.062,(h(319)+h(467))/2,0,.17,148*scale,1.878,altar)
  b.wall(axis-.178,h(465),0,101*scale,133*scale,tex('iconL'))
  frame(b,axis-.189,h(468),0,106*scale,139*scale,.037,.064,0x9e7040)
  for(const s of pair){
    sienaColumn(b,axis,h,s)
    b.box(axis-.031,(h(483)+base)/2,s*1.145,.399,h(483)-base,.452,altar)
  }
  // Front strip and raised central tabernacle seen beyond the cloth.
  b.box(axis-.26,y+.873,0,.613,1.263,3.426,0xa99e8d)
  b.box(axis-.261,y+1.363,0,.625,.318,3.613,0xb5a997)
  b.wall(axis-.577,y+1.349,0,3.614,.309,tex('daisL',0xffdfb5,null,2.467))
  b.box(axis-.421,y+.993,0,.346,.314,3.609,0xc7bfab)
  const trim=tex('panelsL',0xffbd86,null,2.522)
  for(let k=0;k<5;k++){
    const l=-1.796+k*.7184,r=l+.7184,d=axis-.598
    b.surface([[d,y+.827,l],[d,y+.827,r],[d,y+1.151,r],[d,y+1.151,l]],trim,
      [[.452,.538],[.631,.538],[.631,.964],[.452,.964]])
  }
  for(const s of pair)for(const z of [.46,.87,1.361]){
    candle(b,axis-.467,y+1.661,s*z,1.582)
  }
  loretoTable(b,y,r,cut,back)
}

// Mattis's 005 shows the triumphal arch and the plaque in the same frame.
// Register the outer surface and each return by its own height, so that the
// lettering and inset panels survive a walk across the nave.
export function nomeArch(b,width,spring,top) {
  const r=width/2,rise=.854*r
  const plate=tex('triumphN',0xffffff,([,y,z])=>{
    const h=(y-spring)/.854
    return [(249+z*(61.4-.734*h))/500,1-(257-52.36*h)/333]
  })
  for(let j=0;j<40;j++){
    const at=k=>[-.314,spring+rise*Math.sin(k*PI/40),r*Math.cos(k*PI/40)]
    const a=at(j),c=at(j+1)
    b.surface([a,c,[a[0],top,c[2]],[a[0],top,a[2]]],plate)
  }
  for(const s of pair)b.wall(-.316,spring,s*(r+.203),.413,top-spring,plate)
  for(const [dr,w,d] of [[.019,.053,.058],[.087,.042,.047],[.244,.072,.081],[.321,.044,.055]]){
    b.ring(-.318,spring,0,r+dr,rise+dr,w,d,plate,40,0,PI)
  }
  const band=tex('triumphN',0xfbf9ff,([,h,z])=>[(117+z*10)/500,1-(87-51*(h-11.96))/333],.826)
  for(const [y,t,d] of [[11.96,.058,.362],[12.018,.144,.419],[12.162,.077,.445],
    [12.239,.218,.391],[12.457,.071,.436],[12.528,.179,.398],[12.707,.097,.481],[12.804,.279,.426]]){
    b.box(-d/2,y+t/2,0,d,t,5.912,0x968b7d)
    b.wall(-d-.003,y,0,5.906,t,band)
  }
  // The crest reaches into the cornice. Keep the carved sides and the
  // pierced neck independent of the flat stone behind them.
  relief(b,tex('saluteN'),[106,118],[
    [1,45,57],[8,39,64],[17,33,70],[25,25,79],[32,14,87],
    [43,12,92],[48,7,96],[58,2,101],[68,3,101],[89,14,92],
    [97,25,78],[103,34,70],[111,36,67],[117,42,60],
  ],[-.518,11.421,0],[51,117],.01905,.174,bronze,.973,.15)
}

// A saucer over the fore-bay leads to a lower arch over the altar. The
// inner impost corresponds to the paired ledges beside the canopy in 005
// and 006. The two vaults do not spring from the same height.
const impostN=7.407

// Coordinates in the upright 500 px registration of Mattis 006. A source
// rectangle may span several steps, but never crosses an open interval.
const gloriaPatch=(left,top,right,bottom,gain=1)=>tex('gloriaN',0xffffff,(_,i)=>[
  (i===0||i===3?left:right)/500,1-(i<2?bottom:top)/635],gain)
function glory(b,back,y) {
  // Fontana's high altar and Bergondi's Gloria. Rays, bronze columns,
  // canopy and icon are separate surfaces. The relief's section depths
  // are inferred, its outline and icon are referenced to the same picture.
  const scale=.01319,pedestal=y+.815,face=back-.519
  const height=v=>pedestal+(616-v)*scale
  const picture=tex('gloriaN',0xfffcf8,([,h,z])=>[(243+z/scale)/500,1-(616-(h-pedestal)/scale)/635])
  const p=(u,v,d=0)=>[face-d,height(v),(u-243)*scale]
  for(const [x0,x1,v0,v1,d] of [[112,370,528,614,.051],[113,371,213,529,.011],[132,354,178,213,0]]){
    b.surface([p(x0,v1,d),p(x1,v1,d),p(x1,v0,d),p(x0,v0,d)],picture)
  }
  const rows=[
    [108,221,264,.72],[111,203,279],[116,190,291],[119,166,293],
    [126,165,298],[137,165,300],[155,170,303],[165,171,307],
    [176,172,318],[182,172,313],[188,171,309],[193,174,324],[202,179,326],
    [222,188,298],[246,177,313],[272,169,310],[292,182,312],
    [309,153,343],[335,156,330],[358,150,344],[389,162,341],
    [410,148,336],[428,149,329],[449,133,335],[473,154,326],
    [493,151,326],[519,177,314],[534,200,283],
  ]
  relief(b,tex('gloriaN'),[500,635],rows,[face-.046,pedestal,0],[243,616],scale,.293,0x644e39,1.08,.2)
  baldacchino(b,face)
  fringe(b,face,height)
  for(const s of pair){
    const u=s===1?352:131,Z=(u-243)*scale
    bronzeShaft(b,face,Z,height)
    b.box(face-.152,height(520),Z,.436,.638,.607,0x7c5742)
    b.wall(face-.379,height(544),Z,.61,height(496)-height(544),gloriaPatch(108,496,154,544))
    // Rose marble blocks and the stepped projecting impost above each
    // Corinthian capital. The dado sits well below the rays of the Gloria.
    b.box(face-.076,height(196),Z,.517,1.148,.609,0x564139)
    b.wall(face-.341,height(239),Z,.616,height(154)-height(239),gloriaPatch(107,154,154,239))
    for(const v of [157,171,220,237]){
      b.box(face-.106,height(v),Z,.612,.048,.672,0x877260)
    }
    for(let k=-5;k<=5;k++){
      const tipY=k>0?210-8*k:484+4*k
      const a=p(243+s*(60+k*.32),k>0?281:398,.088)
      const c=p(243+s*(89+.94*k),tipY+7*k,.173)
      b.beam(a,c,.019,0x966e45,.039,[1,0,0])
    }
  }
  sacredImage(b,face)
  b.box(face-.033,y+.873,0,.923,1.742,3.877,0x5d4437)
  // Two marble steps carry the six pairs of stems. The small standing
  // figures are on the higher course. Keep the frontal inlay UVs on
  // either side of the step instead of stretching them over its tread.
  const dais=tex('daisN',0xfff7ee,([,h,z])=>[.5+z/4.088,(h-height(594))/(52*scale)])
  for(const [front,from,to] of [[.631,542,566],[.881,566,594]]){
    b.box(face+.011-front*.5,(height(from)+height(to))*.5,0,front,(to-from)*scale,4.082,0x674c41)
    b.wall(face-front,height(to),0,4.088,height(from)-height(to),dais)
  }
  const lip=gloriaPatch(328,536,355,542,.995)
  for(const [v,d] of [[534,.754],[566,.893]]){
    b.box(face-d*.498,height(v+3.95),0,d,.106,4.364,0x85695a)
    for(let j=-5;j<=5;j++)b.wall(face-d-.004,height(v+7.77),.393*j,.394,.094,lip)
    b.box(face-d+.028,height(v+1),0,.112,.019,4.371,0x9a7d62)
  }
  for(const s of pair)b.wall(face-.51,y,s*1.561,.724,height(594)-y,gloriaPatch(88,595,130,631))
  altarCloth(b,face,height)
  candlesticks(b,face,height)
}

function nomeRail(stone,s,y) {
  // The photograph includes the dark openings and a microphone stand.
  // Sample a single unobstructed baluster, then turn the actual profile.
  const b=stone.elevation([[y,y],[y+.148,y+.113],[y+.796,.899],[y+.946,1.019]])
  const x=.784,low=y+.148,high=y+.796,z=s*1.55
  const rail=(a,c,t,f)=>tex('railN',0xffffff,(_,i)=>[
    ((i===0||i===3?a:c)-298)/97,1-((i<2?f:t)-640)/66])
  b.box(x,y+.074,z,.419,.148,1.906,0xb9b2ac)
  b.box(x,y+.871,z,.507,.149,1.938,0xcdc6bf)
  for(const q of pair){
    b.wall(x-.219,y,z+q*.476,.955,.149,rail(300,393,696,706))
    b.wall(x-.261,high,z+q*.484,.972,.149,rail(300,393,640,651))
    const off=z+q*.81
    b.box(x,y+.471,off,.409,.721,.286,0xb4a696)
    b.wall(x-.215,low,off,.286,.648,rail(301,329,651,696))
  }
  const profile=[[695,.069],[693,.061],[690,.049],[688,.069],[684,.042],
    [681,.031],[678,.049],[674,.071],[672,.068],[669,.032],[663,.032],
    [660,.046],[657,.039],[655,.064],[651,.078]]
  for(let j=0;j<8;j++){
    const Z=z+(j-3.5)*.164
    b.lathe(x,Z,profile.map(([row,r])=>[low+(695-row)*(high-low)/44,r]),
      tex('railN',0xfffbef,([,h,v])=>[(53+(v-Z)*85)/97,.166+(h-low)*1.01]),10)
  }
}

function nomeTable(b,y) {
  const x=1.924,edge=x-.445,table=1.337,span=2.61
  // The stone inlay is visible below the altar cloth in both 2006 and
  // 2015. Do not close the opening with a solid wall across the front.
  for(const s of pair){
    const z=s*1.036
    b.box(x,y+(table-y)/2,z,.648,table-y,.21,0x594537)
    b.box(x,y+.052,z,.71,.104,.274,0x40352e)
    b.wall(x-.326,y+.107,z,.212,table-y-.148,gloriaPatch(110,596,123,632))
  }
  b.box(x,table-.068,0,.885,.128,span,0xe5dfd9)
  // Keep the white cloth free of the temporary lectern and banners.
  const patch=tex('gloriaN',0xffffff,null,1.052)
  for(let j=0;j<24;j++){
    const at=(k,t)=>[edge-.014-.026*t*Math.cos(k*1.17),table-t*(.232+.012*Math.cos(k*2.46)),(k-12)*span/24]
    const u=k=>.308+.023*(1-Math.cos(PI*k/4))
    b.surface([at(j,1),at(j+1,1),at(j+1,0),at(j,0)],patch,
      [[u(j),.016],[u(j+1),.016],[u(j+1),.044],[u(j),.044]],.994+.046*Math.sin(1.17*j))
  }
}

// The bronze stands are visible in both the 2006 and the later frontal
// views. The stems, candles and side arms are separate from the turned foot.
function bronzeStand(b,s,y) {
  const x=1.071,z=2.368*s,h=v=>y+(401-v)*.00982
  const brass=tex('candelaN',0xc5b38f,([,v,u])=>[
    .502-s*(u-z)/1.031,1-(401-(v-y)/.00982)/410],.978)
  b.lathe(x,z,[[h(401),.193],[h(395),.227],[h(382),.157],
    [h(372),.089],[h(365),.171],[h(346),.222],[h(341),.088],
    [h(328),.067],[h(317),.094],[h(307),.06],[h(292),.119],
    [h(269),.055],[h(259),.177],[h(244),.284],[h(240),.281]],brass,16)
  const bowl=tex('gloriaN',0xd4bc9b,([,v,u])=>[
    (34+(u-z)*79)/500,1-(572-(v-h(249))*89)/635])
  b.lathe(x,z,[[h(262),.08],[h(250),.206],[h(246),.254],[h(243),.292],
    [h(239),.288],[h(237),.249]],bowl,24)
  for(let j=-2;j<=2;j++){
    const X=x+.082*Math.cos(j*PI/2),Z=z+j*.115,t=h(119+23*Math.abs(j))
    b.cylinder(X,Z,h(244),h(235),.052,bronze,9)
    b.cylinder(X,Z,h(235),t,.014,0xd3c8a8,7)
    b.bead(X,t+.044,Z,.014,lit(0xffd7a2),6,.036)
  }
  for(const u of pair){
    const Z=z+u*s*.213,t=u>0?3.19:2.81
    const arm=tex('gloriaN',0xfff9ed,([,v,p])=>[
      (20+(p-Z)*72)/500,1-(445+(t-v)*81)/635])
    b.beam([x,h(251),z],[x,h(224),Z],.031,bronze)
    b.cylinder(x,Z,h(224),t-.193,.024,0x795f40,8)
    b.lathe(x,Z,[[t-.232,.037],[t-.164,.046],[t-.148,.073],[t-.129,.087],
      [t-.108,.089],[t-.081,.054],[t-.046,.061],[t-.027,.069]],arm,14)
    b.bead(x,t,Z,.029,lit(0xffdca6),8,.04)
  }
}

export function nomeSanctuary(b,width,depth,spring,rise,top,y) {
  const cut=2.812,back=depth-.052,r=width*.5
  nomeCeiling(b,width,spring,rise,cut,back,impostN)
  for(const s of pair){
    nomeReturn(b,s,r,cut,spring,impostN)
    for(let k=0;k<conchAngles.length-1;k++){
      const point=(j,Y)=>{
        const a=conchAngles[j]
        return [cut+(back-cut)*Math.sin(a),Y,s*r*Math.cos(a)]
      }
      const curved=tex('gloriaN',0xffffff,([,h,z])=>[
        (243+z*75.8)/500,1-(616-(h-1.109)*75.8)/635],1.201)
      for(const [start,end,m] of [[0,1.264,0x483c32],[1.264,5.568,tex('malachiteN',0xb1aca4)],
        [5.568,6.929,curved],[6.929,impostN,curved]]){
        b.surface([point(k,start),point(k+1,start),point(k+1,end),point(k,end)],m)
      }
    }
    const z=s*1.921
    b.box(cut+.217,3.828,z,.592,7.068,.511,0x51483d)
    // The two gilded strips turn back to green stone. Keep these narrow
    // reveals visible from the lateral inspection points by the altar.
    for(const t of pair){
      const u=z+t*.257
      for(const [h0,h1,m] of [[.294,1.105,0x76635b],[1.105,5.607,tex('malachiteN')],
        [5.607,6.208,gloriaPatch(51,227,70,280)],[6.208,6.968,gloriaPatch(54,164,72,217)]]){
        b.surface([[cut-.098,h0,u],[cut+.535,h0,u],[cut+.535,h1,u],[cut-.098,h1,u]],m,null,.85)
      }
      b.box(cut-.097,3.565,u,.048,4.663,.058,0x4e514a)
      b.box(cut-.127,3.565,u,.021,4.628,.013,0x837556)
    }
    b.wall(cut-.096,2.56,z,.477,3.04,tex('chainN'))
    b.wall(cut-.095,1.111,z,.481,1.449,gloriaPatch(70,500,108,590))
    b.wall(cut-.093,5.6,z,.502,1.471,gloriaPatch(71,167,112,281,1.284))
    const cornice=tex('gloriaN',0xfff8ef,([,h,q])=>[
      (90-s*(q-z)*43)/500,1-(177-(h-6.944)*76)/635])
    lintel(b,cut+.152,6.944,z,.672,.462,.361,cornice,0x574635)
    bronzeStand(b,s,y)
    nomeRail(b,s,y)
  }
  glory(b,back,y)
  nomeTable(b,y)
}

export function nomeOrgan(b,y,width){
  const x=.409,H=3.593,W=3.802
  b.box(x+.222,y+1.391,0,.427,2.823,2.855,0x59422f)
  b.wall(x-.012,y,0,W,H,tex('organNome'))
  for(const s of pair){
    b.cylinder(x-.095,.684*s,y+.097,y+2.188,.076,gilt,9)
    b.bead(x-.095,y+2.405,.681*s,.082,bronze,8,.186)
  }
  b.ring(x-.067,y+2.16,0,.709,.606,.091,.166,gilt,22,0,PI)
  for(let k=0;k<24;k++){
    const a=k*TAU/24,r=.51+.117*(k%2)
    b.beam([x-.118,y+2.878,0],[x-.167,y+2.878+r*Math.sin(a),r*Math.cos(a)],.051,gilt)
  }
  b.bead(x-.224,y+2.878,0,.178,gilt,12)
  for(let j=0;j<24;j++){
    const p=u=>[-.568-.273*Math.cos((u-.5)*TAU),y-.75,(u-.5)*width]
    const c=p(j/24),d=p((j+1)/24)
    b.surface([c,d,[d[0],y+.624,d[2]],[c[0],y+.624,c[2]]],tex('galleryN'),[[j/24,0],[(j+1)/24,0],[(j+1)/24,1],[j/24,1]])
    b.beam([c[0],y+.628,c[2]],[d[0],y+.628,d[2]],.085,0xb08660)
  }
}

export function twinPilaster(b,i,side,z,top,spring,nome,corner=false,shaftOnly=false) {
  const upper=top-1.171,base=nome?.838:1.721
  const low=nome?'redN':'pillarL',cap=nome?'pillarN':'acanthusL'
  if(corner){
    b.wall(-.079,.046,z,.457,2.089,tex('tileL'))
    b.wall(-.071,2.138,z,.469,upper-2.138,tex('sideL'))
    b.wall(-.072,upper,z,.518,1.086,tex(cap))
  }else{
    if(!nome&&i===0)loretoPier(b,z,side)
    else b.wall(-.388,base,z,.658,upper-base,tex(low,0xffffff,null,nome?1:1.45))
    b.wall(-.496,upper,z,.777,1.086,tex(cap,nome?0xfffdfb:0xffedd1,null,nome?1:2.018))
  }
  if(!nome){
    if(i!==0&&!corner){
      b.wall(-.477,.093,z,.738,1.229,tex('tileL'))
      lintel(b,-.194,1.283,z,.921,.416,.383,pale)
    }
    if(i===0){
      const head=side<0?'bustLL':'bustLR'
      b.disc(-.093,10.186,side*1.982,.295,.306,tex(head,0xe0dbd1,null,1.53),20)
      b.ring(-.121,10.186,side*1.982,.373,.383,.081,.082,gilt,20)
    }
  }
  if(shaftOnly)return
  const half=nome?(i%2?3.83:i===0?5.11:4.53):i%2?4.24:4.49
  if(!corner)b.wall(-.42,base,side*(half/2+.145),.225,spring-base-.29,tex(nome?'malachiteN':'greenL'))
}
