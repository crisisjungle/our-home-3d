// Palace opposite the Wenceslas Chapel. Q114 records six full south
// bays, then the first 51.58 metres of the long wall. Behind the
// obelisk the photo has no data. Use the fine I3S elevations to bound
// the dark openings, with no implication of a passage through model.
import {frame,mix} from './mesh.js'
import {faces} from './royal_roof.js'
const angle=faces[2],west=faces[0]
const s=frame(angle.plan(0,-1.041),angle.plan(angle.w,-1.041))
const w=frame(west.plan(0,-1.032),west.plan(west.w,-1.032-.002*west.w))
const turnAxes=[4.013,6.94,9.935,12.945,15.922,18.94]
const westAxes=[.184,3.19,6.28,9.42,12.53,15.41,18.42,21.53,24.57,
  27.62,30.86,33.84,37.49,40.53,43.65,47.17,50.33]
const beyond=2218/43

function caster(b,f,key,width){
  const uv=(x,h)=>[x/width,(89.96-h)/17.79]
  const map=(a,c,y,h,d=0,gain=1.09)=>{
    if(c-a<.0001||h-y<.0001)return
    b.grid(key,1,1,(u,v)=>f(mix(a,c,u),mix(y,h,v),d),(u,v)=>uv(mix(a,c,u),mix(y,h,v)),gain)
  }
  function raised(l,r,y,h,d,gain) {
    const a=Math.max(0,l),c=Math.min(width,r)
    if(c-a<.01)return
    map(a,c,y,h,d,gain)
    for(const x of [a,c])b.face('plaster',f(x,y),f(x,h),f(x,h,d),f(x,y,d),d<0?[.401,.453,.536]:[.533,.557,.676])
    for(const k of [y,h])b.face('plaster',f(a,k),f(c,k),f(c,k,d),f(a,k,d),k===y?.452:1.037)
  }
  function moulding(x) {
    const r=Math.min(1.189,x,width-x)
    if(r<1.)return
    const at=(u,v)=>[x+mix(-r,r,u),81.241+.23*Math.sin(Math.PI*u)+v*.152]
    b.grid(key,12,1,(u,v)=>f(...at(u,v),.242),(u,v)=>uv(...at(u,v)),1.123)
    for(const y of [0,1])b.grid('plaster',12,1,(u,v)=>f(...at(u,y),.242*v),null,y?.791:.399)
    for(const sign of [-1,1])b.prism('plaster',f,x+sign*.795-.051,x+sign*.795+.051,81.166,81.411,.01,.171,.666)
  }
  // Work by bands. No flat wall remains across any of the inset panes,
  // including the two doorways and the fanlight above the grille.
  function band(lo,hi,holes){
    let start=0
    for(const [x,r,depth,opening] of holes){
      const a=Math.max(0,x-r),c=Math.min(width,x+r)
      if(start<a)map(start,a,lo,hi)
      if(opening)opening(a,c,lo,hi)
      else{
        raised(a,c,lo,hi,-depth,depth<.09?1.012:1.031)
        for(const dx of [a,c-.053])raised(dx,dx+.053,lo,hi,.045)
        raised(a,c,lo-.029,lo+.064,.091)
        raised(a,c,hi-.077,hi,.054)
      }
      start=c
    }
    map(start,width,lo,hi)
  }
  function segmentGate(a,c,lo,hi){
    const x=(a+c)/2,r=(c-a)/2,head=75.291,rise=1.336
    const px=u=>x-r*Math.cos(Math.PI*u)
    const py=u=>head+rise*Math.sin(Math.PI*u)
    const d=-.221
    map(a,c,lo,head,d,.751)
    b.grid(key,24,1,(u,v)=>f(px(u),mix(head,py(u),v),d),
      (u,v)=>uv(px(u),mix(head,py(u),v)),.814)
    b.grid(key,24,1,(u,v)=>f(px(u),mix(hi,py(u),v)),(u,v)=>uv(px(u),mix(hi,py(u),v)),1.08)
    b.grid('stoneTrim',24,1,(u,v)=>f(px(u),py(u),mix(.068,d,v)),null,.574)
    const arch=Array.from({length:25},(_,j)=>f(px(j/24),py(j/24),.078))
    b.rail('plaster',arch,.06,6,.724)
    for(const u of [a,c]){
      b.face('stoneTrim',f(u,lo,.068),f(u,head,.068),f(u,head,d),f(u,lo,d),.682)
      b.line('plaster',f(u,lo,.068),f(u,head,.068),.059,6,.71)
    }
    b.line('gutter',f(x,lo,d+.052),f(x,head+rise,d+.052),.029,6,1.38)
    b.line('gutter',f(a,75.524,d+.055),f(c,75.524,d+.055),.03,5,1.39)
    for(let j=0;j<7;j++){
      const p=a+(c-a)*j/7,q=a+(c-a)*(j+1)/7
      b.line('iron',f(p+.024,73.003,d+.027),f(q-.023,75.438,d+.027),.015,5,.532)
      b.line('iron',f(q-.024,73.003,d+.027),f(p+.023,75.438,d+.027),.015,5,.532)
    }
  }
  function lightBars(x,glass){
    if(glass){
      const a=Math.max(0,x-.676),c=Math.min(width,x+.676)
      for(const y of [77.794,78.542,82.847,83.414]){
        b.line('gutter',f(a,y,.142),f(c,y,.142),.022,5,.687)
      }
      for(const [y,h]of [[77.794,78.542],[82.847,83.414]]){
        for(const u of [a,c])b.line('gutter',f(u,y,.142),f(u,h,.142),.024,5,.749)
      }
    }else{
      for(let j=-3;j<=3;j++){
        const u=x+j*.148
        if(u<0)continue
        b.line('iron',f(u,74.25,-.024),f(u,75.968,-.024),.021,5,.34)
      }
    }
  }
  const axes=f===s?turnAxes:westAxes
  band(86.965,88.82,axes.map((x,i)=>[x,.63,f===w&&i===0?.045:.126]))
  band(82.531,84.994,axes.map((x,i)=>[x,.621,f===s&&i%2===1||f===w&&i===0?.047:.132]))
  band(77.639,80.686,axes.map((x,i)=>[x,.724,f===s&&i%2===1?.051:.139]))
  if(f===s)band(72.17,77.07,[[3.997,1.784,.22,segmentGate],[12.948,.627,.141]])
  else band(72.17,77.07,axes.map((x,i)=>{
    const door=i===4||i===12
    if(door)return [x,.606,.206]
    return [x,.564,0,(a,c,lo,h)=>{
      map(a,c,lo,74.191)
      raised(a,c,74.191,76.061,-.144)
      map(a,c,76.061,h)
    }]
  }))
  for(const [a,c]of [[77.07,77.639],[80.686,82.531],[84.994,86.965],[88.82,89.96]])map(0,width,a,c)
  for(let i=0;i<axes.length;i++){
    const x=axes[i]
    moulding(x)
    if(f===s?(i===2||i===4):i<9)lightBars(x,true)
    if(f===w&&i<9&&i!==4)lightBars(x,false)
    if(i!==0)for(const y of [77.48,82.474,86.865])raised(x-.826,x+.826,y,y+.105,.139)
  }
  for(const [y,h,d] of [[86.29,86.515,.122],[86.515,86.722,.174],[89.092,89.334,.177],
    [89.334,89.622,.292],[89.622,89.794,.499],[89.794,89.96,.786]])raised(0,width,y,h,d)
  b.prism('stoneTrim',f,0,width,71.19,72.17,-.062,0)
}

// The municipal texture has two dark recesses at the west end. Their
// widths follow the opening extents on the 74.55 and 75.56 m slices.
// Above them Q83 sees largely blank wall. The opposite mouth of each
// opening has not been registered. Preserve the municipal collision.
function distantDoor(b,u,r,top,arch){
  const a=u-r,c=u+r,base=72.617,head=arch?top-1.04:top
  const uv=(x,y)=>{
    // The municipal surface meets the far reveal at a different depth.
    // Sample only the part unambiguously inside the photographed recess.
    const t=arch?mix(61.04,62.777,(x-a)/(c-a)):mix(55.287,57.071,(x-a)/(c-a))
    return [(t-53)/11.96,(77.7-Math.min(arch?76.113:75.661,Math.max(73.37,y)))/5.27]
  }
  const dy=arch?.036:.056
  const p=t=>[mix(a,c,t),head+(top-head)*Math.sqrt(Math.max(0,1-(t*2-1)**2))]
  const at=(t,v)=>[p(t)[0],mix(base,p(t)[1],v)]
  b.grid('courtPassage',20,1,(t,v)=>w(...at(t,v),dy),(t,v)=>uv(...at(t,v)),.652)
  b.grid('stoneTrim',20,1,(t,v)=>w(...p(t),mix(dy,.265,v)),null,.677)
  for(const x of [a,c])b.face('stoneTrim',w(x,base,dy),w(x,head,dy),w(x,head,.265),w(x,base,.265),.605)
  const edge=[w(a,base,.268)]
  for(let j=0;j<=20;j++)edge.push(w(...p(j/20),.268))
  edge.push(w(c,base,.268))
  b.rail('stoneTrim',edge,.083,7,.822)
}
function farEnd(b) {
  const xs=[beyond,54.42,57.58,60.62,63.7,66.79,69.923,73.028,76.15,w.w]
  const sample=(a,c,u,v,key,low,high,shade)=>{
    const width=key==='courtReturn'?s.w:beyond
    b.grid(key,1,1,(i,j)=>w(mix(a,c,i),mix(high,low,j)),
      (i,j)=>[mix(u,v,i)/width,(89.96-mix(high,low,j))/17.79],shade)
  }
  for(let i=1;i<xs.length;i++){
    const a=xs[i-1],c=xs[i]
    if(i<=2||i===9)sample(a,c,16.923,19.917,'courtWest',77.201,89.96,.934)
    else sample(a,c,17.473,20.386,'courtReturn',77.201,89.96,.927)
    sample(a,c,17.473,20.386,'courtReturn',72.17,77.201,.914)
  }
  for(const [y,h,d]of [[86.297,86.523,.133],[86.523,86.729,.188],[89.075,89.279,.283],
    [89.279,89.674,.437],[89.674,89.96,.794]])
    b.prism('plaster',w,beyond,w.w,y,h,-.022,d,.836)
  b.prism('stoneTrim',w,beyond,w.w,71.294,72.17,-.122,.018,.788)
  distantDoor(b,56.01,1.888,75.815,false)
  distantDoor(b,61.932,1.476,76.691,true)
}

export function westernCourt(b,tie,prior,query){
  caster(b,s,'courtReturn',s.w)
  caster(b,w,'courtWest',beyond)
  farEnd(b)
  const bridge=frame(prior.b,s.a)
  b.grid('courtLights',1,1,(u,v)=>bridge(bridge.w*u,mix(89.96,72.17,v)),
    (u,v)=>[mix(.174,.335,u),v],.874)
  b.prism('plaster',bridge,0,bridge.w,70.871,72.17,-.157,.038,.573)
  for(const [y,h,d]of [[86.343,86.691,.201],[89.09,89.698,.297],[89.698,90.08,.482]])
    b.prism('plaster',bridge,0,bridge.w,y,h,-.2,d,.755)
  tie(b,s,w)
  const end=frame(w.b,west.b)
  b.grid('courtReturn',1,1,(u,v)=>end(end.w*u,mix(89.96,72.17,v)),
    (u,v)=>[mix(.356,.392,u),v],.796)
  b.prism('stoneTrim',end,0,end.w,71.16,72.17,-.116,0)
  for(const [f,fall,interval] of [[s,[1.598],.684],[w,[4.727,16.931,28.99,52.022,64.912,77.739],.703]]){
    b.prism('plaster',f,0,f.w,89.95,90.087,-.076,1.104,.534)
    b.line('iron',f(0,90.089,1.093),f(f.w,90.089,1.093),.103,8,.57)
    const n=Math.round(f.w/interval)
    for(let i=0;i<n;i++){
      const x=(i+.5)*f.w/n
      b.rail('iron',[f(x,89.181,.194),f(x,89.254,.358),f(x,89.661,.581),f(x,89.824,.836),f(x,90.075,1.09)],.018,5)
    }
    for(const x of fall){
      const y=query.ground(...f.plan(x,.155))
      b.rail('gutter',[f(x,90.103,1.116),f(x,89.77,1.055),f(x,89.674,.851),
        f(x,89.04,.197),f(x,88.71,.142),f(x,y,.142)],.086,8,.571)
      b.lathe('iron',...f(x,y,.142),[[-.045,.113],[.097,.113],[.115,.132],[.168,.132],
        [.192,.11],[.915,.11],[.934,.125],[.97,.125],[1.003,.086]],10,.522)
      for(const v of [1.904,4.597,8.653,13.31,15.776])
        b.lathe('iron',...f(x,y+v,.142),[[0,.094],[.01,.114],[.056,.114],[.064,.094]],8,.833)
    }
  }
}
