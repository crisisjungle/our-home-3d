import { PI, tex } from './stonework.js'
import { relief } from './carved-relief.js'

const pale=0xc9baaa,stone=0xaa9982,shadow=0x665a51

// The low corbels are attached to the wall. The dark arch openings retain
// the actual masonry behind the ledge as the observer passes to either side.
function trefoil(b,x,y,z,r,depth,m){
  for(let i=0;i<3;i++){
    const a=i===0?-.34:i===1?0:.34
    b.ring(x,y+(i===1?.47:0)*r,z+a*r,r*(i===1?.462:.662),r*.58,
      .071,depth,m,9,i===0?PI*.43:0,i===2?PI*.57:PI)
  }
}

// Opera di Santa Maria del Fiore 9136. The identification as Ottoboni's
// sarcophagus is uncertain. Overall dimensions 2.58 × 2.34 × 0.60 m.
function ottoboni(b,base) {
  const lid=tex('ottoF',0xede6dc,([,y,z])=>[.5+z/2.24,(y-base-1.427)/.913])
  const leg=tex('corbelF',0xe4dfd8,([,y,z])=>[.5+z/.231,(y-base)/.842])
  for(let i=0;i<4;i++){
    b.frame(0,(i-1.5)*.797,0,()=>{
      b.box(-.169,base+.397,0,.262,.775,.162,stone)
      b.box(-.233,base+.52,0,.451,.316,.173,stone)
      b.box(-.315,base+.711,0,.557,.197,.184,pale)
      b.box(-.316,base+.803,0,.589,.081,.235,pale)
      b.wall(-.617,base,0,.216,.836,leg)
    })
    if(i<3)trefoil(b,-.076,base+.824,(i-1)*.797,.381,.463,pale)
  }
  b.box(-.296,base+1.113,0,.512,.163,2.46,pale)
  b.box(-.324,base+1.254,0,.571,.09,2.58,pale)
  b.box(-.255,base+1.357,0,.458,.159,2.164,0x455054)
  b.box(-.31,base+1.488,0,.571,.121,2.231,pale)
  b.box(-.281,base+1.776,0,.51,.512,2.114,pale)
  b.box(-.312,base+2.072,0,.561,.088,2.152,pale)
  b.box(-.251,base+2.184,0,.409,.157,1.72,pale)
  b.box(-.287,base+2.301,0,.517,.078,1.726,pale)
  b.wall(-.608,base+1.427,0,2.24,.686,lid)
  b.wall(-.555,base+2.106,0,1.762,.234,lid)
}

// Tino di Camaino, 1322. Opera 9134 gives a height of 3.92 m and a width
// of 3.05 m. The bishop sits above the carved chest, raised on three lions.
function bishop(b,base) {
  const angels=tex('angelF',0xf1ede6,([,y,z])=>[.5+z/3.05,(y-base-.963)/.902])
  for(let i=-1;i<2;i++){
    const z=1.376*i
    b.box(-.191,base+.551,z,.305,1.087,.179,stone)
    b.box(-.316,base+.912,z,.491,.336,.23,pale)
    b.box(-.342,base+1.04,z,.617,.081,.291,pale)
    b.surface([[-.361,base,z-.094],[-.361,base,z+.094],[-.666,base+1.07,z+.14],[-.666,base+1.07,z-.14]],tex('supF'))
    if(i<1){
      const center=z+.688,r=.608,at=t=>[-.593,base+1.042+Math.sin(t)*.604,center+r*Math.cos(t)]
      b.ring(-.063,base+1.042,center,r,.604,.041,.571,pale,18,0,PI)
      for(let k=0;k<18;k++){
        const p=at(k*PI/18),q=at((k+1)*PI/18)
        b.surface([p,q,[-.593,base+1.814,q[2]],[-.593,base+1.814,p[2]]],angels)
      }
    }
    b.wall(-.614,base+1.042,z,i===0?.169:.176,.779,angels)
    b.box(-.43,base+1.963,i*.99,.369,.227,.19,pale)
    b.wall(-.632,base+1.851,i*.99,.216,.251,tex('lionF'))
  }
  b.box(-.343,base+1.809,0,.634,.119,3.05,pale)
  b.box(-.319,base+2.482,0,.541,.791,2.109,stone)
  for(const y of [2.115,2.851])b.box(-.349,base+y,0,.647,.102,2.228,pale)
  b.wall(-.683,base+2.069,0,2.231,.826,tex('orsoF'))
  b.box(-.338,base+2.936,0,.612,.081,.791,pale)
  relief(b,tex('statueF'),[500,479],[
    [85,212,214],[97,207,244],[123,196,255],[149,213,266],[164,221,265],
    [187,188,301],[217,170,327],[245,162,341],[284,154,349],[311,158,344],
    [343,143,356],[384,142,363],[441,133,368],[445,134,366]
  ],[-.411,base+2.975,0],[249,445],.945/360,.273,pale,1.23)
}

export function westTombs(b){
  b.frame(0,-6.68,0,()=>ottoboni(b,1.34))
  b.frame(0,6.68,0,()=>bishop(b,1.304))
}

// Profiles and inscriptions photographed separately. Widths and heights
// follow the Opera entries 9066, 9069 and 9074. The distances along each
// bay are inferred from the relative setting of the flanking monuments.
export function clipeus(b,z,subject,width=2.4,height=2.4) {
  b.frame(0,z,0,()=>{
    const y=2.671,r=width*.242,l=height-2*r,center=y+l+r
    b.box(-.069,y+l*.5,0,.129,l,width,stone)
    b.wall(-.148,y,0,width,l,tex(subject+'Text',0xece6da))
    b.box(-.069,y+.024,0,.222,.058,width+.074,pale)
    b.box(-.072,y+l-.029,0,.181,.052,width+.038,pale)
    const t=tex(subject+'F',0xece7df,([,h,u])=>[.5+u/(2*r),.5+(h-center)/(2*r)])
    b.ring(-.067,center,0,r,r,.149,.116,t,40)
    b.ring(-.019,center,0,r-.142,r-.142,.042,.137,t,40)
    const f=(i,s)=>[-.045-.173*(1-s*s),center+r*s*Math.sin(i*PI/16),r*s*Math.cos(i*PI/16)]
    for(let i=0;i<32;i++)for(const [lo,hi] of [[0,.24],[.24,.497],[.497,.78]]){
      b.surface([f(i,lo),f(i,hi),f(i+1,hi),f(i+1,lo)],t)
    }
  })
}

// Giovanni del Biondo, San Zanobi, 2.40 × 1.10 m (Opera 9067).
export function biondoPanel(b,x,z) {
  const rows=[[42,254,257],[59,245,267],[72,230,280],[92,225,285],[105,210,303],
    [115,187,324],[138,175,334],[239,169,338],[443,159,347],[451,156,352],
    [516,153,360],[545,158,353],[563,180,326],[574,225,287],
    [591,225,287],[602,236,273],[631,254,258]]
  const p=([y,l,r],right,d)=>[x-d,2.254+(631-y)*2.4/589,z+((right?r:l)-256)*1.1/208]
  const face=tex('biondo',0xffffff,([,y,v])=>[.5+(v-z)/1.1,(y-2.254)/2.4])
  for(let i=1;i<rows.length;i++){
    const a=rows[i-1],c=rows[i]
    b.surface([p(c,0,.13),p(c,1,.13),p(a,1,.13),p(a,0,.13)],face)
    b.surface([p(c,0,0),p(c,1,0),p(a,1,0),p(a,0,0)],shadow)
    for(const j of [0,1])b.surface([p(c,j,0),p(c,j,.13),p(a,j,.13),p(a,j,0)],0x997341)
  }
  for(const s of [-1,1])b.box(x-.11,4.258,z+s*.393,.057,.757,.023,0xc59a5a)
}
