// The arcaded fronts have a central run of thirteen narrow bays and two
// wider pavilions. Their changing pitch and offsets follow the UN_VOL
// footprints and the individual floors of the Piazza photographs.
import {BRIGHT,PANE,LAMP,SHOP,FLOOR,INSIDE,STONE,IVORY,PLASTER,SHADOW,IRON,GILT,LEAD,tone,cornice} from './stone.js'
import {porticoRoof,archSkylight} from './roofs.js'

const GREEN=0x174f43
const sepia=0x8d7259

function support(f,x,z,r,top){
  const high=f.detail
  f.block(x-r*1.45,x+r*1.45,.03,.33,z-r*1.42,z+r*1.42,STONE,true)
  const profile=high?[[.32,r*1.42],[.435,r*1.44],[.51,r*1.24],[.635,r*1.27],[.71,r],[top-1.15,r*.79],
    [top-1.09,r*1.06],[top-1,r*.89],[top-.56,r*1.29],[top-.45,r*1.38],[top-.22,r*1.43],[top-.15,r*1.49]]:
    [[.31,r],[top-.74,r*.84],[top-.16,r*1.4]]
  f.pillar(x,z,profile,IVORY)
  const R=1.51*r
  f.block(x-R,x+R,top-.19,top,z-R,z+R,IVORY,true)
  if(high){
    f.panel(x-R,top-1.1,x+R,top-.14,z+R+.02,'acanthus',0xffffff)
    for(const e of [-1,1])f.pillar(x+e*r,z+.09,[[top-.92,r*.14],[top-.36,r*.49],[top-.23,r*.36]],STONE,5)
  }
}

function shop(f,x0,x1,depth,y,awning,mode){
  const w=x1-x0,c=(x0+x1)*.5,r=w*.405
  f.panel(x0-.015,0,x1+.015,y,-depth,null,0x9c8a73)
  f.panel(c-r,.27,c+r,y*.645,-depth+.08,c%2<1?'display':'display2',0xd4c8b3,INSIDE)
  f.panel(c-r,y*.55,c+r,y*.915,-depth+.11,'shop',0xe2cdb5,SHOP)
  f.block(x0-.09,x1+.09,.05,.28,-depth+.12,-depth+.32,SHADOW)
  f.block(c-r,c+r,y*.495,y*.595,-depth+.13,-depth+.19,IRON)
  if(f.detail){
    for(const q of [-1,0,1])f.block(c+r*q-.057,c+r*q+.057,.19,y*.58,-depth+.13,-depth+.21,0x514636)
    for(const q of [-1,1]){
      f.block(c+q*r-.14,c+q*r+.14,.08,y*.69,-depth,-depth+.44,STONE)
      f.block(c+q*r-.22,c+q*r+.22,y*.64,y*.665,-depth,-depth+.56,IVORY)
    }
    f.arch(c,y*.65,r,r+.16,-depth+.065,-depth+.24,STONE)
  }
  if(awning){
    const spring=y-.73-r
    f.panel(c-r,spring-.34,c+r,spring+.03,.058,null,GREEN)
    const sections=f.detail?16:8
    for(let j=0;j<sections;j++){
      const a=Math.PI*j/sections,b=Math.PI*(j+1)/sections
      const p=t=>[c+r*Math.cos(t),spring+r*Math.sin(t),-.38*Math.sin(t)]
      const uv=t=>[.5+.5*Math.cos(t),.82*Math.sin(t)+.085]
      f.q([p(a),p(b),[c,spring,.016]],'awning',0xcafff4,BRIGHT,[uv(a),uv(b),[.5,.08]])
    }
    f.block(c-r,c+r,spring-.16,spring-.032,-.28,.12,GREEN,true)
  }else if(mode==='bar'){
    f.q([[x0,.3+y*.37,.4],[x1,.3+y*.37,.4],[x1,y*.52,-.3],[x0,y*.52,-.3]],null,0xf3e1b7)
  }
}
function shadeBay(f,x0,x1,z,y){
  const c=(x1+x0)*.5
  f.floor(x0,x1,-z,-.42,y,'coffer',0xe2ddd1,INSIDE)
  if(!f.detail)return
  f.block(x0,x0+.16,y-.22,y,-z,-.45,STONE,true)
  f.block(c-.025,c+.025,y-.61,y,-z*.51,-z*.5,IRON,true)
  f.pillar(c,-z*.505,[[y-.86,.07],[y-.75,.208],[y-.59,.13]],0x7d6f59,7)
  f.panel(c-.096,y-.94,c+.096,y-.81,-z*.505,null,0xffefd0,LAMP)
}
function paving(f,x0,x1,d){
  const y=.061
  f.floor(x0,x1,-d,.64,y,'terracotta',0xf5ecde)
  const a=x0+.39,b=x1-.39,L=-d+.58,R=-.59
  if(a>=b)return
  f.floor(a,b,L,R,y+.008,'ivory',0xf1e6d8)
  const c=(a+b)*.5,z=(L+R)*.5
  const pt=j=>[c+.624*Math.cos(j*Math.PI/8),y+.017,z+.624*Math.sin(j*Math.PI/8)]
  for(let j=0;j<16;j++)f.q([[c,y+.017,z],pt(j+1),pt(j)],null,j%2?0x433a33:0x53463e,FLOOR)
}
function flank(f,x0,x1,h,key,south,upperBase,projecting,east){
  const c=(x0+x1)*.5,w=x1-x0
  const d=projecting?.4:0
  const end=east?20.542:h
  f.panel(x0,upperBase,x1,end,d,key,0xf9f7f1,BRIGHT,[0,0,1,east?.518:1])
  if(projecting){
    for(const x of [x0+.33,x1-.33])f.block(x-.17,x+.17,upperBase,east?end:h-1.86,-.06,d+.153,IVORY)
    f.block(x0,x0+.07,upperBase,h,-.56,d,IVORY)
    f.block(x1-.07,x1,upperBase,h,-.56,d,IVORY)
  }
  if(!f.detail)return
  const col=south?PLASTER:IVORY
  const y=upperBase+(h-upperBase)*.316
  f.block(c-w*.27,c+w*.27,upperBase+.31,upperBase+.46,d-.015,d+.51,tone(STONE,.8))
  f.block(c-w*.24,c+w*.24,y-.24,y-.098,d-.025,d+.34,col)
  if(!projecting){
    f.q([[c-w*.245,y-.21,d+.3],[c,y+.462,d+.26],[c+w*.245,y-.21,d+.3]],null,tone(col,.72))
    f.q([[c-w*.244,y-.2,d+.31],[c-w*.244,y-.15,d-.03],[c,y+.47,d-.03],[c,y+.47,d+.32]],null,col)
    f.q([[c,y+.47,d+.32],[c,y+.47,d-.03],[c+w*.244,y-.15,d-.03],[c+w*.244,y-.2,d+.31]],null,col)
  }
  const t=upperBase+(h-upperBase)*.395
  f.block(c-w*.21,c+w*.21,t-.11,t+.11,d-.04,d+.38,col)
  f.block(c-w*.2,c+w*.2,t+.77,t+.849,d+.26,d+.35,tone(IRON,.94),true)
  for(const s of [-1,-.5,0,.5,1]){
    const u=c+s*w*.19
    f.panel(u-.023,t,u+.023,t+.81,d+.301,null,IRON)
  }
}
// Corner documented looking back from Via San Raffaele. Both openings
// share the same arcade floor and soffit. The balustrade sits on four
// projecting corbels with a central pair of columns above it.
function viaArch(f,y,h){
  const w=f.w,c=w/2,r=2.368,a=y-r-.834
  f.opening(0,w,0,y,c,a,r,.088,-.911,IVORY)
  f.arch(c,a,r,r+.193,-.074,.281,IVORY)
  f.arch(c,a,r+.23,r+.366,.047,.232,STONE)
  f.panel(0,y,w,20.542,.036,'northEnd',0xede8df,BRIGHT,[0,0,1,.514])
  for(const s of [-1,1]){
    const x=c+s*(r+.59)
    f.block(x-.679,x+.676,.011,a,-.73,.189,IVORY,true)
    f.block(x-.744,x+.744,.011,.669,-.753,.263,STONE,true)
    f.block(x-.767,x+.767,a-.146,a+.034,-.78,.311,IVORY,true)
    if(f.detail){
      f.block(x-.611,x+.611,.87,a-.485,.187,.228,tone(IVORY,.864))
      f.panel(x-.564,a-1,x+.563,a-.143,.252,'acanthus',0xc1b199)
      f.block(x-.626,x+.628,a+.142,y-.395,-.057,.195,IVORY)
      f.block(x-.537,x+.538,y+.231,20.53,-.12,.192,IVORY)
      f.pillar(c+s*1.876,.193,[[y+.813,.294],[y+1.232,.282],[y+1.327,.207],
        [y+4.412,.177],[y+4.873,.32]],PLASTER,10)
    }
  }
  f.band(y-.21,.25,.423,.541,IVORY)
  f.block(c-2.381,c+2.381,y-.138,y+.15,-.05,1.442,IVORY,true)
  f.block(c-2.399,c+2.399,y+.916,y+1.076,1.211,1.46,STONE,true)
  if(f.detail)for(let j=0;j<17;j++){
    const x=c+(j-8)*.283
    f.block(x-.061,x+.061,y+.142,y+.924,1.253,1.368,IVORY,true)
    if(j%5===0||j===16)f.block(x-.153,x+.152,y-.906,y-.121,.169,1.162,STONE,true)
  }
}

function endFacade(f,x,z,depth,y,h,sign,patch){
  const end=sign>0?f.child(x,z,x,z-depth):f.child(x,z-depth,x,z)
  end.panel(0,0,end.w,h,0,patch,0xe1d8cb,BRIGHT)
  end.band(y,.32,.27,.295,IVORY)
  end.band(h-1.32,.32,.39,.42,IVORY)
}

export const fronts={
  west:[[-158.42,-65.98],[-81.86,-66.28],7.74,7.69,9.4,28.65,6.66,'north'],
  east:[[-18.54,-66.54],[52.83,-66.9],7.8,7.9,10.05,30.84,7.58,'east'],
  south:[[-81.62,62.10],[-159.08,61.91],8.24,8.14,9.47,29.77,7.18,'south'],
  linkL:[[-81.86,-66.3],[-65.91,-66.36],0,0,9.21,10.99,6.29,'link'],
  linkR:[[-34.45,-66.53],[-18.54,-66.61],0,0,9.18,10.61,6.24,'link']
}

export function portico(b,id,ground=null){
  const [a,end,left,right,y,h,d,variant]=fronts[id]
  const f=b.frame(a,end),w=f.w
  porticoRoof(f,id,h)
  const slab=ground?.frame(a,end)
  const north=variant==='north',south=variant==='south',link=variant==='link'
  const count=link?3:13
  const bays=Array.from({length:count+1},(_,i)=>left+(w-left-right)*i/count)
  if(!link){bays.unshift(0);bays.push(w)}
  for(let j=0;j<bays.length-1;j++){
    const x=bays[j],u=bays[j+1],c=(x+u)/2
    const corner=!link&&(j===0||j===bays.length-2)
    const z=corner?.41:0
    const r=corner?2.38:(u-x)*.422
    const spring=y-.57-r
    const clean=corner?(south?'southEnd':'northEnd'):(north?'north':south?'south':'east')+(1+j%(south||north?3:2))
    const project=(s,t)=>[(s-x)/(u-x),(t-(spring-.15))/(y-(spring-.15))]
    f.opening(x,u,spring,y,c,spring,r,z,-.76,0xf2eadc,south?'southArch':'northArch',project)
    f.arch(c,spring,r,r+.18,-.065,z+.12,IVORY)
    if(f.detail)f.arch(c,spring,r+.2,r+.273,z-.04,z+.079,STONE)
    if(corner){
      for(const [s,l] of [[x,c-r],[c+r,u]])f.block(s,l,0,spring,-1,z+.02,IVORY,true)
    }
    if(j===0||j===bays.length-2||corner){
      const px=j===0?x+.39:u-.39
      if(!link)f.block(px-.36,px+.36,0,spring,-1.08,.38,STONE,true)
    }
    if(j>0)support(f,x,-.29,.376,spring)
    const canopy=north&&(j<10||j===12||j===14)||id==='linkL'||south&&j>0&&j<=5
    shop(f,x,u,d-.51,y,canopy,id==='linkR'||north&&j===10?'bar':null)
    shadeBay(f,x,u,d,y-.1)
    if(slab)paving(slab,x,u,d)
    if(!link)flank(f,x,u,h,clean,south,y,corner,id==='east')
    else{
      f.panel(x,y,u,h,0,'shaft',0xd5cfc4,BRIGHT)
      f.panel(x,h-.12,u,25.16,-d+.08,'loggia',0xfff6ed,BRIGHT)
      if(f.detail){
        f.block(x+.05,x+.22,h-.01,h+.95,-.37,-.12,IVORY,true)
        for(let k=1;k<12;k++)f.block(x+k*(u-x)/12-.032,x+k*(u-x)/12+.032,h,h+.85,-.31,-.22,IRON,true)
      }
    }
  }
  if(!link){
    cornice(f,y,.63,.45,IVORY,-.21,w+.2)
    cornice(f,y+.37*(h-y),.22,.25)
    if(id!=='east'){
      cornice(f,h-2.95,.55,.5)
      cornice(f,h-2.46,.87,.46,PLASTER,-.29,w+.29)
      f.band(h-.18,.22,.25,.33,STONE)
      if(f.detail)for(let x=.5;x<w;x+=.68)f.block(x-.081,x+.088,h-3.18,h-2.55,0,.51,IVORY)
    }
    for(const x of [0,w]){
      if(id==='east'&&x===w)viaArch(f.child(x,.36,x,-d-.02),y,h)
      else endFacade(f,x,.36,d+.38,y,h,x===0?-1:1,south?'southEnd':'northEnd')
    }
    f.panel(0,y,w,h-.1,-d-.14,null,0xc3b19d)
    if(south||north)f.band(y+.91,.104,.55,.14,IRON)
  }else{
    f.band(y,.32,.245,.28,IVORY)
    f.band(h+.87,.106,-.09,.27,STONE)
    f.band(24.91,.31,-d+.39,.48,STONE)
  }
}

// Daniel Case's oblique view of the Arco shows a complete bifora and
// all three relief friezes on the returns. Keep the transverse passage
// open at ground level. UVs sample the corresponding part of the left
// pavilion, never the lettering or the image of a distant arcade.
function returnArch(f,c,h,exterior){
  const w=f.w,r=2.171,base=13.61
  const uv=(x,y)=>[(102+22.5*(x-c))/676,y/h]
  const project=(x,y)=>[Math.max(2/676,Math.min(210/676,uv(x,y)[0])),y/h]
  const panel=(y,t,a=0,u=w,d=0)=>{
    f.panel(a,y,u,t,d,'triumph',0xf5efea,BRIGHT,[...project(a,y),...project(u,t)])
  }
  f.opening(0,w,0,base,c,8.43,r,0,-1.285,0xefe8de,'triumph',project)
  f.arch(c,8.43,r,r+.178,-.025,.145,IVORY)
  panel(base,exterior?h:18.426)
  cornice(f,13.27,.362,.428)
  cornice(f,15.82,.531,.519,PLASTER)
  for(const s of [-1,1]){
    const x=c+s*(r+.18)
    f.block(x-.122,x+.122,.22,8.06,-.15,.175,STONE,true)
    f.block(x-.198,x+.198,8.04,8.435,-.24,.239,IVORY,true)
    if(f.detail){
      f.panel(x-.202,7.62,x+.202,8.135,.244,'capital')
      f.block(x-.213,x+.213,0,.846,-.16,.269,STONE,true)
    }
  }
  if(exterior){
    bifora(f,c,w*.964,0)
    cornice(f,32.82,.89,.49,PLASTER,-.362,w+.34)
    f.band(33.214,.112,.787,.882,0x487668)
    f.band(36.34,.279,.229,.27,IVORY)
  }
  if(f.detail){
    for(let j=0;j<Math.round(w/.878);j++){
      const x=(j+.5)*w/Math.round(w/.878)
      f.panel(x-.398,14.093,x+.398,14.96,.035,'triumph',0xffffff,BRIGHT,[105/676,307/808,125/676,329/808])
      f.block(x-.264,x+.264,15.124,15.464,-.038,.458,IVORY)
    }
    f.band(13.878,.101,.21,.274,STONE)
    f.band(16.465,.116,.315,.354,IVORY)
  }
}

function bifora(f,c,w,d){
  const r=Math.min(2.19,w*.236)
  f.band(17.94,.128,d+.37,.412,IVORY,c-r,c+r)
  f.arch(c,23.086,r+.379,r+.519,d-.01,d+.19,STONE)
  for(const s of [-1,1]){
    const x=c+s*w*.389
    f.pillar(x,d+.117,[[17.79,.558],[18.2,.486],[18.46,.436],[27.13,.389],[27.44,.516],[28.11,.573]],IVORY,f.detail?10:6)
    f.block(x-.58,x+.58,27.97,28.38,d-.194,d+.59,PLASTER)
    f.block(x-.61,x+.61,16.318,17.92,d-.16,d+.63,IVORY,true)
    if(f.detail){
      f.panel(x-.563,27.142,x+.563,28.092,d+.694,'capital')
      f.arch(c+s*r*.474,23.071,r*.421,r*.473,d-.059,d+.136,IVORY,15)
    }
  }
  f.pillar(c,d+.117,[[18.03,.219],[18.393,.246],[18.697,.168],[22.612,.141],[22.919,.248],[23.063,.251]],PLASTER,8)
  if(f.detail){
    f.arch(c,23.086,r+.55,r+.636,d-.024,d+.129,IVORY)
    for(let j=0;j<11;j++){
      const x=c+(j-5)*r*.18
      f.pillar(x,d+.21,[[17.131,.145],[17.381,.084],[17.624,.148],[17.853,.094],[17.964,.136]],IVORY,5)
    }
  }
  f.band(16.964,.179,d+.46,.565,IVORY,c-w*.472,c+w*.472)
  f.band(28.43,.201,d+.374,.54,PLASTER,c-w*.52,c+w*.52)
}

// The pale, nearly flat roof of the stone arch is distinct from the
// adjacent red tile slopes and the barrel of the glass gallery.
function archTop(f,depth,h){
  const w=f.w
  f.floor(0,w,depth,.19,h+.011,null,0xcabbaa,LEAD,[[0,0],[w,0],[w,-depth],[0,-depth]])
  for(const z of [depth,-.013])f.block(-.197,w+.197,h-.184,h+.384,z-.136,z+.24,PLASTER,true)
  for(const x of [0,w])f.block(x-.184,x+.184,h-.258,h+.368,depth,.09,PLASTER,true)
  for(const x of [8.624,w-8.624]){
    f.block(x-.11,x+.11,h-.094,h+.19,depth+.071,-.19,IVORY,true)
  }
  f.band(33.224,.118,.889,1.17,0x4d7267,-.49,w+.49)
}

// Three rows of moulded octagons between the square border coffers.
// Their profiles and central florets are visible in Eduardo Manchon's
// upward photograph. The two orders of stone lie inside the arch reveal.
function entranceVault(f,c,depth){
  const y=18.43,front=-1.788,back=depth+.749
  const dx=Math.PI/11,dz=(front-back)/3
  const pt=(u,v,r)=>[c+r*Math.cos(u),y+r*Math.sin(u),v]
  for(const z of [front,back]){
    const sign=z===front?1:-1
    for(let j=0;j<32;j++){
      const u=j*Math.PI/32,a=(j+1)*Math.PI/32
      f.q([pt(u,z,5.829),pt(a,z,5.829),pt(a,z+.53*sign,5.829),pt(u,z+.53*sign,5.829)],'coffer',0xcdba9e,INSIDE)
    }
    f.arch(c,y,5.739,5.941,z-.086,z+.086,IVORY,36)
  }
  for(let j=0;j<11;j++)for(let k=0;k<3;k++){
    const u=(j+.5)*dx,v=front-(k+.5)*dz
    const coord=(a,b,h)=>pt(u+a*dx*.5,v+b*dz*.5,h)
    const border=[[-1,-1],[1,-1],[1,1],[-1,1]]
    f.q(border.map(([a,b])=>coord(a,b,5.832)),null,0x95765a,INSIDE)
    const oct=Array.from({length:8},(_,i)=>[Math.cos((i+.5)*Math.PI/4),Math.sin((i+.5)*Math.PI/4)])
    const ring=(r,h)=>oct.map(([a,b])=>coord(a*r,b*r,h))
    const uv=oct.map(([a,b])=>[.5+a*.495,.5+b*.495])
    f.q(ring(.937,5.762),(j+k)%2?'vaultRose':'vaultRose2',0xcebdab,INSIDE,uv)
    if(!f.detail)continue
    for(const [r,h,s,t,col] of [
      [1.041,5.819,.978,5.697,0x7d6350],[.978,5.697,.925,5.678,0xc4a78b],
      [.925,5.678,.869,5.743,0x856646],[.561,5.722,.48,5.702,0xb89873]
    ]){
      const a=ring(r,h),b=ring(s,t)
      for(let i=0;i<8;i++){
        const q=(i+1)%8
        f.q([a[i],a[q],b[q],b[i]],null,col,INSIDE)
      }
    }
    for(let i=0;i<16;i++){
      const point=(t,r,h)=>coord(Math.cos(t)*r,Math.sin(t)*r,h)
      const a=i*Math.PI/8
      f.q([point(a,.057,5.56),point(a-.174,.244,5.622),point(a,.463,5.704),
        point(a+.174,.244,5.622)],null,i%2?0xc6a67c:0xab8d68,INSIDE)
    }
    f.q(ring(.096,5.549),null,0xcfaf85,INSIDE,uv)
  }
}

// Side openings and the barrel of Mengoni’s arch remain open beneath the
// inscription. Along the central axis the exterior opening is visibly
// narrower than the glazed passage between the two internal façades.
export function triumph(b,ground=null){
  const a=[-65.92,-63.86],end=[-34.45,-63.98]
  const f=b.frame(a,end),w=f.w,c=w/2,h=36.61,depth=-10.49
  const project=(x,y)=>[Math.min(.999,Math.max(.001,(x-.48)/(w-.96))),y/h]
  const draw=(x0,x1,y,t,z)=>{
    const [u,v]=project(x0,y),[r,s]=project(x1,t)
    f.panel(x0,y,x1,t,z,'triumph',0xffffff,BRIGHT,[u,v,r,s])
  }
  f.opening(c-6.61,c+6.61,13.61,h,c,18.43,5.92,-1.23,depth,0xffffff,'triumph',project,36)
  f.arch(c,18.43,5.91,6.13,-1.37,-.99,IVORY,28)
  entranceVault(f,c,depth)
  if(f.detail){
    f.arch(c,18.43,6.24,6.36,-1.36,-.98,PLASTER,32)
  }
  const slab=ground?.frame(a,end)
  for(const e of [-1,1]){
    const x=c+10.56*e,l=e<0?0:c+6.61,r=e<0?c-6.61:w
    f.opening(l,r,0,13.61,x,8.43,2.185,-.13,-2.08,0xffffff,'triumph',project)
    draw(l,r,13.61,h,-.13)
    f.panel(l,13.61,r,h,depth,'triumph',0xede3d7,BRIGHT,[.004,13.61/h,.311,1])
    f.panel(l,0,r,13.61,depth,'loggia',0xb5aa98,SHOP)
    f.floor(l,r,depth,-1.13,13.61,'coffer',0xd2c4ac,INSIDE)
    f.arch(x,8.43,2.187,2.33,-.16,.04,PLASTER,18)
    for(const offs of [-3.29,3.29]){
      const p=x+offs
      const r=.493
      f.block(p-.76,p+.76,0,1.12,-.25,.67,STONE,true)
      f.pillar(p,.01,[[1.09,.673],[1.24,.72],[1.38,.58],[1.55,r],[11.73,.446],[11.88,.552],[12.1,.57],[12.58,.773],[12.88,.78]],IVORY)
      f.block(p-.76,p+.76,12.84,13.27,-.31,.78,IVORY,true)
      if(f.detail)f.panel(p-.767,11.84,p+.767,12.89,.81,'capital',0xfaf2e9)
    }
    const u=e<0?l:r,v=c+e*5.92
    const outer=e<0?f.child(u,depth,u,-.13):f.child(u,-.13,u,depth)
    const inner=e>0?f.child(v,depth,v,-1.23):f.child(v,-1.23,v,depth)
    returnArch(outer,e<0?-5.14-depth:5.14-.13,h,true)
    returnArch(inner,e>0?-5.59-depth:5.59-1.23,h,false)
    f.block(Math.min(v,c+e*6.61),Math.max(v,c+e*6.61),0,13.617,-1.23,-.13,IVORY,true)
    cornice(f,15.67,.94,.68,PLASTER,l-.27,r+.27)
    cornice(f,13.29,.62,.45,IVORY,l-.11,r+.11)
    bifora(f,x,8.838,-.13)
  }
  draw(c-6.8,c+6.8,28.52,32.52,.018)
  draw(c-6.8,c+6.8,32.52,h,.018)
  cornice(f,32.82,.89,.49,PLASTER,-.52,w+.52)
  cornice(f,h-.18,.28,.24,IVORY)
  archTop(f,depth,h)
  archSkylight(f,h)
  if(f.detail){
    for(let j=0;j<42;j++){
      const x=.22+j*(w-.42)/41
      f.block(x-.117,x+.117,31.75,32.66,-.07,.61,IVORY)
    }
    for(const x of [c-6.61,c+6.61])f.block(x-.42,x+.42,0,18.43,-1.42,-.83,IVORY)
  }
  if(slab){
    slab.floor(0,w,depth-.25,.81,.052,'ivory')
    for(const x of [2.26,6.85,9.8,w-2.26,w-6.85,w-9.8])slab.floor(x-.21,x+.21,depth,.77,.064,'terracotta')
  }
}
