// Orthogonal vault system. The seventeenth-century upper nave has a
// flattened barrel and lunettes. The medieval aisle caps are four webs
// bounded by diagonal ribs. The side chapels end in five unequal facets.
import { PI,tex } from '../domes/stonework.js'
import { mix,signs } from './masonry.js'
import { axes,nave,aisle,outside,chapel,choir,tower,barrel,crown,sideSpring } from './plan.js'

const plaster=0xf3ede1,lime=0xf4efe7,rib=0x9b866e
const ease=t=>Math.sqrt(Math.max(0,1-(1-t)**2))
const pt=(a,b,s)=>[mix(a[0],b[0],s),mix(a[1],b[1],s)]
const polar=(center,r,a)=>[center[0]+r*Math.cos(a),center[1]+r*Math.sin(a)]

// Spandrel-to-crown fan from an arbitrary convex polygon perimeter. A rib
// joins the springing at every corner to the keystone above centre.
function webs(b,border,center,y,rise,medieval,closing){
  const apex=y+rise
  for(let i=0;i<border.length;i++){
    const start=border[i],end=border[(i+1)%border.length]
    const cap=closing&&i===border.length-1
    const zHeight=(s,t)=>{
      const edge=1-Math.abs(2*s-1)
      const crownHeight=(cap?1:medieval?.892:.779)*rise
      return y+rise*ease(t)+crownHeight*ease(edge)*(1-ease(t))
    }
    const at=(s,t)=>{
      const p=pt(pt(start,end,s),center,t)
      return [p[0],zHeight(s,t),p[1]]
    }
    b.grid(8,10,at,medieval?lime:plaster)
    const chord=t=>{
      const q=pt(start,center,t)
      return [q[0],y+rise*ease(t)-.042,q[1]]
    }
    if(medieval){
      b.rail(13,chord,.121,rib,.159)
      b.rail(13,t=>{const p=chord(t);p[1]-=.097;return p},.053,0x977559,.071)
    }
  }
  if(medieval){
    b.cylinder(...center,apex-.224,apex+.042,.408,rib,12,.447)
    b.cylinder(...center,apex-.274,apex-.218,.34,0xd3bf99,12)
    b.bead(center[0],apex-.28,center[1],.176,0xaf9668,8,.093)
  }
}

function sideVault(b,x0,x1){
  for(const s of signs){
    const a=(aisle-.11)*s,z=(outside+.12)*s
    const pts=[[x0,a],[x1,a],[x1,z],[x0,z]]
    const centre=[(x0+x1)/2,(a+z)/2]
    webs(b,pts,centre,sideSpring,5.321,true,false)
    // Transverse arches at each bay joint.
    const at=t=>[x1,sideSpring+4.755*ease(1-Math.abs(2*t-1)),mix(a,z,t)]
    b.rail(22,at,.166,0xa18f76,.187,[1,0,0])
  }
}

function top(b,x0,x1,cy){
  const h=crown-barrel
  const at=(u,v)=>{
    const a=PI*u,trans=-Math.cos(a),s=(v-.5)*2
    const side=h*.811*Math.sqrt(Math.max(0,1-s*s))
    return [mix(x0,x1,v),barrel+Math.max(h*Math.sin(a),side),trans*(nave+.14)]
  }
  b.grid(32,16,at,plaster)
  // The nave plaster has flush transverse bands. No stone diagonal ribs
  // cross this ceiling following the replacement of the 1679 vault.
  b.grid(24,1,(u,v)=>{
    const p=at(u,1);p[0]-=.125*v;p[1]-=.025
    return p
  },0xe1d9c8)
  if(cy){
    // The last circular boss is visible just below the eagle in the
    // 2017 upright exposure. Its centre projects to (250,152) at 500 px.
    const eastern=x1>49
    b.cylinder(eastern?48.271:(x0+x1)/2,0,crown-.093,crown+.02,eastern?.234:.121,0x867d6a,12)
  }
}

export function vaults(b){
  const bays=[tower-.156,...axes,choir[1][0]]
  for(let k=0;k<bays.length-1;k++){
    top(b,bays[k]-.038,bays[k+1]+.029,k>0)
    if(k<6)sideVault(b,bays[k],bays[k+1])
  }
  for(const sign of signs){
    const c=chapel(sign),center=[46.16,sign*9.994]
    webs(b,c,center,sideSpring,5.277,true,false)
  }
  // The choir ends with four radiating webs. A concealed vertical return
  // at the junction with the last barrel bay closes the change of section.
  const ends=choir.slice(1,-1)
  webs(b,ends,[50.704,0],barrel,crown-barrel,false,true)
  const x=ends[0][0]
  b.grid(28,1,(u,v)=>{
    const z=(u-.5)*2*nave
    const h=barrel+(crown-barrel)*Math.sqrt(Math.max(0,1-(z/nave)**2))
    return [x+.047,mix(h-.085,crown+.271,v),z]
  },plaster)
  // Coat of arms as visible in the central vault in Uoaei1's photograph.
  const cx=42.196,rx=2.441,rz=1.837
  const point=(u,v)=>{
    const a=2*PI*u,r=v*(1+.058*Math.sin(10*a))
    return [cx+rx*Math.cos(a)*r,crown-.171-.387*r*r-.246*Math.sin(a)**2*r*r,rz*Math.sin(a)*r]
  }
  b.grid(50,5,point,tex('imperial'),(u,v,p)=>[.5+(p[2]/rz)*.439,.5-(p[0]-cx)/rx*.46])
  b.rail(60,t=>point(t,1),.028,0xb49663)
  // ČT 04:53. One plain round boss separates the eagle from the western
  // medallion. Only the scalloped contour and concentric borders of that
  // second badge are legible. Leave the unverified heraldry unpainted.
  const pivot=27.561
  const contour=(u,v)=>{
    const a=2*PI*u,r=v*(1+.05*Math.cos(10*a))
    return [pivot+1.98*Math.cos(a)*r,crown-.29-.347*r*r-.203*Math.sin(a)**2*r*r,1.857*Math.sin(a)*r]
  }
  b.grid(60,5,contour,0x634036)
  for(const [r,d,tone]of [[.46,.052,0xb78455],[.65,.066,0x926447],[.815,.072,0x543528],[1,.041,0xbb9159]]){
    b.rail(60,t=>contour(t,r),d,tone)
  }
  b.cylinder(34.841,0,crown-.14,crown+.02,.445,0x564131,24)
}
