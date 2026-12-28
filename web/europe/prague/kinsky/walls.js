import {mix,lerp} from '../vitus/mesh.js'
import {bays,portals,frontWall as west,northWall as north,southWall as south,frontWall as along,displacement,interp,tone,unit,uv} from './mapping.js'

const low=6.12,high=22.76
const order=u=>unit((4.45-Math.min(...portals.map(c=>Math.abs(c-u))))/.065)
const isDoor=u=>[11.7,20.36,29.02].includes(u)
const corniceY=[11.67,12.16,12.35,13.29,19.28,22.44,22.61]

// These openings are tied to the individual, rectified photograph.
// Heights are world heights on the Prague datum, not storey numbers.
function openings(key){
  const main=key==='west',face=main?bays:key==='north'?[2.6,5.99,9.6]:[4.66,7.28,10.4,13.08]
  const glass=[]
  for(const [i,u] of face.entries()){
    const door=main&&isDoor(u)
    glass.push([u,.644,main?19.446:19.39,main?21.744:21.68,.83,i],[u,.651,door?12.22:13.75,main?16.521:16.59,.53,i])
    if(!main||!order(u)){
      const deep=key==='south'&&i===2
      if(key==='north'&&i===1)continue
      const mid=u>16&&u<25
      glass.push([u,.666,main?(mid?8.12:8.25):(deep?6.93:8.04),main?(mid?10.125:10.205):10.33,.19,i])
    }
  }
  return glass
}

function knots(vals,lo,hi){
  const out=[lo]
  for(const x of Array.from(vals).sort((a,b)=>a-b))if(x>out.at(-1)+.004&&x<hi-.004)out.push(x)
  out.push(hi)
  return out
}

function xxNearTurns(f){
  return [f.turn,2.195,f.turn-2.195,f.turn+2.195,f.w-2.195]
}

function wall(b,key,f){
  const main=key==='west'
  const glass=openings(key)
  const xx=new Set(xxNearTurns(f)),yy=new Set([6.67,7.15,7.37,11.08,11.49,12.85,17.34,17.68,18.06,18.66,22.26])
  for(const [u,w,y,z] of glass){
    for(const delta of [-.11,-.021,.018,.086]){
      xx.add(u+w+delta)
      xx.add(u-w-delta)
      yy.add(y-delta)
      yy.add(z+delta)
    }
  }
  if(main)for(const c of portals){
    for(const d of [4.45,4.385,3.78,3.68,1.46,1.27,.82])for(const s of [-1,1])xx.add(c+s*d)
  }
  for(const y of corniceY)for(const d of [-.082,-.018,.064])yy.add(y+d)
  const xs=knots(xx,0,f.w),ys=knots(yy,low,high)
  const entries=xs.map(x=>glass.filter(([c,w])=>Math.abs(x-c)<w+.12))
  const points=xs.map((x,i)=>ys.map(y=>{
    const bay=main?order(x):0
    let depth=.133+.232*bay
    let inGlass=0,glassLight=0,frame=0
    for(const [c,w,lo,hi,light] of entries[i]){
      const rim=Math.min(w-Math.abs(x-c),y-lo,hi-y)
      const inside=unit(.5+rim/.04)
      inGlass=Math.max(inGlass,inside)
      glassLight=Math.max(glassLight,inside*light)
      frame=Math.max(frame,unit((.103+rim)*24)*(1-inside))
    }
    depth+=frame*.056-inGlass*.088
    const band=main&&x>6.65&&x<33.68&&y<13.52
    for(const c of corniceY){
      if((band||y<13&&c<13&&bay>0)&&c<14)continue
      if(c===19.28&&!entries[i].length)continue
      depth+=unit((.098-Math.abs(y-c))/.076)*.071
    }
    let lights=.737+.116*unit((y-14)*.35)
    if(main){
      const pilaster=Math.max(...portals.map(c=>unit((.32-Math.abs(Math.abs(c-x)-4.019))/.083)))
      if(y>13.32)depth+=pilaster*.089
      if(y<11.61&&Math.min(...portals.map(c=>Math.abs(c-x)))<1.4)depth=.025
      if(y>13.45&&inGlass<.1){
        depth+=.039*displacement('west',x/f.w,(high-y)/(high-low))
      }
      lights+=(.38*Math.exp(-(((x-36.4)/4.5)**2))+.21*Math.exp(-(((x-3.1)/4.2)**2)))*unit((21.8-y)/6)
      lights-=.13*unit((1.72-Math.abs(x-20.35))/.6)
      lights*=y<13.27?(band?.355:.85):1
    }else lights*=key==='north'?.41:.53
    const shade=(1-.045*inGlass+.024*frame)*(band&&y<13.18?(y>11.62?.34:y>10.91?.65:.845):1)
    return {xyz:f(x,y,depth),color:tone(shade,glassLight,lights)}
  }))
  // The source mosaic was rectified to the older window edges. The
  // eave inset fit uses the actual jambs in K28, K22 and K36. Move the
  // cut lines with the openings so the glass and stone stay registered.
  const windowV=(u,y)=>{
    if(!main)return (y-low)/(high-low)
    const mid=u>16&&u<25
    const original=interp([[low,low],[7.36,7.36],[mid?8.12:8.25,8.04],[mid?10.125:10.205,10.33],
      [11.49,11.49],[13.75,13.75],[16.521,16.59],[17.74,17.74],[19.446,19.39],[21.744,21.68],[high,high]],y)
    return (original-low)/(high-low)
  }
  b.grid(key,xs.length-1,ys.length-1,
    (u,v,i,j)=>points[i][j].xyz,
    (u,v,p,i,j)=>[xs[i]/f.w,(ys[j]-low)/(high-low)],
    (u,v,p,i,j)=>points[i][j].color)
  for(const end of [0,xs.length-1]){
    b.grid(key,1,ys.length-1,(s,t,i,j)=>i?points[end][j].xyz:f(xs[end],ys[j],-.043),
      (s,t,p,i,j)=>[xs[end]/f.w,(ys[j]-low)/(high-low)],tone(.65,0,.5))
  }
  b.grid(key,xs.length-1,1,(s,t,i,j)=>j?points[i].at(-1).xyz:f(xs[i],high,-.15),
    (s,t,p,i)=>[xs[i]/f.w,.997],tone(.72,0,.39))
  for(const [u,w,a,y] of glass){
    if(a<7.4||a===12.22)continue
    const d=.129+(main?.232*order(u):0)
    b.prism('cream',f,u-w-.252,u+w+.252,a-.137,a-.055,d,d+.146,.93)
    b.prism(y<11?'cream':'metal',f,u-w-.28,u+w+.28,a-.059,a-.021,d,d+.168,y<11?.93:1.16)
  }
  // Only the inner cornice follows the wall. The soffit and gutter
  // bridge the measured setback at all six returns, including the two
  // short bevels. Split at each mitre to keep the ledges flush.
  const cuts=knots(xxNearTurns(f),0,f.w)
  for(const [y,h,d,k] of [[22.33,.061,.275,'plaster'],[22.45,.092,.308,'cream'],[22.54,.093,.359,'cream'],[22.654,.061,.423,'metal']]){
    for(let i=1;i<cuts.length;i++)b.prism(k,f,cuts[i-1],cuts[i],y,y+h,-.059,d,.89)
  }
  for(const [a,c] of main?[[0,6.64],[33.75,f.w]]:[[0,f.turn],[f.turn,f.w]]){
    b.prism('cream',f,a,c,12.987,13.092,.118,.237,.88)
    b.prism('metal',f,a,c,13.114,13.144,.128,.288,.88)
    b.prism('cream',f,a,c,11.918,12.029,.121,.245,.94)
  }
  const e=f.eave
  const under=(u,y,t)=>lerp(f(u,y,.271),e(u,y,.094),t)
  const profile=[[.0,22.466],[.168,22.481],[.192,22.54],[.656,22.611],
    [.82,22.611],[.821,22.683],[1,22.713],[1,22.794],[0,22.794]]
  for(let i=1;i<cuts.length;i++){
    const a=cuts[i-1],c=cuts[i]
    for(let j=1;j<profile.length;j++){
      const [t,y]=profile[j-1],[v,h]=profile[j]
      b.face(j>=7?'metal':'cream',under(a,y,t),under(c,y,t),under(c,h,v),under(a,h,v),j===7?.793:.626)
    }
  }
  // The south elevation ends inside the adjoining stone facade.
  // Returning all the way under the projecting eave stretches the end
  // of the glass one metre over the neighbouring Gothic wall.
  if(key==='south'){
    b.grid(key,1,ys.length-1,(s,t,i,j)=>lerp(points.at(-1)[j].xyz,f(f.w+.156,ys[j],.106),s),
      (s,t,p,i,j)=>[1-s*.008,(ys[j]-low)/(high-low)],tone(.842,0,.34))
  }else if(key==='north'){
    b.grid('cream',1,1,(s,t)=>lerp(f(0,mix(low,high,t),.116),e(0,mix(low,high,t)),s),null,.666)
  }
  for(const [a,c] of [[0,f.turn],[f.turn,f.w]]){
    b.line('metal',e(a,22.767,.149),e(c,22.767,.149),.084,9,.88)
    const n=Math.round((c-a)/.83)
    for(let i=0;i<n;i++){
      const u=mix(a,c,(i+.5)/n)
      if(main&&portals.some(v=>Math.abs(v-u)<5.29))continue
      b.rail('metal',[under(u,22.538,.406),under(u,22.61,.656),e(u,22.69,.161),
        e(u,22.725,.221),e(u,22.799,.225)],.014,4,.76)
    }
  }
}

function rosette(b,u,key,bottom,top,width,sides){
  // The three projecting reliefs sit over three different balcony doors.
  // Variable width follows the shell, scrolls and crown in each photo.
  const outer=t=>interp(sides,t)
  const at=(s,t)=>{
    const x=u+(s-.5)*width,y=mix(bottom,top,t)
    const panel=unit(Math.min(s,1-s,t,1-t)*14)
    const shell=unit((outer(t)*.5-Math.abs(s-.5)+.038)*12)
    const local=displacement(key,s,1-t)
    const h=.144+.232*order(x)+.039*displacement('west',x/west.w,(high-y)/(high-low))
    return along(x,y,h+panel*(.041+(.048+.146*local)*shell))
  }
  b.grid('ornament',40,39,at,(s,t)=>uv(key,s,1-t),
    (s,t)=>tone(.99,0,key==='arms'?.88:.856))
}

function pipes(b){
  for(const [u,v] of [[6.873,6.60],[16.155,16.84],[24.628,23.921],[33.66,34.106]]){
    const f=(y,d)=>along(u,y,d)
    const a=u>20?.315:.333
    b.rail('metal',[f(6.52,a),f(12.06,a),f(13.27,a),f(21.61,a),along(v,22.14,.412),along(v,22.65,.476),west.eave(v,22.756,.158)],.069,8,.72)
    for(const y of [7.79,10.71,13.8,17.68,20.77]){
      const [x,,z]=f(y,a)
      b.post('metal',x,z,.086,y-.026,y+.031,8,.91)
    }
    const [x,,z]=along(v,22.56,.463)
    b.lathe('metal',x,22.27,z,[[0,.07],[.18,.07],[.244,.136],[.43,.137],[.43,.192],[.46,.201],[.47,.154]],10,.846)
  }
}

function plinth(b,f,ground){
  const main=f===west
  const top=main?7.212:f===north?7.489:7.427
  const spans=main?[[0,8.02],[15.263,f.turn],[f.turn,25.468],[32.724,f.w]]:
    f===south?[[0,f.turn],[f.turn,9.69],[11.127,f.w]]:[[0,1.76],[3.43,f.turn],[f.turn,f.w]]
  for(const [a,c] of spans){
    const n=Math.max(2,Math.ceil((c-a)*3.5))
    const columns=Array.from({length:n+1},(_,i)=>{
      const u=mix(a,c,i/n)
      const d=.177+(main?.225*order(u):0)
      const [x,,z]=f(u,top,d)
      return {u,d,y:Math.min(top-.19,ground(x,z)-.105)}
    })
    b.grid('foot',n,1,(s,t,i)=>{
      const {u,y,d}=columns[i]
      return f(u,mix(y,top,t),d)
    },(s,t,p,i)=>[columns[i].u/7.93,.024+t*.941],(s,t)=>tone(.83+.168*t,0,.487))
    b.grid('granite',n,1,(s,t,i)=>{
      const {u,d}=columns[i]
      return f(u,top,mix(d,.088,t))
    },null,.71)
  }
}

export function wallFaces(b,ground){
  wall(b,'west',west)
  wall(b,'south',south)
  wall(b,'north',north)
  for(const f of [west,north,south])plinth(b,f,ground)
  pipes(b)
  grilles(b)
  rosette(b,11.70,'madonna',16.74,18.72,2.22,[[0,.37],[.07,.73],[.155,.993],[.33,.758],[.59,.76],[.621,.98],[.776,.995],[.838,.34],[.9,.81],[.943,.27],[1,.153]])
  rosette(b,20.36,'arms',16.686,19.065,2.47,[[0,.254],[.102,.641],[.337,.858],[.458,.71],[.574,.974],[.643,.996],[.69,.52],[.82,.29],[.869,.746],[.925,.36],[1,.12]])
  rosette(b,29.02,'saint',16.72,18.97,2.39,[[0,.28],[.08,.666],[.136,.96],[.324,.731],[.556,.768],[.636,.901],[.695,.778],[.784,.2],[.878,.5],[.951,.24],[1,.1]])
}

// K36 looks obliquely along the narrow, hinged notice boards projecting
// out from the lower windows. K28 sees the iron diamond grille between
// the same jambs. Keep these in front of the glass, behind the boards.
function grilles(b){
  for(const u of [3.12,5.96,17.72,20.36,23.03,34.75,37.52]){
    const mid=u>16&&u<25,lo=mid?8.133:8.263,hi=mid?10.107:10.19,r=.613
    const f=(x,y,d)=>along(u+x,y,d)
    for(const sign of [-1,1]){
      const pitch=.374,slope=1.556
      for(let i=-2;i<=8;i++){
        const h=lo+i*pitch
        const a=Math.max(-r,(lo-h)/slope),z=Math.min(r,(hi-h)/slope)
        if(z-a<.016)continue
        const d=sign>0?.14:.129
        b.line('bronze',f(sign*a,h+slope*a,d),f(sign*z,h+slope*z,d),.012,4,.762)
      }
      b.line('bronze',f(sign*r,lo,.156),f(sign*r,hi,.156),.021,5,.826)
      if(u>=34.7)continue
      const name=sign<0?'panelOuter':(u<8?'panelLabel':'panelInner')
      const at=(s,t,offset=0)=>f(sign*(r-.032*s)+offset,mix(lo+.074,hi-.091,t),mix(.192,.623,s))
      for(const delta of [-.013,.013]){
        b.grid('ornament',1,1,(s,t)=>at(s,t,delta),(s,t)=>uv(name,sign>0?1-s:s,1-t),tone(.86,0,.5))
      }
      for(const s of [0,1]){
        b.line('metal',at(s,0),at(s,1),.018,5)
        b.line('metal',at(0,s),at(1,s),.018,5)
      }
      for(const t of [.104,.896]){
        const [x,y,z]=at(0,t)
        b.post('bronze',x,z,.024,y-.057,y+.057,5)
      }
    }
    for(const y of [lo,mix(lo,hi,.352),mix(lo,hi,.661),hi])b.line('bronze',f(-r,y,.15),f(r,y,.15),.015,5,.9)
  }
}
