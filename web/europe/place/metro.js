import * as T from 'three'
import {workshop} from '../inside/stone.js'

// Metro access positions are at the nose of the top step, relative to the
// cathedral's west door. The street is modelled up to the covered landings.
// node, x, z, down vector, opening length, width, exposed treads, centre rail
const thresholds=[
  [9346398995,-103.63,28.97,-1,0,7.36,4.04,20,true],
  [9346399000,-103.5,-29.34,-1,0,7.72,4.2,20,true],
  [9346418107,-44.46,-37.02,1,0,6.73,2.94,18,false],
  [9346418109,-39.09,32.26,0,1,4.2,2.82,11,false],
  [9346418110,-58.10,32.28,0,1,4.2,2.82,11,false],
  // OSM 1013060040, from the upper landing towards 206763907.
  // The top flight has 21 treads. The lower five are below the canopy.
  [9346358141,33.034,-46.58,-.99990212,.0139906,7.00469,2.996,21,false]
]
export const wells=thresholds.map(([id,x,z,a,b,len,w,n,centre])=>({
  id,x,z,a,b,len,w,n,centre,cx:x+.5*len*a,cz:z+.5*len*b,
  rx:.5*(len*Math.abs(a)+w*Math.abs(b)),rz:.5*(len*Math.abs(b)+w*Math.abs(a))
}))
const steel=0x58534f,rail=0xb02017
function stationSign(){
  const c=document.createElement('canvas')
  c.height=256;c.width=768
  const g=c.getContext('2d')
  g.fillStyle='#19191a';g.fillRect(0,0,768,256)
  g.fillStyle='#ac150b';g.fillRect(7,80,754,137)
  g.fillStyle='#e2b20c';g.fillRect(7,222,754,22)
  g.textAlign='center';g.font='500 84px Arial';g.fillStyle='#fff';g.fillText('DUOMO',371,179)
  g.font='bold 39px Arial';g.fillText('M 1     M 3',383,54)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  return new T.MeshBasicMaterial({side:T.DoubleSide,map})
}
export function metro(group,mats){
  mats.sign=stationSign()
  const kit=workshop(mats,'Duomo · 地铁口')
  for(const {id,x,z,w,a,b,n,len,centre} of wells){
    const angle=Math.atan2(b,a),half=w/2
    function pt(d,y,s=0){return [x+d*a-b*s,y,z+d*b+a*s]}
    function box(d,y,s,l,h,u,tint,mat='stone'){
      kit.box(mat,...pt(d,y,s),l,h,u,tint,angle)
    }
    function pipe(points,rad,col=rail){kit.rib('stone',points,rad,col,8)}
    const tread=(len-.74)/n,drop=n*.166
    for(let i=0;i<n;i++){
      const u=i/n,col=new T.Color(0x978b7f).multiplyScalar((1-u*.9)**1.55).getHex()
      box((i+.5)*tread,-.166*(i+2),0,tread+.003,.166,w,col,'granite')
      box(i*tread+.016,-.166*(i+1)+.002,0,.033,.008,w,0x807668)
    }
    box(len-.37,-drop-.19,0,.76,.2,w,0x423832)
    box(len+.05,-drop-.18,0,.12,drop+.66,w+.38,0x201c1c)
    box(len+.05,.44,0,.22,.08,w+.42,0x878073,'granite')
    const header=Math.min(drop-.24,.99)
    kit.grid('sign',1,1,(u,v)=>[...pt(len-.023,-header+.19+v*(header-.23),(u-.5)*w*.79),u,v])
    for(const s of [-1,1]){
      const h=s*(half+.08)
      box(len*.5,-drop-.16,h,len,drop+.56,.18,0x635d55,'granite')
      box(len*.5,.38,h,len,.106,.235,0xb9afa1,'granite')
      const bars=Math.ceil(len/1.52)
      for(let j=0;j<=bars;j++)pipe([pt(j*len/bars,.47,h),pt(j*len/bars,1.03,h)],.027,steel)
      pipe([pt(0,.75,h),pt(len,.75,h)],.025,steel)
      pipe([pt(.02,.99,h),pt(.1,1.054,h),pt(len,1.054,h)],.045)
    }
    for(const k of centre?[-1,0,1]:[-1,1]){
      const h=k*(half-.13)
      const end=tread*n
      const bars=Math.ceil(end/1.82)
      for(let j=0;j<bars;j++){
        const d=(j+.3)*end/bars
        pipe([pt(d,-drop*d/end-.31,h),pt(d,.94-drop*d/end,h)],.025,steel)
      }
      pipe([pt(-.12,.91,h),pt(.08,.91,h),pt(end,.91-drop,h),pt(len,.91-drop,h)],.043)
    }
    pipe([pt(len,1.054,-half-.072),pt(len,1.054,half+.072)],.044)
    pipe([pt(len,.75,-half-.072),pt(len,.75,half+.072)],.023,steel)
    // A small enamel M faces the approach.
    const north=id===9346358141
    const side=north?-half-.143:half+.092,d=north?len-.023:.3
    pipe([pt(d,0,side),pt(d,3.36,side)],.046,0x404647)
    box(d,2.65,side,.122,.845,.845,0xe7e5dc)
    box(d,2.679,side,.142,.787,.787,0xb7100d)
    for(const r of [-1,1]){
      const q=[[-.302,2.78],[-.176,3.358],[.014,2.78],[.161,3.358],[.308,2.78]]
      for(let i=0;i<q.length-1;i++){
        const [m,y]=q[i],[j,v]=q[i+1]
        kit.quad('stone',pt(d+.073*r,y,side+m-.046),pt(d+.073*r,y,side+m+.046),
          pt(d+.073*r,v,side+j+.046),pt(d+.073*r,v,side+j-.046),0xffffff)
      }
    }
  }
  kit.finish(group)
}
export function metroHeight(x,z){
  for(const {cx,cz,a,b,len,w} of wells){
    const u=x-cx,v=z-cz
    if(Math.abs(u*a+v*b)<len/2+.28&&Math.abs(v*a-u*b)<w/2+.28)return 1.1
  }
  return -Infinity
}
export function wellShader(milan){
  const pair=(a,b)=>'vec2('+a.toFixed(4)+','+b.toFixed(4)+')'
  const list=wells.map(({cx,cz,a,b,len,w})=>{
    const d='(courtAt-'+pair(milan.x+cx,milan.z+cz)+')'
    const uv='vec2(dot('+d+','+pair(a,b)+'),dot('+d+','+pair(-b,a)+'))'
    return 'if(all(lessThan(abs('+uv+'),'+pair(len/2,w/2)+')))discard;'
  })
  return 'if (excavated && all(lessThan(abs(courtAt-'+pair(milan.x-40,milan.z)+'),vec2(76.,50.)))){\n'+list.join('\n')+'\n}'
}
