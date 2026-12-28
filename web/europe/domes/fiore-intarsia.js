// Nave floor. RP-P-OB-39.191 for order and spacing, OPA 9425 for material,
// Chabe01 (2022), Txllxt TxllxT (2010), Zairon (2023) for the actual stones.
// All local texture coordinates reference one real photographed pavement.
// See scripts/europe/domes/intarsia.py for camera fits and control points.
import { PI, TAU, tex } from './stonework.js'
import { annulus, pair, slab } from './sanctuary.js'

const pale=0xdccdb6,ink=0x302f2a,red=0x613932
const tan=Math.tan(PI/8)
const polar=(a,r)=>[Math.sin(a)*r,Math.cos(a)*r]
const photo=(name,gain)=>tex(name,0xfffafa,null,gain)
const xy=([x,z],y=0)=>[x,y,z]
const ring=(a,b,r,s)=>[polar(a,r),polar(b,r),polar(b,s),polar(a,s)]
const rotate=([x,z],a)=>[x*Math.cos(a)+z*Math.sin(a),z*Math.cos(a)-x*Math.sin(a)]
const squareUV=([u,v],r)=>[.5+.5*u/r,.5-.5*v/r]
const boxUV=(x,z,u,v)=>([a,d])=>[(a-x)/(u-x),1-(d-z)/(v-z)]

// The first pavement is divided into radial fans of unequal length. The
// black keys really split along their long sides. Their ends do not run
// through to the neighbour as an uninterrupted series of octagons.
export function firstBay(b,cx){
  const medallion=photo('fiLabCore',.997)
  const radius=1.37,ap=radius*Math.cos(PI/8)
  const panels=['fiLabA','fiLabB','fiLabC'].map(key=>photo(key,.91))
  const beds=[ap,1.66,2.075,2.535,3.022,3.529,4.068,4.636,5.267,5.91,6.579,7.274,8.087]
  for(let k=0;k<8;k++){
    b.frame(cx,0,k*PI/4,()=>{
      const fan=(t,r)=>[r,0,t*r*tan]
      const p=[fan(-1,ap),fan(1,ap),[0,0,0]]
      b.surface(p,medallion,p.map(([x,,z])=>squareUV(rotate([x,z],PI/8-k*PI/4),radius*1.076)))
      // Three whole motifs and two half motifs along each joint of the octagon.
      for(let j=0;j+1<beds.length;j++){
        const r=beds[j],s=beds[j+1]
        for(let i=-2;i<=2;i++){
          const l=Math.max(-1,i*.5-.25),u=Math.min(1,i*.5+.25)
          const gap=.018
          const t=l+gap,v=u-gap
          const left=i===-2?.5:.02,right=i===2?.5:.98
          const material=panels[(i+j*5+k*3+3)%3]
          b.surface([fan(t,r),fan(v,r),fan(v,s),fan(t,s)],material,[[left,.99],[right,.99],[right,.01],[left,.01]])
          for(const [lo,hi] of [[l,t],[v,u]])b.surface([fan(lo,r),fan(hi,r),fan(hi,s),fan(lo,s)],j%2?pale:0xd1c5b0)
        }
      }
      const r=beds.at(-1)
      b.surface([fan(-1,r),fan(1,r),fan(1,r+.074),fan(-1,r+.074)],ink)
    })
  }
  for(const s of pair)for(const t of pair){
    b.frame(cx+6.831*s,6.831*t,-s*t*PI/4,()=>{
      annulus(b,0,0,-.006,1.013,0,ink,48,0,.497)
      annulus(b,0,0,-.0045,.921,0,pale,48,0,.463)
      annulus(b,0,0,-.002,.673,0,red,40,0,.394)
    })
  }
}

// Right and left portions of the original photographs fall outside the
// lens. Retain the centre, including the OPA monogram. At the outer tips
// use the photographed matching quarter-turn of the same octagon.
function aisleStone(b,cx,z,small){
  const material=photo(small?'fiPetals':'fiScroll',small?1.161:1.32)
  const scale=small?2.257:3.374,extent=small?1.037:1.032
  const map=(x,y)=>[cx-x*scale,.001,z-y*scale]
  const seg=128
  for(let i=0;i<seg;i++){
    const a=i*TAU/seg,c=(i+1)*TAU/seg
    const bound=t=>(small?1.008:.974)/Math.cos(((t+PI/8)%(PI/4))-PI/8)
    const inner=[polar(a,.47),polar(c,.47)]
    const corner=[inner[0],inner[1],polar(c,bound(c)),polar(a,bound(a))]
    const center=[[0,0],inner[0],inner[1]]
    b.surface(center.map(([x,y])=>map(x,y)),material,center.map(v=>squareUV(v,extent)))
    const sector=Math.floor((i+8)/16)%8
    const turn=small?[0,PI,PI/2,0,0,0,-PI/2,PI]:[PI,PI,PI/2,0,0,0,-PI/2,PI]
    b.surface(corner.map(([x,y])=>map(x,y)),material,corner.map(v=>squareUV(rotate(v,turn[sector]),extent)))
  }
}

// The missing row in c0_2 has a split frame, porphyry octagon and a
// pair of narrow bars. See fiore_seams.cjs for the visible limits and
// the small portion sampled from the adjoining side of the same stone.
const seams=photo('fiSeams',1.98)
const seamUV=(x,y,w,h)=>(u,v)=>[(x+u*w)/1024,1-(y+h*v)/640]
function porphyryBorder(b,cx,side){
  const uv=seamUV(8,232,632,272)
  for(const hand of pair){
    const p=[[0,0],[1,0],[1,1],[0,1]]
    b.surface(p.map(([u,v])=>[cx+hand*(2.08+3.106*u),-.006,side*(11.444+1.294*v)]),
      seams,p.map(([u,v])=>uv(u,v)))
  }
}

// Bright panes at the left edge of c0_2, in the north leaf pair of
// the counterfacade. The timber stiles retain their existing position.
export function westDoorLights(b){
  for(const i of [0,1]){
    const uv=seamUV(8+64*i,520,48,96)
    const z=14.263+(i-.5)*1.462
    const p=[[0,0],[1,0],[1,1],[0,1]]
    b.surface(p.map(([u,v])=>[-.158,3.687-1.013*v,z+(u-.5)*.862]),
      photo('fiSeams',1.19),p.map(([u,v])=>uv(u,v)))
  }
}

export function secondAisle(b,cx,z){
  slab(b,cx,z,-.012,17.394,7.008,ink)
  slab(b,cx,z,-.01,17.223,6.84,pale)
  porphyryBorder(b,cx,Math.sign(z))
  for(const s of pair){
    const x=cx+6.037*s
    for(const t of pair){
      if(t*z<0){
        // The end of the floral panel is out of frame. Keep its return
        // separate from the measured row and clear of the transverse seam.
        const v=z+t*2.641
        slab(b,cx+s*6.849,v,-.006,3.308,.717,ink)
        slab(b,cx+s*6.849,v,-.005,3.18,.631,pale)
        slab(b,cx+s*6.268,v,-.003,1.644,.294,red)
        annulus(b,x+s*1.756,v,-.003,.288,.146,ink,8)
        continue
      }
      slab(b,x,z+2.86*t,-.006,4.933,1.064,ink)
      slab(b,x,z+2.86*t,-.005,4.805,.942,pale)
      slab(b,x,z+2.86*t,-.003,2.106,.381,red)
      for(const a of pair)annulus(b,x+a*1.756,z+2.86*t,-.003,.288,.146,ink,8)
      const v=z+2.883*t
      annulus(b,cx+s*2.882,v,-.003,.447,.375,ink)
      annulus(b,cx+s*2.882,v,-.002,.274,0,red)
    }
    aisleStone(b,x,z,true)
  }
  aisleStone(b,cx,z,false)
}

// The central vessel appears at the same spot in 2010 and 2023. The
// profile is a scale estimate. One lug can be seen against its shoulder.
function vessel(b){
  const clay=photo('fiUrnClay',2.77),foot=photo('fiUrnFoot',3.01)
  const pot=[[.006,.212],[.039,.23],[.07,.221],[.134,.263],[.358,.322],
    [.37,.348],[.398,.355],[.411,.344],[.436,.34],[.552,.313],[.638,.272],
    [.662,.23],[.692,.218],[.716,.221],[.736,.242],[.769,.243],[.784,.23]]
  const cord=0x71331e
  annulus(b,0,0,.003,.287,0,0x311a13)
  for(let i=0;i<48;i++){
    const a=i*TAU/48,c=(i+1)*TAU/48
    const u=i%6/6,v=u+1/6
    const r=(theta,j)=>xy(polar(theta,pot[j][1]),pot[j][0])
    for(let j=0;j<pot.length-1;j++){
      const m=j===3?foot:j===8||j===9?clay:[4,5,10,13,14].includes(j)?cord:0x5f2c1b
      const strip=(i%12)/12,s=strip+1/12
      const a0=j===8?0:j===9?.564:0,a1=j===8?.564:1
      const uv=j===3?[[u,0],[v,0],[v,1],[u,1]]:[[strip,a0],[s,a0],[s,a1],[strip,a1]]
      b.surface([r(a,j),r(c,j),r(c,j+1),r(a,j+1)],m,uv)
    }
    const cap=[r(a,16),r(c,16),[0,.784,0]]
    b.surface(cap,photo('fiUrnTop',2.714),cap.map(([x,,z])=>squareUV([z,-x],.231)))
  }
  b.frame(0,0,PI*.873,()=>{
    for(const s of pair)b.beam([.29,.602,s*.031],[.365,.532,s*.032],.039,cord,.042)
    b.beam([.365,.54,-.031],[.365,.54,.031],.041,cord,.043)
    b.wall(.385,.509,0,.084,.098,photo('fiUrnLug',2.73))
  })
}

function star(b){
  // H from fiNav4. Check the entire wedge against the image border and
  // the vessel. Only re-use the non-lettered sectors. The obscured portion
  // of the inscription stays unlettered, including the covered rear edge.
  const check=([x,z])=>{
    const d=1-.0147098*x-.360678*z
    const u=403.074+(439.11*x+1.77*z)/d,v=247.055+(216.745*z+7.21*x)/d
    return u>6&&u<804&&v>8&&v<603&&!(v<213&&u>309&&u<500)
  }
  const tile=photo('fiStar',1.34),rad=2.212
  annulus(b,0,0,0,.245*rad,0,0x321b18,128,0)
  const arcs=[.245,.333,.49,.646,.791,.904,1,1.103]
  for(let j=0;j<arcs.length-1;j++){
    const text=j===3||j===6
    for(let i=0;i<128;i++){
      const p=ring(i*TAU/128,(i+1)*TAU/128,arcs[j],arcs[j+1])
      const corners=p.map(([x,z])=>[-z*rad,0,x*rad])
      let source=p
      if(!source.every(check)&&!text){
        for(const turn of [PI,PI/2,-PI/2,PI/4,-PI/4,3*PI/4,-3*PI/4]){
          const mapped=p.map(v=>rotate(v,turn))
          if(mapped.every(check)){source=mapped;break}
        }
      }
      if(source.every(check))b.surface(corners,tile,source.map(uv=>squareUV(uv,1.117)))
      else b.surface(corners,j===0?0xd8c4a4:pale)
    }
  }
  vessel(b)
}

// The two oblique photographs cannot resolve a full stone in the near
// concentric bands. Register Zairon's close-up at the same red vessel.
// The narrow keystones, octagons and broken lines occupy separate wedges.
// The larger H, saltire and lozenge panels have the order in the engraving.
function measuredCourses(b){
  const pearly=photo('fiMisia',.921),golden=tex('fiMisia',0xe5c599),porphyry=photo('fiPorphyry',1.84)
  const black=photo('fiLeafInk',1.317),red=photo('fiDeep',2.428)
  const trim=photo('fiDash',1.125),round=photo('fiOctagon',1.068),key=photo('fiKey',1.143)
  const slot=PI/8
  function arc(a,c,r,s,m,steps=6,y=0){
    for(let i=0;i<steps;i++){
      const l=i/steps,h=(i+1)/steps
      const corners=ring(a+(c-a)*l,a+(c-a)*h,r,s)
      b.surface(corners.map(v=>xy(v,y)),m,[[l,0],[h,0],[h,1],[l,1]])
    }
  }
  for(let i=0;i<16;i++){
    const a=i*slot
    for(const sign of pair){
      const l=a+sign*.151,r=a+sign*slot*.5
      arc(l,r,2.212*1.103,3.844,(i+sign)%3?pale:pearly,2)
    }
    if(i%2){
      arc(a-.151,a+.151,2.212*1.103,3.43,round)
      arc(a-.151,a+.151,3.43,3.844,trim)
    }else arc(a-.151,a+.151,2.212*1.103,3.844,key)
    for(const [r,s]of [[4.902,5.548],[6.791,7.031]]){
      arc(a-slot*.5,a+slot*.5,r,s,i%2?pearly:pale,8)
    }
    for(const r of [4.944,5.371])arc(a-.153,a+.153,r,r+.059,black,7,.001)
    for(const outer of [false,true]){
      const r=outer?5.548:3.844,s=outer?6.791:4.902
      const w=outer?.149:.153
      const point=([u,v],h=.002)=>xy(polar(a+u*w,r+v*(s-r)),h)
      const poly=(points,m,y)=>b.surface(points.map(p=>point(p,y)),m)
      const rect=(l,d,u,h,m,y)=>poly([[l,d],[u,d],[u,h],[l,h]],m,y)
      arc(a-slot*.5,a+slot*.5,r,s,i%3?pearly:pale,8)
      for(const t of pair){
        const edge=t*w
        arc(a+edge-.012,a+edge+.012,r,s,golden,1,.001)
      }
      if(i%4===2){
        const m=i%8===2?0x756141:0x675045
        for(const t of pair){
          poly([[-.863,.5+.428*t],[.863,.5+.428*t],[0,.5+.09*t]],m)
          poly([[.928*t,.274],[.928*t,.725],[.575*t,.5]],black)
        }
      }else if(outer&&i%4===0){
        rect(-1,.026,1,.966,golden,.001)
        const stone=(scale,h,m)=>{
          const corners=[]
          for(let j=0;j<8;j++){
            const t=(j+.5)*PI/4
            corners.push(point([scale*Math.cos(t),.5+.51*scale*Math.sin(t)],h))
          }
          for(let k=0;k<8;k++)b.surface([point([0,.5],h),corners[k],corners[(k+1)%8]],m,
            [[.5,.5],[.5+.495*Math.cos((k+.5)*PI/4),.5+.495*Math.sin((k+.5)*PI/4)],
             [.5+.495*Math.cos((k+1.5)*PI/4),.5+.495*Math.sin((k+1.5)*PI/4)]])
        }
        stone(.945,.002,pearly)
        stone(.546,.003,i%8?black:porphyry)
      }else if(outer||i%2===0){
        if(!outer)rect(-.858,.062,.858,.933,0xad7551,.001)
        poly([[0,.07],[.684,.5],[0,.931],[-.684,.5]],!outer?pearly:i%4===1?porphyry:black)
        if(!outer)poly([[0,.301],[.331,.5],[0,.71],[-.331,.5]],red,.003)
      }else{
        for(const t of pair)rect(.231*t,.297,.615*t,.721,red,.0016)
        rect(-.071,.024,.071,.401,black,.001)
        rect(-.071,.602,.071,.979,black,.001)
      }
      if(i%4!==2)for(const h of pair)for(const t of pair){
        const v=h<0?.039:.926
        rect(t*.457,v,t*.964,v+.058,black,.0042)
        const edge=h<0?v+.058:v
        rect(t*.872,edge,t*.964,edge-.182*h,black,.0042)
      }
    }
  }
}

// Reflect the clean octant around each documented symmetry axis, always
// using the source taken over that bay. Texture coordinates are the local
// XZ metres in the two rectified planes. The raw photographs have different
// camera heights and differently oriented seams.
function restoredArc(b,third){
  const mat=photo(third?'fiLeaves':'fiRings',third?1.925:1.798)
  const uv=third?boxUV(-6.73,1.32,.243,8.176):boxUV(-2.67,1.73,6.73,8.43)
  const radii=third?[2.223,3.51,4.302,4.979,6.367,7.596,8.509]:
    [7.031,7.377,8.297]
  for(let j=0;j+1<radii.length;j++){
    const s=radii[j],t=radii[j+1]
    for(let k=0;k<8;k++){
      const axis=k*PI/4
      const coord=(a,r)=>polar(a*(third?-1:1),r)
      const local=a=>k%2?PI/4-a:a
      for(let h=0;h<24;h++){
        const a=PI*h/96,c=PI*(h+1)/96
        // The third outer circle is interrupted by a straight inlaid
        // border before the tangent. Clip the last course at that line.
        // Carry the outer scallops to the straight transverse joint.
        // Only the photographed south-east spandrel contains the small
        // inscribed stone. Its extension crosses the 45 degree diagonal.
        const corner=!third&&t>8&&(k===0&&h>=16||k===1&&h<10)
        const edge=a=>{
          const v=local(a),sn=Math.sin(v),cs=Math.cos(v)
          // On the third carpet the slanting limit is the left edge of
          // the rectified picture. Avoid sampling outside the frame.
          if(third){
            const limit=8.196/cs
            if(t<8)return Math.min(t,limit)
            return Math.min(limit,Math.max(t,8.578/(sn+.45*cs)))
          }
          if(t<8)return t
          if(corner){
            const q=axis+a
            return Math.min(8.338/Math.cos(q),8.267/(Math.sin(q)+.17*Math.cos(q)))
          }
          return Math.max(t,Math.min(8.338/cs,5.684/sn))
        }
        const p=[polar(axis+a,s),polar(axis+c,s),polar(axis+c,edge(c)),polar(axis+a,edge(a))]
        if(corner){
          const tile=seamUV(656,232,360,400)
          b.surface(p.map(v=>xy(v)),seams,p.map(([x,z])=>tile((x-3.58)/4,(z-3.16)/5.22)))
          continue
        }
        const st=[coord(local(a),s),coord(local(c),s),coord(local(c),edge(c)),coord(local(a),edge(a))]
        if(third)for(const point of st){
          point[0]=Math.max(point[0],.45*point[1]-8.553)
          point[1]=Math.min(point[1],8.154)
        }
        b.surface(p.map(v=>xy(v)),mat,st.map(uv))
      }
    }
  }
}

function corners(b,third){
  const back=third?0xede1ca:0xdcc9b0
  slab(b,0,0,-.0145,16.712,16.712,ink)
  slab(b,0,0,-.0125,16.54,16.54,back)
  for(const s of pair)for(const t of pair){
    const x=s*6.919,z=t*6.919
    if(third){
      for(const [r,m,d]of [[1.443,ink,-.007],[1.377,pale,-.005],[.972,ink,-.003],[.842,pale,-.002]]){
        annulus(b,x,z,d,r,0,m,56,0)
      }
      slab(b,x,z,.001,1.02,1.02,red)
      slab(b,x,z,.002,.799,.799,photo('fiLeafInk',1.61))
    }else{
      b.frame(x,z,0,()=>{
        const u=(a,c)=>[a*s,-.006,c*t]
        b.surface([u(-1.331,.302),u(.303,-1.344),u(1.131,-1.137),u(1.108,1.13),u(-1.159,1.13)],ink)
        b.surface([[-.97*s,-.004,.259*t],[.245*s,-.004,-.951*t],[.936*s,-.004,.937*t]],back)
        annulus(b,.36*s,.36*t,-.001,.316,0,red,8)
      })
    }
  }
}
export function secondBay(b,cx){
  b.frame(cx,0,0,()=>{
    corners(b,false)
    restoredArc(b,false)
    measuredCourses(b)
    star(b)
  })
}
export function thirdBay(b,cx){
  b.frame(cx,0,0,()=>{
    corners(b,true)
    restoredArc(b,true)
    // The narrow porphyry triangles sit outside the great circle. Project
    // the same corner as the adjacent outer band to keep its seam in place.
    const field=[[-4.83,6.915],[-2.211,6.915],[-2.211,8.193],[-4.83,8.193]]
    for(let i=0;i<4;i++)for(const s of pair){
      const pts=field.map(([x,z])=>xy(rotate([s*x,z],i*PI/2),.0016))
      b.surface(pts,photo('fiCrimson',1.925),field.map(boxUV(-4.834,6.913,-2.21,8.201)))
    }
    // txllxt, c0_4. Preserve the legible portions of the actual inscription
    // in their observed sectors. No lettered piece is repeated.
    const seal=photo('fiSeal',1.04)
    for(let j=0;j<192;j++){
      const a=j*TAU/192,c=(j+1)*TAU/192
      const p=[[0,0],polar(a,2.223),polar(c,2.223)]
      b.surface(p.map(v=>xy(v)),seal,p.map(v=>squareUV(v,2.223)))
    }
  })
}

export function aisleBand(b,x,z,w,third){
  // Register the observed course first, including the transverse joints.
  // The triangular edge of each rectified photo lies beyond these samples.
  const sign=Math.sign(z),mat=photo(third?'fiLeavesEdge':'fiRingsEdge',third?1.819:1.97)
  const lay=(start,end,d,h,ul,ur,v0,v1,m)=>{
    b.surface([[x+start,-.006,sign*d],[x+end,-.006,sign*d],
      [x+end,-.006,sign*h],[x+start,-.006,sign*h]],m,[[ul,v0],[ur,v0],[ur,v1],[ul,v1]])
  }
  const runs=(origin,length,d,h,l,u,v,a,m=mat)=>{
    for(let k=-12;k<=12;k++){
      const left=origin+k*length,right=left+length
      const A=Math.max(-w*.5,left),C=Math.min(w*.5,right)
      const at=t=>!third&&m!==seams&&k%2!==0?u-(t-left)*(u-l)/length:l+(t-left)*(u-l)/length
      if(A<C)lay(A,C,d,h,at(A),at(C),v,a,m)
    }
  }
  if(third){
    runs(-4.158,2.064,8.195,9.467,.121,.85,.988,.164)
    runs(-4.158,2.064,9.467,10.721,.121,.85,.164,.977)
  }else{
    runs(.422,6.028,8.338,10.019,.088,.972,.958,.368)
    runs(1.868,4.378,10.019,10.52,.01,.986,.971,.575,photo('fiWalk',1.97))
    runs(2.064,4.28,10.52,11.444,8/1024,1016/1024,1-8/640,1-216/640,seams)
  }
}
