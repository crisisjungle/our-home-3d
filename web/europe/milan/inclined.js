// V19 and V21 from the street. Keep the interior's *individual*
// tracery paths, including the interrupted bars and different eight-lobed
// roses. Positive local X faces north across the easternmost window.
// The reveal is positive out from the glazing, in metres.
import {APSE,METAL,INCLINED_STONE} from './stone.js'
import {jambFigures} from './apseFigures.js'
import {apsePlinth} from './apsePlinth.js'
import {gospelWindow} from '../inside/ambulatory/gospel/index.js'
import {oldTestament} from '../inside/ambulatory/testament/index.js'
import wall from '../inside/ambulatory/opening.json' with {type:'json'}
import atlas from './inclined.json' with {type:'json'}

const half=wall.width*.5,spring=14.996
const clamp=t=>Math.min(1,Math.max(0,t))
const steps=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i))
const coord=([u,y,d])=>[u,y+wall.sill,d-wall.z]
function plate(side){
  const [eyeX,eyeY,eyeZ]=(side===0?atlas.south:atlas.north).eye
  return ([x,y,z])=>{
    const k=(eyeZ-atlas.d)/(eyeZ-z)
    return [clamp(.5+(eyeX+k*(x-eyeX))/atlas.width),clamp((eyeY+k*(y-eyeY)-atlas.low)/(atlas.high-atlas.low))]
  }
}
function builder(b,side){
  const uv=plate(side),mode=INCLINED_STONE+side/2
  function surface(rows,shader=mode,colour=0xffffff,project=uv){
    let a=b.uv.length
    b.skin(rows.map(row=>row.map(coord)),colour,shader,false)
    for(const row of rows)for(const p of row){
      // Ball poles and the apex of an arch can collapse to one vertex.
      if(!b.n[a]&&!b.n[a+1]&&!b.n[a+2])b.n[a+2]=127
      if(shader!==METAL){
        const [u,v]=shader===mode?project(p):[.5-p[0]/wall.width,p[1]/23.7]
        b.uv[a]=u
        b.uv[a+1]=v
      }
      a+=3
    }
  }
  // Retain the ends of every section when reducing the stone detail.
  const axis=(n,jump)=>Array.from({length:Math.ceil(n/jump)+1},(_,i)=>Math.min(n,i*jump)/n)
  function grid(name,n,m,evaluate,tint){
    if(name==='fourthLight')return // interior's movable exhibition
    const iron=name==='iron',stone=name==='stone'
    const reduce=[4,2,1][b.level]
    const profile=n===14||n===8||n===4
    const delta=profile?Math.min(2,reduce):n>25?reduce:1
    const across=axis(n,delta)
    const length=axis(m,m<=4?1:reduce)
    const rows=length.map(v=>across.map(u=>{
      const [x,h,d]=evaluate(u,v)
      const y=h-wall.sill
      const relief=iron?1.:stone?(y<10.?1.53:y>15.?1.37:1.21):0.
      return [-x,y,d*relief]
    }))
    surface(rows,iron?METAL:stone?mode:APSE+side,iron?tint:0xffffff)
  }
  // Use the exposed vertical course beside each figure for the stone
  // behind it. Blend it back into the photographed slope above the
  // wings, without stretching a second silhouette across the cove.
  function returnStrip(rows){
    surface(rows,mode,0xe3d9ce,([x,y,d])=>{
      const u=Math.sign(x)*(5.378+.19*(Math.abs(x)-4.715))
      const a=uv([u,y,atlas.d]),b=uv([x,y,d])
      const t=clamp((y-16.295)/1.027)
      return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
    })
  }
  return {surface,grid,returnStrip}
}

// Axes of the external profiles intersect the original interior at
// the glazing rebate. The cover over the rose is wider than the throat.
const rim=[
  [half-.037,23.685,-.024],[half-.037,23.69,.103],
  [half-.086,23.704,.147],[half-.071,23.718,.203],
  [half-.022,23.741,.216],[half+.013,23.758,.17],
  [half+.09,23.771,.188],[4.941,23.783,.247],
  [5.004,23.794,.264],[5.121,23.815,.312],
  [5.242,23.843,.366],[5.348,23.876,.497],
  [5.408,23.905,.66],[5.368,23.914,.709],
  [5.416,23.936,.751],[5.465,23.942,.723],
  [5.517,23.987,.734],[5.552,24.012,.83],
  [5.596,24.05,.862],[5.646,24.11,.848],
  [5.664,24.137,.783],[5.706,24.175,wall.z]]
// The 23.70 m frame in the interior includes the head return. Its
// projected extremity is above the visible outer arris. Match that
// arris to rows 225 / 215 of the 51 / 54 rectifications. The exterior
// spring is estimated from the sweep of the photographed shoulders,
// independently of the inner glazing and its 23.70 m return.
const capDrop=.81
function arc(w,h,k){
  const rise=h-capDrop-spring,r=(rise*rise+w*w)/(2*w)
  const a=Math.asin(rise/r)*k
  return [w-r*(1-Math.cos(a)),spring+r*Math.sin(a)]
}
function arch(b,{surface,returnStrip},top){
  const profile=b.level?rim:rim.filter((p,j)=>j%3===0||j===rim.length-1)
  const n=[12,28,47][b.level],H=top-wall.sill
  for(const s of [-1,1]){
    const seam=profile.findIndex(([x])=>x>=5.405)
    const jamb=knots=>[0,spring].map(y=>knots.map(([w,,d])=>[s*w,y,d]))
    returnStrip(jamb(profile.slice(0,seam+1)))
    surface(jamb(profile.slice(seam)))
    surface([0,spring].map(y=>[5.706,6.642].map(w=>[s*w,y,wall.z])))
    const voussoirs=steps(n,t=>profile.map(([w,h,d])=>{
      const [x,y]=arc(w,h,t)
      return [x*s,y,d]
    }))
    const start=voussoirs.findIndex(row=>row[0][1]>=17.322)
    const gap=voussoirs.slice(0,start+1)
    returnStrip(gap.map(row=>row.slice(0,seam+1)))
    surface(gap.map(row=>row.slice(seam)))
    surface(voussoirs.slice(start))
    surface(steps(n,t=>{
      const [x,y]=arc(5.706,24.175,t)
      return [[x*s,y,wall.z],[x*s,H,wall.z]]
    }))
    surface([spring,H].map(y=>[5.706,6.642].map(w=>[s*w,y,wall.z])))
    for(let i=0;i<=4;i++){
      if(s<0&&!i)continue
      const x=i*1.368,r=5.706,h=24.175-capDrop-spring
      const lo=spring+Math.sqrt((r-x)*((r*r+h*h)/r-r+x))
      surface([lo,H].map(y=>[[-.052,0],[-.042,.062],[.042,.062],[.052,0]].map(([u,z])=>[s*x+u,y,wall.z+z])))
    }
  }
}

export function inclinedWindow(b,side,top){
  const frame=builder(b,side)
  const draw=side===0?gospelWindow:oldTestament
  draw(frame,(x,y,d)=>[x,y,d],0)
  arch(b,frame,top)
  apsePlinth(b,side,13.294)
  jambFigures(b,side)
}
