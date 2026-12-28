import register from './pavement/vescovi.json'
import {meridianField} from './meridian/paving.js'
import {mediciFloor} from './medici/inlay.js'
import {archintoFloor} from './nord/inlay.js'
import {eastFloor} from './ambulatory/inlay.js'
// Nave plan in metres (the structural model has a 9.60 m bay).
// In Zairon's two nave views the band axes, measured from the nearest
// red-shell motif, fall at 3.634 and 2.683 tile pitches. The band repeat
// measures 0.495 and 0.520 pitches. See scripts/europe/inlay.py.
const bay=9.6,pitch=bay*3/16,half=bay/16
function spans(a,b,origin){
  const cuts=[a,b]
  for(let k=Math.floor((a-origin)/bay);k<=Math.ceil((b-origin)/bay);k++){
    for(const z of [-half,half]){
      const v=origin+k*bay+z
      if(v>a+1e-5&&v<b-1e-5)cuts.push(v)
    }
  }
  cuts.sort((a,b)=>a-b)
  return cuts.slice(1).map((hi,i)=>{
    const lo=cuts[i],u=(hi+lo-2*origin)/(2*bay)
    return {lo,hi,c:origin+(Math.floor(u)+.5)*bay,band:Math.abs(u-Math.round(u))<.10}
  })
}
function agata(k,x,z){
  // Darafsh (165), from the nave looking south. From this side the arm
  // with the tree is on the left (east). The double fillet is part of
  // the marble, so its four corners are shared with the adjoining tiles.
  // The tiles around the three tomb slabs have a closer repeat at
  // this station. Fit on the black and red flowers, four plaque edges
  // and the two small corner flowers in Darafsh 165 (pavement/aisles.py).
  const r=.5153983,step=1.4405426,origin=x.c+.0334413,centre=23.3979003
  const xs=[x.lo],zs=[z.lo,21.52,22.8518016,z.hi]
  for(const i of [-1,0,1])xs.push(origin+step*i-r,origin+step*i+r)
  xs.push(x.hi)
  for(let a=0;a+1<xs.length;a++)for(let b=0;b+1<zs.length;b++){
    const shield=a%2===1&&b===1
    k.grid(shield?'stemmi':'floor',1,1,(i,j)=>{
      const X=xs[a]+j*(xs[a+1]-xs[a]),Z=zs[b]+i*(zs[b+1]-zs[b])
      if(shield)return [X,0,Z,((5-a)*.5+(12+768*(1-j))/792)/3,(12+768*i)/792,1]
      return [X,0,Z,.25+(Z-centre)/(2*step),.25+(X-origin)/(2*step),1]
    },shield?(a===5?0xe3d3bc:a===3?0xcfbaa5:0xbdac99):0xffffff)
  }
}
// North ambulatory, looking from east to west. In the Arsuffi view a
// full flower touches the wall. The narrow strip continues *under* the
// attached plinth. Do not run a second border along the wall here.
// The coloured joints on the opposite side are only partly visible.
function ambulatoryField(k,s){
  const z0=s<0?-19.34:10.2,z1=s<0?-10.2:19.34
  const xs=s<0?[117.4,125.53,126.73,135.4]:[117.4,125.8,127,135.4]
  for(let i=0;i<3;i++){
    const band=i===1
    k.grid(band?'runner':'floor',1,1,(t,u)=>{
      const x=xs[i]+u*(xs[i+1]-xs[i]),z=z0+t*(z1-z0)
      const d=19.2-s*z
      if(band)return [x,0,z,u,.25+(d-.90291)/1.7408,1]
      // West of the strip there is a black rosette beside the doorway.
      // East: black fields diagonally across from one another about the
      // small four-petalled flower, with red shell motifs in between.
      const east=i===2,X=x-(east?127.21783:124.77),D=d-(east?.90291:2.637)
      const a=(D*.99999459-X*.00329)/3.4816
      const b=(X*.99999459+D*.00329)/3.55828
      return [x,0,z,(east?.75:.25)+a,.25+b,1]
    })
  }
}
// Outer south aisle, the register of bishops. The high black edge,
// the pale discs and the quatrefoils belong to different stone strips.
// Physical joints share a single level with the adjoining pavement.
// See pavement/vescovi.py for controls and reserved measurements.
function registerBay(k,x,z,runner){
  const {origin:[X,Z],step,joint,ctr,repeat}=register
  const fade=t=>{
    const a=Math.max(0,Math.min(t,1))
    return a*a*(3-2*a)
  }
  const rows=runner?[joint,z.hi]:[z.lo,24.,24.78,25.616,26.47,27.29,joint]
  k.grid(runner?'runner':'floor',rows.length-1,16,(s,t)=>{
    const u=x.lo+(x.hi-x.lo)*t,d=rows[Math.round(s*(rows.length-1))]
    // Keep the continuation of the transverse band and the rest of the
    // aisle untouched. Outside the image, relax back to the nave pitch.
    const inline=fade((4.17-Math.abs(u-x.c))/2.6)
    // This corner sits in the shadow of the monument. Attenuate
    // incident light across the last course while retaining glints.
    const shade=1-inline*fade((d-26.31)/1.79)*(.532+.138*fade((d-joint)/.478))
    if(runner){
      const a=.25+(u-x.c)/pitch,b=.25+(u-ctr)/(2*repeat)
      return [u,0,d,(d-joint)*.75/repeat,a+inline*(b-a),shade]
    }
    const v=fade((d-24.0)/3.29)
    const a=.25+(d-z.c)/(2*pitch),b=.25+(u-x.c)/(2*pitch)
    const c=1.25+(d-Z)/(2*step),e=.25+(u-X)/(2*step)
    return [u,0,d,a+v*(c-a),b+inline*v*(e-b),shade]
  })
}
export function intarsia(k){
  function section(x1,x2,z1,z2){
    // All rectangles share their actual edges, even under the presbytery.
    // No floating decal or overlapping depth at a four-way intersection.
    for(const x of spans(x1,x2,1.6))for(const z of spans(z1,z2,0)){
      const cross=x.band,along=z.band
      const dark=x.lo>78.39&&x.hi<116.81?0xf8f5f2:0xffffff
      const westEast=along&&!cross
      const transverse=cross
      const du=westEast?2*half:transverse?pitch:2*pitch
      const dv=transverse?2*half:along?pitch:2*pitch
      const dc=westEast?Math.round(z.lo/bay)*bay:z.c
      const dx=transverse?1.6+Math.round((x.lo-1.6)/bay)*bay:x.c
      // The nearest dark rosette is on opposite rows in the two plates.
      // im52L, V35. A red shell is directly below the niche, and
      // a dark field is one course closer to the viewer (bay35.py).
      const tarchettaBay=Math.abs(x.c-44.8)<.01&&Math.abs(z.c+24)<.01
      const phase=along?.5:((tarchettaBay||x.c<20.8&&z.c<0)?.75:.25)
      const edges=(t,u)=>[x.lo+(x.hi-x.lo)*u,0,z.lo+(z.hi-z.lo)*t]
      const field=!cross&&!along
      const floor=p=>{
        if(field&&Math.abs(x.c-16)<.01&&Math.abs(z.c-24)<.01){
          // V2. The red shell between Visconti's columns is farther back
          // than the default 25.8 m row. Retain the 1.80 m square pitch.
          // The floor shares the same pivot as pavement/build.py.
          return [...p,.25+(15.9079565-p[0])/(2*pitch),.75+(p[2]-27.3633079)/(2*pitch),1]
        }
        if(field&&Math.abs(x.c-25.6)<.01&&Math.abs(z.c+24)<.01){
          // V37. Fit to ln7 without changing the wall plate (bay37.py).
          const u=p[0]-25.728055,v=p[2]+26.283043
          return [...p,.25+(v*.999804+u*.019795)/3.462671,.25+(u*.999804-v*.019795)/3.462671,1]
        }
        if(transverse){
          // The transverse strip passes through the longitudinal one.
          const offset=p[2]/pitch
          return [...p,.5+(p[0]-dx)/dv,.25+offset,1]
        }
        return [...p,phase+(p[2]-dc)/du,.25+(p[0]-dx)/dv,1]
      }
      if(!cross&&Math.abs(x.c-6.4)<.01)meridianField(k,x,z,floor,dark)
      else if(!cross&&Math.abs(x.c-25.6)<.01&&z.lo>19.79&&z.hi<28.86)registerBay(k,x,z,along)
      else if(field&&Math.abs(x.c-83.2)<.01&&Math.abs(z.c+33.6)<.01)archintoFloor(k,x,z,dark)
      else if(field&&Math.abs(x.c-83.2)<.01&&Math.abs(z.c-33.6)<.01)mediciFloor(k,x,z,dark)
      else if(field&&Math.abs(x.c-54.4)<.01&&Math.abs(z.c-24)<.01)agata(k,x,z)
      else k.grid(field?'floor':'runner',1,1,(i,j)=>floor(edges(i,j)),dark)
    }
  }
  section(1.6,116.8,-28.85,28.85)
  section(78.4,116.8,-38.4,-28.85)
  section(78.4,116.8,28.85,38.4)
  section(116.8,117.4,-19.34,19.34)
  section(117.4,135.4,-10.2,10.2)
  eastFloor(k)
  for(const side of [-1,1])ambulatoryField(k,side)
  // A single registered crossing on the west side, never tiled into
  // other bays. The exact bay in the source photograph is not identified.
  k.lathe('iron',11.2,-14.4,[[0,.517],[.008,.517],[.012,.507],[.012,.5],[.007,.485]],64,0x544e4a)
  k.grid('grate',64,1,(u,v)=>{
    const a=u*Math.PI*2,X=v*Math.cos(a),Z=v*Math.sin(a)
    return [11.2+X*.497,.009,-14.4+Z*.497,.5-.491*Z,.5-.491*X,.97]
  })
}
