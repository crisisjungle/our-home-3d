// The two large arched windows, twin oculi and the square reveals above
// the smaller bays are read from Falconatura 2 and Dachaufgang c. Keep
// all edges aligned with the same piers as the arcade beneath them.
import {IVORY,IRON,PANE,STONE,LEAD,TAU,VENT,tone,cornice} from './stone.js'
import {picture,crop,strip,DETAIL,pane} from './street-stone.js'
import {fronts} from './arcades.js'

const cream=0xe0dace,warm=0xb79e86,base=20.464,h=30.832
const sides=[-1,1]
function circle(f,c,y,r,R,d,depth){
  for(const s of [1,-1]){
    const n=f.detail?14:8
    for(let i=0;i<n;i++){
      const ring=(j,r,z)=>[c+r*Math.cos(Math.PI*j/n),y+s*r*Math.sin(Math.PI*j/n),z]
      f.q([ring(i,r,d),ring(i,R,d),ring(i+1,R,d),ring(i+1,r,d)],null,cream)
      if(f.detail){
        f.q([ring(i,r,d),ring(i,r,d-depth),ring(i+1,r,d-depth),ring(i+1,r,d)],null,0xac9b86)
        f.q([ring(i,R,d),ring(i,R,d-depth),ring(i+1,R,d-depth),ring(i+1,R,d)],null,IVORY)
      }
    }
  }
}
function sill(f,c,width,y,z){
  f.block(c-width,c+width,y-.186,y+.071,z-.082,z+.407,cream,true)
  f.block(c-width,c+width,y+.729,y+.839,z-.025,z+.379,IVORY,true)
  strip(f,'balusters',c-width,c+width,y+.025,y+.781,z+.303,Math.max(1,Math.round(1.82*width)))
  if(!f.detail)return
  for(let x=c-width;x<c+width+.018;x+=.252){
    f.block(x-.044,x+.044,y+.081,y+.733,z+.289,z+.37,cream)
    f.block(x-.061,x+.061,y+.32,y+.438,z+.297,z+.386,IVORY)
  }
}
function pair(f,a,r){
  const c=(a+r)/2,m=(r-a)/7.9
  const pitch=m*1.112,radius=m*.967,spring=24.926
  f.panel(a,base,r,h,-.024,null,0xcbbfaf)
  for(const s of sides){
    const x=c+s*pitch
    const t=s<0?'biforaL':'biforaR'
    picture(f,t,x-pitch,x+pitch,21.297,26.41,.043)
    f.arch(x,spring,radius,radius+.139,.037,.243,cream)
    if(f.detail)f.arch(x,spring,radius+.157,radius+.221,.027,.197,IVORY)
    const ax=c+s*1.147*m
    picture(f,s<0?'oculusL':'oculusR',ax-1.1*m,ax+1.1*m,26.814,29.035,.079)
    circle(f,ax,27.959,.748*m,.856*m,.18,.101)
    const l=c+3.211*s*m
    for(const [y,k,z] of [[20.52,26.45,'stile'],[26.781,29.16,'stileShort']]){
      f.block(l-.581*m,l+.581*m,y,k,-.036,.234,IVORY)
      picture(f,z,l-.501*m,l+.501*m,y+.103,k-.059,.241)
      if(f.detail)for(const d of sides){
        const u=l+.491*m*d
        f.block(u-.041,u+.041,y+.043,k-.084,.219,.278,cream)
      }
    }
    if(f.detail){
      f.block(l-.651*m,l+.651*m,26.321,26.671,.014,.411,IVORY)
      f.block(l-.61*m,l+.61*m,21.091,21.316,.018,.329,cream)
    }
  }
  for(const s of [-1,0,1]){
    const x=c+pitch*s*2
    f.pillar(x,.151,[[21.238,.246],[21.331,.231],[21.413,.135],[24.53,.123],
      [24.682,.185],[24.878,.266],[24.946,.262]],cream)
    picture(f,'capital',x-.261,x+.261,24.412,24.938,.393,0xf9f2e4,[.168,.029,.821,.938])
  }
  sill(f,c,2.254*m,20.522,.108)
  cornice(f,26.6,.292,.226,cream,a,r)
}
function rectangular(f,a,r,j){
  const c=(a+r)*.5
  f.panel(a,base,r,h,-.024,null,0xd2b49e)
  picture(f,'rosa',a,r,base,26.51,.002,j%3?0xe3d3cd:0xd2c6be)
  picture(f,'vertical',c-1.414,c+1.414,21.323,26.125,.054)
  f.block(c-1.443,c+1.443,25.944,26.093,.033,.36,cream)
  for(const s of sides){
    if(f.detail){
      const x=c+s*.933
      f.block(x-.162,x+.162,21.176,25.669,.023,.181,cream)
      picture(f,'pilaster',x-.148,x+.148,21.33,25.437,.193)
    }
  }
  sill(f,c,1.234,20.539,.087)
  f.panel(a,26.552,r,29.18,.017,null,cream)
  picture(f,j%2?'squareL':'squareR',c-.949,c+.949,26.854,28.934,.046)
  if(j>0){
    picture(f,'ring',a-.976,a+.977,26.876,28.944,.052)
    if(f.detail)circle(f,a,27.914,.777,.858,.127,.089)
  }
}
function frieze(f){
  const w=f.w
  for(const [y,d,v] of [[base,.491,.261],[26.596,.29,.237],[29.102,.261,.151],[29.604,.343,.177],[30.452,.719,.249],[30.806,1.081,.299]])cornice(f,y,d,v,IVORY)
  const n=Math.round(w/2.922)
  strip(f,'flowers',0,w,29.153,29.61,.093,n,0xeee7d6)
  strip(f,'tracery',0,w,29.598,30.378,.137,Math.round(w/5.282),0xefdccc)
  strip(f,'fascia',0,w,30.371,30.677,.719,n,0xe4dacf)
  if(f.detail)for(let x=.215;x<w;x+=.606){
    f.block(x-.121,x+.121,30.024,30.474,.077,.55,IVORY)
    f.block(x-.145,x+.145,30.321,30.539,.381,.84,cream)
  }
}
export function belvedere(b){
  const [a,d,l,r]=fronts.east
  const f=b.frame(a,d),w=f.w,step=(w-l-r)/13
  for(let j=0;j<13;j++)rectangular(f,l+j*step,l+(j+1)*step,j)
  pair(f.child(0,.4,l,.4),0,l)
  pair(f.child(w-r,.4,w,.4),0,r)
  const end=f.child(w,.36,w,-7.6)
  pair(end,0,end.w)
  frieze(f)
  frieze(end)
  // Short roof wall and round cast ornament visible in Moser c. The
  // roof deck is open behind the coping, with plant set back from it.
  const t=f.child(w-8.189,-.784,w-.916,-.784)
  t.block(0,t.w,h-.066,h+2.818,-5.937,.068,0xb8a796,true)
  t.block(-.095,t.w+.082,h+2.697,h+2.927,-6.061,.258,cream,true)
  picture(t,'shield',2.787,4.133,h+1.023,h+2.182,.09)
  circle(t,3.47,h+1.592,.473,.562,.143,.067)
  t.block(.33,t.w-.355,h+2.89,h+4.345,-5.397,-1.093,cream,true)
  for(let i=0;i<3;i++)pane(t,.781+i*2.126,1.677+i*2.126,h+2.939,h+4.17,-1.077)
}

function shrub(f,c,y,z,r,seed=0){
  // Uneven sprays instead of a faceted sphere. The roof-level palms are
  // legible in Moser c. The individual fronds have no measured positions.
  const n=r>.5?(f.detail?38:21):(f.detail?11:6)
  const pick=(i)=>Math.sin(319.66*i+.13*c+seed)*.5+.5
  for(let j=0;j<n;j++){
    const angle=j*2.3969+seed,v=pick(j*3.18),g=pick(j*7.137)
    const tall=r>.94
    const h=tall?1.47:.52+.73*g
    const point=(a,b,t)=>[c+r*(a*Math.cos(angle)+b*Math.sin(angle)),y+r*t,z+r*(a*Math.sin(angle)-b*Math.cos(angle))]
    const x=.31+.752*v,w=(.105+g*.224)*(tall?.45:1)
    const start=point(0,0,tall?.903:.031)
    const end=point(x,0,h+.21-.81*v)
    const right=point(.47*x,w,h+.11-.31*v)
    const left=point(.47*x,-w,h+.129-.36*v)
    const mid=point(.53*x,0,h+.218-.32*v)
    const shade=tone(j%3===0?0x768444:j%3===1?0x617235:0x525831,.57+g*.742)
    f.q([start,left,mid],null,shade)
    f.q([start,mid,right],null,tone(shade,.82))
    f.q([mid,left,end],null,tone(shade,1.26))
    f.q([mid,end,right],null,tone(shade,1.073))
    if(r>.5&&f.detail&&j%2)for(let i=1;i<5;i++){
      const t=.27+.118*i,s=i%2?1:-1
      const u=point(x*t,0,h+.181-v*.62*t)
      f.q([u,point(x*t+.2,w*s*2.12,h-v*.71*t),point(x*t+.128,0,h+.175-v*.64*t)],null,shade)
    }
  }
  if(r>.94)f.pillar(c,z,[[y,.103],[y+r*.872,.084],[y+r*1.183,.096]],0x574e3a,7)
}
function roofRoom(f){
  // The zinc facing around the glazed upper restaurant is set back
  // from the stone parapet. The upper room itself is farther north.
  const n=19,z=-.391
  strip(f,'silver',.213,f.w-.281,27.454,30.495,z,n,0xf7f1e9)
  f.block(.289,f.w-.203,30.437,30.576,z-.488,z+.225,0xb0a393,true)
  for(let i=0;i<n;i++){
    const a=(f.w-.72)*i/n+.361,r=(f.w-.72)*(i+1)/n+.361
    if(i%3>0)picture(f,'terraceWindow',a,r,27.536,28.564,z+.06,0xb7ae9d)
    else f.panel(a,27.536,r,28.564,z+.049,null,0xaaa195,VENT,[0,0,r-a,1.028])
    f.block(a,r,30.629,31.073,-1.608,-1.064,0x79735d,true)
    picture(f,'balustrade',a,r,30.776,31.557,-1.022)
    if(f.detail)for(let j=0;j<6;j++)shrub(f,a+.294+(r-a-.546)*j/5,31.074,-1.447,.286)
  }
  const l=1.629,r=20.112
  f.block(l,r,34.939,37.713,-16.758,-10.779,0xc3bdb5,true)
  f.block(l-.151,r+.067,37.517,37.789,-16.81,-10.684,0xacafae,true)
  strip(f,'terraceWindow',l+2.949,r-.174,35.786,37.578,-10.738,6)
  f.block(l,r,35.357,35.525,-10.817,-10.562,0xd6cec1,true)
  for(let i=0;i<5;i++)shrub(f,l+.145+i*.659,35.342,-10.178,[.63,1.23,.438,.731,1.078][i],i)
}
export function storeFront(b){
  const f=b.frame([63.57,-66.55],[122.77,-66.92])
  const step=f.w/22
  for(const upper of [false,true]){
    for(let i=0;i<22;i++){
      const x=step*(i+.5),y=upper?24.477:20.687,r=.806
      const name=upper?(i%5===0?'counter':i%4===1?'counterOpen':'tinted'):
        i%3===0?'counterOpen':i%4===2?'counter':'tinted'
      f.panel(x-r-.053,y-.047,x+r+.071,y+2.02,.089,null,0x7f766d)
      picture(f,name,x-r,x+r,y,y+1.956,.098,0xeae6e0)
      if(!f.detail)continue
      f.block(x-r-.053,x+r+.088,y-.067,y+.024,.057,.219,0x9f998c)
      f.block(x-r-.029,x+r+.054,y+1.91,y+2.014,.071,.156,0xc9bfb0)
      f.block(x-r,x+r,y+.943,y+.983,.099,.143,0x48433c)
    }
  }
  roofRoom(f)
}
