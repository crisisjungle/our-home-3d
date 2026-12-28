// Details of the falconatura and of the two openings one above the other.
// The lower lights overlook the walking level. The upper openings look
// into the chambers between the vaults (Coronelli et al., fig. 6).
import {arch,curve,oval,marble,trim,lintel,shade,GLASS,CARVE,METAL,TAU} from './stone.js'
import {bud,windowBay} from './carving.js'

const bay=9.6, top=45.98, units=6, step=1.274, half=units*step*.5
const iron=0x5d5753
// Folded tips on the marble palmettes. The central vein is highest
// at the shoulder, where the end of the leaf rolls back on itself.
function petal(b,x,y,z,r,spread,reach,tip,direction=1){
  const d=Math.abs(spread),crown=tip*1.177
  const rows=[]
  for(const [h,w,travel,ridge] of [[.02,.13,.025,.071],[.317,.276,.569,.318],[.621,.419,.949,.359],
    [.851,.403,1.018,.317],[1.013,.274,.873,.239],[1.003,.08,.711,.051]]){
    const ring=[]
    for(let i=0;i<6;i++){
      const a=i*TAU/6
      const px=spread*travel+w*Math.cos(a)
      const py=h*crown*(1-.143*d)+.175*Math.abs(w)*Math.sin(a)
      const pz=direction*(reach*travel+Math.sin(a)*ridge)
      ring.push([x+r*px,y+r*py,z+r*pz])
    }
    rows.push(ring)
  }
  b.skin(rows,d>.73?lintel:marble,CARVE)
}
function palm(b,x,y,z,r,tip){
  const n=b.level===2?7:4
  b.shaft(x,y,z,[[0,r*.54],[.21*r,r*.93],[.44*r,r*.79],[.59*r,r*.56],[.69*r,r*.63],
    [.82*r,r],[1.079*r,r*.839],[1.279*r,r*.484]],n,lintel,Math.PI/4,CARVE)
  if(b.level!==2){
    b.shaft(x,y,z,[[1.179*r,r*.41],[2.04*r,r],[3.15*r,.01]],4,marble,Math.PI/4,CARVE)
    return
  }
  const h=y+r
  for(const s of [-1,1]){
    if(tip){
      petal(b,x,h,z,r,s*1.104,.032,2.031)
      petal(b,x,h,z,r,s*.602,.266,2.161)
    }
    petal(b,x,h,z,r,s*.614,.461,1.726,-1)
  }
  petal(b,x,h,z,r,0,.031,2.32)
  petal(b,x,h,z,r,0,.724,1.694)
}
function pairedArch(b,x,y,w,h,d){
  const a=w*.5
  const line=arch(x,y,w,h,5)
  b.band(line,d,.045,.166,marble,CARVE)
  if(b.level!==2)return
  for(const s of [-1,1]){
    b.band(arch(x+s*a*.5,y-.079,a,.54*a,4),d-.013,.027,.087,trim,CARVE)
    b.pin(x+s*a*.5,y-.196,d,.15,.031,.039,marble,4,CARVE)
  }
}
// Fortepan 12150 clearly shows two paired lights in the first bay. The
// transept in Josef Moser's photograph has three single lights instead.
function atticLight(b,four){
  const w=four?2.344:2.153,a=w*.5,n=four?4:3,span=w/n
  const sill=39.619, spring=42.371, peak=44.077
  const profile=(u,h)=>[[-u,sill],...arch(0,spring,u*2,h,b.level===2?10:4),[u,sill]]
  b.polygon(profile(a,peak-spring),.034,0,0x1e2429,GLASS)
  b.band(profile(a+.06,peak-spring+.062),.157,.094,.328,shade)
  if(!b.level)return
  b.band(profile(a+.155,peak-spring+.17),.165,.087,.341,marble)
  if(b.level===2){
    b.band(profile(a-.022,peak-spring-.036),.236,.036,.184,trim,CARVE)
    b.band(profile(a+.279,peak-spring+.282),.091,.057,.207,lintel)
    for(let j=1;j<=5;j++)b.box(0,sill+j*.586,.073,w,.023,.039,iron,METAL)
  }
  const middle=sill+.807
  for(let j=1;j<n;j++){
    const x=j*span-a
    b.pin(x,sill-.017,.152,spring-sill+.17,four&&j===2?.081:.052,.047,marble,6,CARVE)
    if(b.level===2)b.pin(x,sill+.038,.208,spring-sill+.13,.024,.022,trim,5,CARVE)
  }
  for(let j=0;j<n;j++){
    const x=(j+.5)*span-a
    pairedArch(b,x,middle,span,.53*span,.178)
    pairedArch(b,x,spring-.294,span,.576*span,.178)
  }
  if(four){
    b.pin(0,spring,.155,.802,.089,.056,marble,6,CARVE)
    for(const s of [-1,1]){
      const center=s*a*.5
      for(const h of [middle,spring-.276]){
        b.band(arch(center,h+.05,a,.617,5),.204,.053,.174,marble,CARVE)
        if(b.level===2)b.band(oval(center,h+.44,.147,.129,13),.179,.022,.086,trim,CARVE)
      }
      if(b.level===2){
        b.pin(center,middle+.572,.182,.424,.064,.051,marble,5,CARVE)
        bud(b,center,middle+.875,.186,.073,trim)
      }
    }
  }
  const upper=spring+(four?.575:.131),height=peak-upper-.201
  for(const t of [-1,1])for(const s of [-1,1]){
    const u=(four?.507:.624)*s,v=upper+.502*height
    b.band(curve([0,v+t*height*.5],[u*.242,v+.136*t],[u*.516,v+.058*t],[u,v],5),.176,.046,.155,trim,CARVE)
  }
}
function ogee(b,x,y,z,scale,depth,face){
  if(!b.level)return
  const w=step*.5*scale,close=b.level===2
  for(const s of [-1,1]){
    const k=w*s
    const outline=curve([x+k,y-.074],[x+k,y+.691],[x+.236*k,y+.518],[x,y+.923],close?9:4)
    b.band(outline,z,.092,.263,lintel)
    if(!close)continue
    b.band(outline,z+.12,.032,.102,trim,CARVE)
    b.band(outline.map(([u,v])=>[u,v+.105]),z+.091,.028,.071,shade,CARVE)
    const coil=curve([x,y+.096],[x+.231*k,y-.03],[x+.896*k,y+.03],[x+.69*k,y+.322],5)
    coil.push(...curve([x+.69*k,y+.322],[x+.381*k,y+.525],[x+.203*k,y+.16],[x+.501*k,y+.151],4).slice(1))
    b.band(coil,z-.076,.051,depth,marble,CARVE)
    b.band(curve([x,y+.113],[x+.104*k,y+.36],[x+.482*k,y+.383],[x,y+.636],5),z-.047,.047,depth,trim,CARVE)
  }
  b.pin(x,y+.852,z,.513,.083,.128,marble,5)
  if(close)palm(b,x,y+1.008,z,.097,face)
}
export function clerestory(b,stair=false){
  // Two distinct bands. The lower one projects beyond the upright and
  // screens the walkway. The upper one dies back against the wall.
  const foot=38.521
  const offset=stair*.517,w=bay-2*Math.abs(offset)
  b.box(offset,foot-.136,.143,w,.301,.559,lintel)
  b.box(offset,foot-.276,.191,w,.092,.673,trim)
  b.box(offset,foot+.062,.133,w,.128,.535,marble)
  b.box(offset,foot+1.344,.221,w,.136,.433,trim)
  b.box(0,top-.202,.113,bay,.351,.373,shade)
  if(b.level){
    for(const s of [-1,1])if(s!==-stair)b.box(4.366*s,40.392,.126,.865,11.348,.537,lintel)
  }
  windowBay(b,0,35.272,.016,1.963,2.718,2)
  atticLight(b,stair)
  if(!b.level)return
  for(let i=0;i<units;i++){
    const x=step*(i+.5-units*.5),u=x-step*.5
    ogee(b,x,foot+.098,.336,1,.144,true)
    ogee(b,x,top-1.504,.175,1,.105,false)
    b.box(u,42.804,.098,.132,6.148,.224,lintel)
    b.pin(u,foot+.144,.261,1.149,.101,.089,marble,6)
    if(b.level===2){
      for(const s of [-1,1])b.pin(u+s*.046,39.859,.229,5.907,.038,.046,trim,6,CARVE)
      b.pin(x,top-1.489,.042,.327,.069,.047,shade,5,CARVE)
    }
  }
  for(const s of [-1,1]){
    const x=s*half
    b.box(x,42.687,.111,.179,6.359,.25,lintel)
    if(s!==-stair)b.box(4.328*s,39.238,.224,.967,1.213,.272,marble)
  }
}
