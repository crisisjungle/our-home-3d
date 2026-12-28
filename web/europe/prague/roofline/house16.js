// Mostecká 47/16. The first line in the city model is the gutter,
// not the face of the pink gable. S95 is registered to the IPR 2023
// elevation. Keeping the shop level fixed also keeps its door reachable.
import {frame,mix} from '../vitus/mesh.js'
import fit from './attic.json' with {type:'json'}

export const street=frame([-394.97,-101.59],[-387.38,-99.32])
function sample(table,u){
  let i=1
  while(i+1<table.length&&u>table[i][0])i++
  const [a,c]=table[i-1],[b,d]=table[i]
  return mix(c,d,(u-a)/(b-a))
}
const setBack=[[-320,-.438],[-311,-.453],[-210,-.463],[-197,-.597],[-155,-.652],
  [-132,-.671],[-33,-.655],[-21,-.596],[-15,-.546],[-11,-.387],[-7,-.177],
  [0,.064],[6,.037],[14,-.068],[24,-.179],[41,-.29],[66,-.382],[91,-.427],
  [450,-.416],[675,-.386],[774,-.316],[1000,-.343]]
const set47=table=>table.map(q=>q[0])
export function face47(){
  // S95 is oblique under the zinc. Anchor its dark strip to the gutter
  // measured in the 2023 elevation instead of stretching it up the fascia.
  const vertical=fit.vertical.flatMap(p=>p[0]===0?[[-15,21.087],[-11,20.916],[-7,20.846],p,[6,20.699]]:[p])
  function point(u,v,d=.114){
    const t=sample(fit.horizontal,u)
    const top=Math.max(0,Math.min(1,(-v-176)/34))
    const lip=Math.max(0,1-Math.abs(v)/36)
    const inset=sample(setBack,v)+mix(-.292,-.205,top)*(t-.22)+lip*(.173*t-.08)
    const z=inset+d-.114
    return street(t*street.w,sample(vertical,v),z)
  }
  return {point,u0:0,u1:1000,du:street.w/1000,dv:.01328,joins:set47(fit.horizontal),
    heights:[...set47(vertical),...set47(setBack)]}
}

// Leave the 2009 rear court, fire wall and edge of 48/14 intact.
// The front shell is separately aligned by face47 using S95. Retire
// the 2009 crest in the picker too: its old eave was 1.17 m too high.
export function strip47(meshes,owner,points){
  const removed={}
  for(const key of ['wall3','wall7','roofs','clayRidge']){
    const m=meshes[key]
    if(!m)continue
    let count=0
    for(let i=0;i<m.owners.length;i++){
      if(m.owners[i]!==owner||m.superseded?.[i])continue
      const p=points(m,i)
      const near=p.some(([x,y,z])=>x> -395.2&&x< -387.17&&z> -106.5&&z< -99&&y>20.78)
      if(!near)continue
      if(key==='wall7'&&p.some(([x,y])=>y<22.3||x> -388.14))continue
      m.superseded??=new Uint8Array(m.owners.length)
      m.superseded[i]=1
      if(key==='roofs'){
        m.retired??=new Uint8Array(m.owners.length)
        m.retired[i]=1
      }
      count++
    }
    removed[key]=count
  }
  if(removed.roofs!==14||removed.wall3!==4||removed.wall7!==9)
    throw Error('47/16 pitch changed '+JSON.stringify(removed))
  return removed
}

export function reveal47(b,point,profile){
  // S95 shows a narrow pilaster below the raking cornice. The
  // short scroll returns into the peach plaster, not the dark gutter.
  // Follow each re-entrant tip so the two returns also cover at grazing
  // angles, without stretching one photographic pixel into a black band.
  for(let i=1;i<profile.length;i++){
    const [a,c]=profile[i-1],[x,y]=profile[i]
    if(c< -206&&y< -206)continue
    const edge=(s,t)=>{
      const u=mix(a,x,s),v=mix(c,y,s)
      return point(u,v,mix(.196+(v>=-15?.114:0),a>=800?-.181:-.516,t))
    }
    const n=Math.max(2,Math.ceil(Math.max(Math.abs(x-a),Math.abs(y-c))/9))
    b.grid('house16',n,1,edge,(s,t)=>[.298+.043*t,1-(188+41*s)/1321],[1.128,0,.14])
  }
  const depth=(u,h)=>street(street.w*u,h,-.877)
  for(const u of [0,1]){
    b.grid('house16',1,46,(s,t)=>{
      const v=mix(1017,-8,t),p=point(u*1000,v)
      // The front door surround returns into the party wall.
      return s?street(street.w*u,p[1],.019):p
    },(s,t)=>[u?.966-.018*s:.016+.011*s,1-(321+mix(1017,-8,t))/1321],[.609,0,.17])
  }
  b.grid('house16',8,1,(s,t)=>t?depth(s,7.215):point(1000*s,1021), (s,t)=>[s,.015+.011*t],[.41,0,.13])
}
