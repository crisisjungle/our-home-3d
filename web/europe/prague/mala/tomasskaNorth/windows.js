import {mix} from '../../vitus/mesh.js'
import {M,P,axes,bays,plane,wall,white,stone,lime,shale,iron,oak,dark,frameGrey,base,
  span,uv,block,band,panel,patch,profile,mirror,recess,taper,shell,line,tint} from './stone.js'

// Eight axes, two ground-floor portals and a single wide opening in the
// last bay. The upper rooms have six panes. The attic uses paired lights.
export function sash(b,f,x,w,lo,hi,kind,key,n=3){
  const light=kind!=='dark',attic=kind==='attic'
  const m=light?white:iron,edge=light?lime:shale
  const d=light?-.078:-.173
  recess(b,f,x,w,lo,hi,.021,d,light?frameGrey:oak)
  patch(b,f,key,x-w,x+w,lo,hi,d,light?1.14:.796,2,3)
  const bar=(u,width,y,t,h)=>block(b,f,u,width,y,t,d-.008,h,m)
  // The casement stops and hinges sit in front of the photographed glass.
  for(const s of [-1,1]){
    bar(x+s*(w-.027),.054,lo,hi,d+.061)
    block(b,f,x+s*(w+.043),.099,lo-.025,hi+.037,-.012,.044,edge)
    if(!attic)block(b,f,x+s*(w+.119),.052,lo-.036,hi+.123,-.008,.026,edge)
    if(kind==='first'||kind==='top'){
      for(const y of [lo+.257,hi-.314])block(b,f,x+s*(w-.04),.026,y,y+.082,d+.058,d+.083,frameGrey)
    }
  }
  bar(x,attic?.034:.052,lo,hi,d+.069)
  for(let i=0;i<=n;i++){
    const y=mix(lo+.024,hi-.024,i/n)
    const half=i>0&&i<n?i===n-1?.026:.017:.024
    bar(x,2*w,y-half,y+half,d+.054)
  }
  block(b,f,x,2*w+.297,hi-.012,hi+.062,-.011,.051,edge)
  if(!attic)block(b,f,x,2*w+.231,hi+.055,hi+.095,-.005,.029,edge)
  const rim=attic?.089:.193
  band(b,f,x-w-rim,x+w+rim,[[lo-.14,-.014],[lo-.136,.084],[lo-.082,.118],[lo-.064,.18],[lo-.011,.187],[lo+.001,-.012]],edge)
}

function brim(b,f,x,y,center){
  const r=center?.354:.326
  const path=mirror(x,[[0,y+.154],[r*.36,y+.142],[r*.7,y+.1],[r,y+.036],[r+.046,y],[.724,y],[.772,y+.03]])
  profile(b,f,path,[[-.168,.009],[-.143,.066],[-.095,.089],[-.085,.183],[-.021,.175],[.033,.217],[.059,.222],[.067,.004]],stone)
  const h=y+.017
  profile(b,f,mirror(x,[[0,h+.173],[r*.36,h+.162],[r*.7,h+.112],[r,h+.052],[r+.052,h+.016],[.774,h+.016]]),
    [[0,-.003],[.012,.242],[.05,.245],[.052,-.003]],lime)
  if(center)patch(b,f,'scroll',x-.279,x+.279,y-.55,y-.035,.048,1.10,3,3)
  else{
    const k=span(10,t=>[x+.221*Math.cos(t*Math.PI),y-.288+.204*Math.sin(t*Math.PI)])
    profile(b,f,k,[[-.019,.045],[.026,.068],[.033,-.001]],lime)
    for(const side of [-1,1])block(b,f,x+.211*side,.045,y-.375,y-.28,0,.063,lime)
    block(b,f,x,.672,y-.401,y-.35,0,.05,lime)
  }
}
function angled(b,f,x,y){
  band(b,f,x-.755,x+.755,[[y-.123,-.01],[y-.124,.101],[y-.055,.13],[y-.052,.21],
    [y-.012,.231],[y+.006,.282],[y+.085,.278],[y+.092,-.004]],stone)
  taper(b,f,x,[[y-.621,.099,.105],[y-.137,.177,.277],[y+.084,.231,.31]],-.004,lime)
  b.grid(P,3,3,(u,v)=>f(x+mix(.094,.215,v)*(u*2-1),mix(y-.613,y+.077,v),
    v<.682?mix(.109,.281,v/.682):mix(.281,.316,(v-.682)/.318)),(u,v)=>uv('wedge',u,1-v),1.25)
  for(const s of [-1,1])line(b,f,x+s*.415,y-.59,x+s*.256,y-.132,.033,.037,lime)
}
function underWindow(b,f,x,k){
  if(k===3){
    const bottom=mirror(x,[[0,17.052],[.12,17.034],[.156,17.073],[.304,17.082],[.332,17.121],[.478,17.136],[.553,17.222],[.575,17.298],[.697,17.343],[.733,17.501]])
    profile(b,f,bottom,[[0,.007],[.029,.039],[.05,.009]],lime)
    profile(b,f,bottom,[[.075,.009],[.103,.049],[.124,.003]],lime)
  }else{
    patch(b,f,'leaf',x-.692,x+.692,16.989,17.551,.019,1.08,6,3)
    const q=mirror(x,[[0,17.082],[.075,17.177],[.089,17.253],[.203,17.369],[.306,17.392],[.411,17.355],[.546,17.223],[.661,17.231]])
    profile(b,f,q,[[-.03,.015],[.002,.051],[.024,.011]],lime)
    if(k===1)patch(b,f,'curl',x-.208,x+.208,16.947,17.22,.054,1.021)
  }
}
export function rooms(b){
  for(let k=0;k<4;k++){
    const f=plane(k),l=bays[k],r=bays[k+1],xs=axes.slice(k*2,k*2+2)
    const bottom=xs.map(x=>[x,.531,13.255,15.083])
    const top=xs.map(x=>[x,.511,17.645,19.237])
    if(k===1)bottom.splice(1,0,[7.45,.536,12.458,15.219])
    shell(b,f,l,r,12.432,16.787,bottom,1.02,0,'pebble')
    shell(b,f,l,r,16.787,20.418,top,1.01,0,'pebble')
    for(const x of xs){
      sash(b,f,x,.531,13.255,15.083,'first',k===1?'sash':k===3?'flat':'blue')
      sash(b,f,x,.511,17.645,19.237,'top',k===3?'pale':'sash')
      if(k===1||k===3)brim(b,f,x,k===1?15.981:15.903,k===1)
      else angled(b,f,x,15.921)
      underWindow(b,f,x,k)
      if(k!==3){
        const s=span(8,t=>[x+.673*(2*t-1),19.419+.152*(1-(2*t-1)**2)])
        profile(b,f,s,[[0,.001],[.024,.061],[.052,.003]],lime)
        patch(b,f,'curl',x-.214,x+.214,19.52,19.775,.034,.94)
      }
      block(b,f,x,1.299,13.065,13.153,0,.057,lime)
      for(const t of [-1,1]){
        block(b,f,x+t*.54,.046,12.738,13.106,0,.028,lime)
        block(b,f,x+t*.606,.137,19.125,19.293,.005,.045,lime)
      }
      block(b,f,x,1.128,12.725,12.756,0,.026,lime)
    }
    for(const [u,w] of k===1?[[l+.089,.318],[r-.155,.313]]:k===3?[[l+.545,.522],[r-.401,.373]]:[]){
      for(let j=0;j<18;j++){
        const lo=12.404+j*.4435
        block(b,f,u,w,lo,lo+.431,-.012,.066,lime)
      }
    }
    if(k===1){
      profile(b,f,[[6.77,15.846],[7.45,16.206],[8.13,15.846]],
        [[-.065,0],[-.025,.115],[.027,.134],[.076,.23],[.125,.224],[.122,-.016]],lime)
      block(b,f,7.45,1.38,15.747,15.857,-.012,.235,stone)
      // The 2023 image documents the carved figure directly above the deer.
      b.grid(P,13,17,(u,v)=>{
        const raised=Math.max(0,1-((u-.51)/.257)**2-((v-.518)/.313)**2)
        return f(7.45+(u-.5)*1.832,16.804+v*2.922,.027+.109*raised)
      },(u,v)=>uv('help',u,1-v),1.414)
      for(const s of [-1,1]){
        const path=[[.075,19.676],[.365,19.578],[.749,19.51],[.776,19.314],[.701,19.035],[.77,17.574],[.863,17.441],[.56,17.294],[.267,17.308],[.031,17.087]]
        b.rail(M,path.map(([d,y])=>f(7.45+s*d,y,.042)),.023,5,lime)
      }
    }
    if(k===3)block(b,f,(l+r)*.5,r-l,15.768,15.847,-.02,.034,lime)
  }
}
