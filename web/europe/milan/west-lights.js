// West front. Width and sill datums are shared with inside/west.js.
// Both sides of the upper tracery use the same measured perforations.
// Local x runs north to south, z is positive outwards.
import {balcony} from './west-balcony.js'
import {jamb,eggMould} from './west-jambs.js'
import {arch,CAND,METAL,FRONT,GLASS,marble,trim,lintel,shade} from './stone.js'
import atlas from './west-lights.json' with {type:'json'}
import arcade from './west-arcade.json' with {type:'json'}
import returns from './west-returns.json' with {type:'json'}

import {lights,glaze,perforations,stencil} from './west-apertures.js'
export {lights}
const south=lights.south[1]
const [W,H]=atlas.size
export const westPlateHeight=H,westArcadeHeight=arcade.size[1],westReturnHeight=returns.size[1]
const GLASS_WEST=GLASS+.25,REVEAL=FRONT+.25,depth=-1.667
const white=0xffffff,iron=0x222229
const mix=(a,b,t)=>a+(b-a)*t
const uv=(u,v)=>[u/W,1-v/H]

// The original west.webp still maps to the same physical 68 x 48 metres.
// All four plates share a sampler (15 + the sun shadow). No GPU copy of the
// interior glass atlas, and no additional transparent pass.
export function packWest(west,details,cornice,piers){
  const face=west.image,plate=details.image
  if(plate.width!==W||plate.height!==H||face.width!==W||face.height!==1632||
    cornice.image.width!==W||cornice.image.height!==westArcadeHeight||
    piers.image.width!==W||piers.image.height!==westReturnHeight)throw Error('West atlas size')
  const canvas=document.createElement('canvas')
  canvas.width=W
  canvas.height=face.height+H+westArcadeHeight+westReturnHeight
  const ctx=canvas.getContext('2d',{alpha:false})
  // WebGL v=0 is at the bottom. Keep the existing plates and the
  // lead UVs at exactly their old texel offsets from that edge.
  ctx.drawImage(piers.image,0,0)
  ctx.drawImage(cornice.image,0,westReturnHeight)
  ctx.drawImage(face,0,westReturnHeight+westArcadeHeight)
  ctx.drawImage(plate,0,westReturnHeight+westArcadeHeight+face.height)
  // Reassemble only the north ashlar on its original 34 px/m plate.
  // The spaces behind the window surround retain their previous pixels.
  for(const [[u,v,w,h],[x,y,a,b],rotated] of arcade.ashlar){
    ctx.save()
    ctx.translate(x,y+westReturnHeight+westArcadeHeight+(rotated?b:0))
    if(rotated)ctx.rotate(-Math.PI/2)
    ctx.drawImage(cornice.image,u,v,w,h,0,0,rotated?b:a,rotated?a:b)
    ctx.restore()
  }
  west.image=canvas
  west.needsUpdate=true
  details.dispose()
  cornice.dispose()
  piers.dispose()
}

// Build the wall around the eight rectangular seats. Each curved return
// seals its own spandrels. Never hide a decal or a stone box behind glass.
export function seats(b,imprint,x,w,lo,hi,d,span,bottom,top,windows){
  function part(a,c,y0,y1){
    if(c-a<=.00001||y1-y0<=.00001)return
    b.box((a+c)/2,(y0+y1)/2,-d/2,c-a,y1-y0,d,marble)
    const l=Math.max(x-span,a),r=Math.min(x+span,c)
    const s=Math.max(bottom,y0),t=Math.min(top,y1)
    if(l<r&&s<t)imprint(b,l,r,s,t,.032)
  }
  let y=lo
  for(const {axis,r,sill,apex} of windows){
    part(x-w/2,x+w/2,y,sill)
    part(x-w/2,axis-r,sill,apex)
    part(axis+r,x+w/2,sill,apex)
    y=apex
  }
  part(x-w/2,x+w/2,y,hi)
}

function backing(b,window,foot,top,depth){
  const {id,r,sill}=window
  const [u,v,w,h]=atlas.glass[id]
  const a=r+.01
  const sample=(s,y)=>uv(u+.5+s*(w-1),v+.5+(h-1)*(1-(y-foot)/(top-foot)))
  b.face([-a,sill,depth],[a,sill,depth],[a,top,depth],[-a,top,depth],white,GLASS_WEST,
    [sample(0,sill),sample(1,sill),sample(1,top),sample(0,top)])
}

function highBacking(b,q){
  const {win:{id},pane}=q
  glaze(q,(corners,key=id,leaded=false)=>{
    const [u,v,w,h]=atlas.glass[key]
    b.face(...corners.map(([x,y])=>[x,y,-pane]),white,leaded?GLASS+.36:GLASS_WEST,
      corners.map(([,,s,t])=>uv(u+.5+s*(w-1),v+.5+t*(h-1))))
  })
}

function windowsill(b,r,y,z,seat=depth){
  b.face([-r,y,z],[r,y,z],[r,y,seat],[-r,y,seat],lintel,CAND)
}

// The lower windows have their own ironwork on the exterior. The central
// five-column grating and its two concentric arcs can be seen in Wglass.
export function roundLight(b,window){
  const {id,r,sill,apex,axis}=window
  const middle=id==='assunta',spring=apex-r
  const depth=-(window.pane??1.667)
  backing(b,window,middle?18.95:11.937,apex,depth)
  const n=[6,10,18][b.level],z=middle?.248:.064
  const crown=arch(0,spring,2*r,r,n),edge=[[-r,sill],...crown,[r,sill]]
  windowsill(b,r,sill,z,depth)
  for(let i=1;i<edge.length;i++){
    const a=edge[i-1],c=edge[i]
    b.face([...a,z],[...c,z],[...c,depth],[...a,depth],shade,CAND)
    if(i>1&&i<edge.length-1){
      // The inscribed slab is already returned over the central opening.
      const p=[a,c,[c[0],apex],[a[0],apex]]
      const tex=p.map(([x,y])=>[(axis+x)/68+.5,y/48])
      if(Math.abs(c[1]-apex)<1e-7){
        p.splice(2,1)
        tex.splice(2,1)
      }
      b.face([...p[0],.032],[...p[1],.032],[...p[2],.032],p[3]&&[...p[3],.032],white,FRONT,tex)
    }
  }
  b.band(edge,z,.042,.108,trim,CAND,false)
  if(b.level){
    b.band(edge,z-.214,.027,.108,lintel,CAND,false)
    b.band(edge,depth+.074,.052,.147,shade,CAND,false)
  }
  const planes=middle?5:3,horizontal=middle?5:3
  // The exterior bars sit behind the stone arris, before the interior grid.
  const d=middle?-.225:-.283
  for(let i=1;i<planes;i++){
    const u=(i/planes*2-1)*r
    b.box(u,(sill+spring)/2,d,.039,spring-sill,.042,iron,METAL)
  }
  for(let j=0;j<horizontal;j++){
    const y=spring-j*(middle?.968:1.328)
    b.box(0,y,d+.014,2*r,.046,.054,iron,METAL)
    if(b.level===2)for(let i=1;i<planes;i++){
      b.box((i/planes*2-1)*r,y,d+.052,.068,.072,.044,0x5d5550,METAL)
    }
  }
  if(middle){
    balcony(b,uv,REVEAL)
    for(const a of [.2,.598])b.band(arch(0,spring,2*r*a,r*a,n),d,.021,.048,iron,METAL,false)
    for(let i=1;i<6;i++){
      const a=i*Math.PI/6
      const p=t=>[t*r*Math.cos(a),spring+t*r*Math.sin(a),d]
      b.rod(p(.20),p(1),.021,iron,4,.021,METAL)
    }
  }
  if(b.level===2){
    for(let j=0;j<horizontal;j++){
      const y=spring-(j+.5)*(middle?.968:1.328)
      if(y>sill)b.box(0,y,d-.113,r*2,.012,.026,iron,METAL)
    }
    for(let i=0;i<planes;i++)
      b.box(((i+.5)/planes*2-1)*r,(sill+spring)/2,d-.119,.012,spring-sill,.021,iron,METAL)
  }
}

function tracer(b,win,q,edge){
  const {central,Y,front}=q
  const back=-q.pane
  const {faces,points,paths}=perforations(q,edge,b.level)
  const frontFace=points.map(([x,y])=>[x,y,front])
  for(const [a,c,d] of faces){
    b.face(frontFace[a],frontFace[c],frontFace[d],null,white,REVEAL,
      [points[a][2],points[c][2],points[d][2]])
  }
  for(const path of paths){
    // At over 150 m the 76–93 mm return is subpixel. Preserve every
    // perforation, but omit the hidden depth strips on remote lancets.
    if(!b.level)continue
    for(let j=0;j<path.length;j++){
      const [x,y]=path[j],[u,v]=path[(j+1)%path.length]
      b.face([x,y,front],[u,v,front],[u,v,back],[x,y,back],0x685e59,CAND)
    }
  }
  // The full-height stone mullions have a raised roll down their centre.
  // Do not stamp any figure or emblem into the unrecorded southern glazing.
  const rise=Y(central?323:212)-win.sill
  if(b.level)for(const side of [-1,1]){
    const h=q.mullion(side)
    b.pin(h,win.sill,front+.014,rise,.033,.035,lintel,b.level===1?5:8)
  }
  // Iron ties in the close photographs, distinct from the glass plane.
  for(const y of (central?[400,741,802,863]:[103,578])){
    const half=win.width/2
    b.box(0,Y(y),front-.065,half*2,.027,.037,iron,METAL)
  }
  if(!central){
    const y=Y(103)
    b.box(0,y,front+.017,.028,1.75*q.scale,.031,iron,METAL)
  }
}


// Join a pierced slab at z=-.935 to the outer egg-and-dart moulding.
// Each photo is used only for the material between neighbouring profiles.
function surround(b,win,q){
  const {central,toUV,radius,cap,spring,front}=q
  const back=-q.pane
  const {sill,r,apex,axis}=win
  const n=[6,13,27][b.level]
  const outerY=apex-(central?4.014:3.225)
  const outer=arch(0,outerY,2*r,apex-outerY,n)
  const inner=arch(0,spring,radius*2,cap-spring,n)
  const op=central?[494,155,278,536,1207]:[508,486,245,835,1307]
  const ip=central?[503,293,174,555,1207]:[518,612,151,844,1307]
  const contour=([cx,top,w,h])=>arch(cx,-h,2*w,h-top,n).map(([x,y])=>[x,-y])
  const pi=contour(ip),po=contour(op)
  const edge=[[-radius,sill,toUV(ip[0]-ip[2],ip[4])],
    ...inner.map(([x,y],i)=>[x,y,toUV(...pi[i])]),[radius,sill,toUV(ip[0]+ip[2],ip[4])]]
  const isSouth=win===south
  const material=isSouth?FRONT:REVEAL
  const wall=(x,y)=>[(axis+x)/68+.5,y/48]
  const tex=(x,y,u,v)=>isSouth?wall(x,y):toUV(u,v)
  for(let i=1;i<outer.length;i++){
    const a=outer[i-1],c=outer[i]
    const p=[a,c,[c[0],apex],[a[0],apex]]
    if(i===n)p.splice(2,1)
    if(i===n+1)p.pop()
    b.face([...p[0],.032],[...p[1],.032],[...p[2],.032],p[3]&&[...p[3],.032],
      white,FRONT,p.map(([x,y])=>wall(x,y)))
  }
  // Continuous open returns from the back of the tracery to the glass.
  for(let i=1;i<edge.length;i++){
    const [x,y]=edge[i-1],[u,v]=edge[i]
    b.face([x,y,front],[u,v,front],[u,v,back],[x,y,back],lintel,CAND)
  }
  const base=b.level?[[0,.032],[.042,.111],[.111,.17],[.18,.116],[.23,.012],[.34,-.291],
    [.675,-.557],[.743,-.509],[.842,-.616],[.88,-.557],[.948,-.701],[1,front]]:
    [[0,.032],[.135,.14],[.34,-.272],[.88,-.553],[1,front]]
  const ring=(a,c,m)=>{
    const line=[],uvs=[]
    for(const [t,z] of m){
      const [x,y,u,v]=a.map((s,i)=>mix(s,c[i],t))
      // Keep the jamb statues in the earlier profile and taper the
      // innermost mouldings into the shallower central stone web.
      const lip=central&&t>.743&&t<1?z*.71:z
      line.push([x,y,lip])
      uvs.push(...tex(x,y,u,v),material)
    }
    return [line,uvs]
  }
  const mesh=rows=>{
    const start=b.uv.length
    b.skin(rows.map(row=>row[0]),white,material,false)
    let j=start
    for(const [,uv] of rows)for(const u of uv)b.uv[j++]=u
  }
  mesh(outer.map(([x,y],i)=>ring([x,y,...po[i]],[...inner[i],...pi[i]],base)))
  for(const side of [-1,1]){
    // Keep the masonry behind the open figures on its measured section.
    const index=(central?0:2)+(side+1)/2
    const pier=f=>[
      [r*side,mix(outerY,sill,f),op[0]+side*op[2],mix(op[3],op[4],f)],
      [radius*side,mix(spring,sill,f),ip[0]+side*ip[2],mix(ip[3],ip[4],f)]
    ]
    const carved=b.level===2&&!isSouth
    if(carved)mesh(eggMould(index,pier,ring,op[3],op[4],toUV,REVEAL))
    const profile=carved?base.slice(3):base
    mesh([0,.26,.54,.78,1].map(f=>ring(...pier(f),profile)))
    if(!isSouth)jamb(b,win,index,uv,REVEAL)
  }
  windowsill(b,r,sill,.228)
  // The projecting sill and its lower row of mouldings catch the shadow.
  const width=central?6.68:5.176
  b.box(0,sill-.142,.158,width,.284,.493,marble,CAND)
  b.box(0,sill-.023,.183,width+.12,.072,.562,trim,CAND)
  if(b.level)b.box(0,sill-.326,.105,width-.107,.092,.398,lintel,CAND)
  if(!isSouth)sillHeads(b,win,q)
  return edge
}

// Individual portraits below the sill in the two 960 px plates. The
// sides of their blocks return to the wall, with a real recess at the neck.
function sillHeads(b,win,q){
  const {central,toUV}=q
  const {sill}=win
  const panels=central?[[220,67,-2.62],[302,67,-1.855],[686,67,1.855],[767,67,2.62]]:
    [[279,67,-1.964],[729,67,1.964]]
  const y0=sill-.359,h=central?1.176:1.053
  const [va,vb]=central?[1249,1375]:[1344,1466]
  for(const [u,w,x] of panels){
    const half=central?.316:.282
    const n=[3,7,16][b.level],m=[4,9,22][b.level],rows=[],tex=[]
    const at=b.uv.length
    for(let i=0;i<=m;i++){
      const t=i/m,row=[]
      for(let j=0;j<=n;j++){
        const f=j/n,k=2*f-1
        const face=Math.max(0,1-(k/.464)**2-((t-.514)/.254)**2)
        const post=Math.min(1,Math.max(0,5*(Math.abs(k)-.532)))
        const d=.077+.126*post+.151*Math.sqrt(face)+.163*Math.max(0,1-t*4)
        row.push([x+k*half,y0-h*t,d])
        tex.push(...toUV(u+w*(f-.5),mix(va,vb,t)),REVEAL)
      }
      rows.push(row)
    }
    b.skin(rows,white,REVEAL,false)
    for(let j=0;j<tex.length;j++)b.uv[at+j]=tex[j]
    for(const side of [0,n])for(let i=1;i<rows.length;i++){
      const a=rows[i-1][side],c=rows[i][side]
      b.face(a,c,[c[0],c[1],0],[a[0],a[1],0],lintel,CAND)
    }
    b.box(x,y0-h/2,.035,half*1.95,h,.071,shade,CAND)
    for(const side of [-1,1]){
      b.box(x+side*half*.807,y0-h,.138,half*.32,.056,.231,trim,CAND)
    }
  }
}

export function highLight(b,win){
  const q=stencil(win)
  highBacking(b,q)
  const edge=surround(b,win,q)
  tracer(b,win,q,edge)
}

