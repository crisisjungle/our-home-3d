// Sculpture on the two splayed windows. All three upper supports,
// lower tabernacle and carved foot use the same local lens as the
// adjoining stones. Do not reuse the north projection on the south.
import {CAND,INCLINED_STONE,TAU,marble,trim,lintel} from './stone.js'
import {figures} from './apseJambs.js'
import atlas from './inclined.json' with {type:'json'}
import wall from '../inside/ambulatory/opening.json' with {type:'json'}

const pixel=atlas.width/1024
// Where the tree hides the lower right, the mounted plate contains
// Zairon's oblique Chor 3. Reproject that small area with its own eye.
// See scripts/europe/apsePiers/plates.json, 47, in the V21 basis.
const alternate=[-7.14625301,-6.6731787,34.92860559]
const shelves=[
  [[131,1895],[893,1893],[131,1896],[879,1894]],
  [[131,1369],[892,1360],[129,1369],[892,1373]],
  [[131,935],[893,928],[129,933],[890,925]]
]
const sample=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n))
const clamp=x=>Math.min(1,Math.max(0,x))
function projector(side,col,bottom){
  const [a,c,d]=side===0?atlas.south.eye:col===3&&bottom?alternate:atlas.north.eye
  const x=u=>(u+.5-512)*pixel
  const y=v=>atlas.high-(v+.5)*pixel
  return {
    point(u,v,z){
      const k=(d-z)/(d-atlas.d)
      return [a+(x(u)-a)*k,c+(y(v)-c)*k+wall.sill,z-wall.z]
    },
    uv([u,h,z]){
      const k=(d-atlas.d)/(d-z-wall.z)
      return [clamp(.5+(a+(u-a)*k)/atlas.width),clamp((c+(h-wall.sill-c)*k-atlas.low)/(atlas.high-atlas.low))]
    }
  }
}

function carve(b,side,lens){
  const kind=INCLINED_STONE+side/2
  return (rows,col=0xffffff)=>{
    let j=b.uv.length
    b.skin(rows,col,kind,false)
    for(const row of rows)for(const p of row){
      const uv=lens.uv(p)
      b.uv[j]=uv[0]
      b.uv[j+1]=uv[1]
      j+=3
    }
  }
}

function volume(b,draw,lens,[name,d,r,points]){
  const ribs=name==='wing'||name==='robe'||name==='hem'
  const n=b.level===2?ribs?14:10:b.level?6:4
  const front=[],back=[]
  const stride=b.level===2?1:b.level?2:3
  for(const [k,[v,l,h]] of points.entries()){
    if(k%stride&&k!==points.length-1)continue
    const w=(h-l)*.5,m=l+w
    // Taper at the ends as well as on narrow portions of a limb.
    const s=r*Math.min(1,Math.sqrt(w*pixel*1.22/r))
    const row=(t,rear)=>{
      const a=(t-.5)*Math.PI
      const q=Math.sin(a),lift=Math.cos(a)
      const crease=ribs&&b.level===2?.0125*Math.sin(13*q+v*.043):0
      const z=d+lift*(rear?-s:s+crease)
      return lens.point(m+(rear?-q:q)*w,v,z)
    }
    front.push(sample(n,t=>row(t,false)))
    back.push(sample(b.level?5:3,t=>row(t,true)))
  }
  // Only the observed half has photographic colour. Return it to
  // plain marble behind the arris. No reflected faces at the back.
  draw(front)
  b.skin(back,lintel,CAND,false)
  for(const i of [0,front.length-1]){
    const ring=front[i].concat(back[i].slice(1,-1))
    for(let j=2;j<ring.length;j++)b.face(ring[0],ring[j-1],ring[j],null,marble,CAND)
  }
}

function seat(b,draw,x,y,z,width,profile,n=6){
  const h=.5*width
  const shell=profile.map(([dy,k])=>Array.from({length:n+1},(_,i)=>{
    const a=TAU*i/n
    return [x+h*k*Math.sin(a),y+dy,z+h*k*.899*Math.cos(a)]
  }))
  // Keep the corners of the polygonal shelf sharp.
  for(let i=0;i<n;i++)draw(shell.map(row=>[row[i+1],row[i]]))
  for(const i of [0,shell.length-1]){
    const q=shell[i]
    for(let j=2;j<n;j++)b.face(q[0],q[j-1],q[j],null,lintel,CAND)
  }
}

function pedestal(b,draw,x,y,z,top,col){
  const width=col===3?.548:.528
  // A stone key carries the full load back into the deep cove.
  b.shaft(x,y,z-.207,[[-.227,.101,lintel,.182],[-.172,.153,lintel,.204],[-.018,.156,lintel,.198]],6)
  const layers=top&&col>=2?
    [[.018,.886],[-.104,.902],[-.128,1.01],[-.156,1.002],[-.181,.887],[-.241,.937],[-.287,.808]]:
    [[.021,.868],[-.057,.89],[-.105,1.034],[-.138,.969],[-.156,.849],[-.201,.873],[-.227,.783]]
  seat(b,draw,x,y,z,width,b.level?layers:[layers[0],layers[2],layers.at(-1)])
  if(top)return
  const h=y-.208
  seat(b,draw,x,h,z,.45,[[0,.93],[-.137,.974],[-.269,.741],[-.415,.23]])
  if(!b.level)return
  // Inward curling leaf lobes under the first shelf.
  for(let j=0;j<5;j++){
    const angle=(j-2)*.79
    const size=.071+.019*Math.cos(2*j+col)
    const X=x+Math.sin(angle)*.166,Z=z+Math.cos(angle)*.166
    draw(sample(4,v=>sample(7,t=>{
      const a=(.09+.82*v)*Math.PI,r=Math.sin(a)*size
      const dx=Math.sin(TAU*t)*r,dz=Math.cos(TAU*t)*r
      return [X+dx,h-.137+size*1.83*Math.cos(a)-j*.011,Z+dz]
    })))
    if(b.level===2)b.pin(X,h-.299-j*.009,Z,.144,.024,.045,lintel,5)
  }
}

// A turreted canopy over the lowest figure, a pendant pointed arcade
// at the next two levels. Different facings meet at a central arris.
function canopy(b,draw,x,y,z,castle,col){
  const n=6,w=.517
  const h=castle?1.013:col<2?.952:.908
  const pitch=TAU/n
  b.shaft(x,y,z-.213,[[h*.43,.094,lintel,.17],[h*.553,.135,lintel,.223],[h*.865,.133,lintel,.219]],6)
  if(castle){
    seat(b,draw,x,y,z,w,[[.03,1.076],[.083,1.065],[.109,.902],[.644,.879],[.7,.793],[.735,.747]])
    seat(b,draw,x,y,z,w*.564,[[.719,.996],[.934,.966],[.964,1.093],[1.066,.479],[1.125,.24]])
  }else{
    seat(b,draw,x,y,z,w,[[h*.364,.765],[h*.475,.877],[h*.535,.97],[h*.589,1.041],
      [h*.652,.978],[h*.764,.852],[h,.971]])
  }
  const X=i=>x+w*.5*Math.sin(i*pitch)
  const Z=i=>z+w*.48*Math.cos(i*pitch)
  for(let i=-2;i<2;i++){
    const ax=X(i),az=Z(i),dx=X(i+1)-ax,dz=Z(i+1)-az
    const pt=(u,t,r=1)=>[x+(ax+u*dx-x)*r,y+t,z+(az+u*dz-z)*r]
    const first=castle?.079:.017,last=castle?.629:.571*h
    const top=t=>first+(last-first)*(.24+.61*(1-Math.pow(Math.abs(2*t-1),.66)))
    // Preserve the shape of the open cusps at oblique views.
    const m=b.level===2?10:4
    draw([0,1].map(a=>sample(m,t=>pt(t,a?last:top(t)))))
    if(!b.level)continue
    for(const j of [0,1]){
      const p=pt(j,first)
      if(!j)b.shaft(p[0],y,p[2],castle?
        [[0,.021],[.06,.028],[.34,.021],[.687,.03],[.722,.04],[.883,0]]:
        [[-.041,0],[.034,.053],[.092,.031],[last-.028,.037],[last+.062,.044]],5,marble)
      if(b.level===2){
        const s=sample(5,t=>pt((j+t)*.5,top((j+t)*.5)+.016,1.05))
        for(let k=1;k<s.length;k++)b.rod(s[k-1],s[k],.016,trim,4)
      }
    }
    if(castle&&b.level===2){
      for(const j of [.18,.82]){
        const [u,,d]=pt(j,.634,.82)
        b.shaft(u,y,d,[[.619,.034],[.79,.039],[.813,.05],[.914,.011]],5,lintel)
      }
    }
  }
}

export function jambFigures(b,side){
  for(let col=side;col<side+2;col++){
    for(let tier=0;tier<3;tier++){
      const lens=projector(side,col,tier===0),draw=carve(b,side,lens)
      const [u,v]=shelves[tier][col]
      const [x,y,z]=lens.point(u,v,.565)
      const parts=figures[tier][col]
      for(const part of parts){
        if(b.level===0&&!['torso','robe','head','leg','wing','foot'].includes(part[0]))continue
        if(b.level===1&&part[0]==='fold')continue
        volume(b,draw,lens,part)
      }
      pedestal(b,draw,x,y,z,tier,col)
      if(tier){
        canopy(b,draw,x,y-(col>=2?1.138:1.144),z,false,col)
      }else{
        const start=[1728,1725,1731,1731][col]
        canopy(b,draw,...lens.point(u,start,.547),true,col)
      }
    }
  }
}
