// South garden elevations. Measured on the I3S true mesh at 0.035 m/px,
// with the attic rhythm checked again on V2. The cast shadow in front of
// S2 is a tree, not an omission in the row of openings.
import {frames} from './mask.js'
import {sheet,drain} from './plate.js'
import {passage} from './passage.js'
const rows=[
  [3.701,7.105,10.047,12.94,15.656],
  [1.78,4.97,8.20,11.63,14.61,17.578,20.66],
  [1.35,4.60,7.96,11.29,15.12,18.64,22.93,25.72,28.94,31.73,34.57,37.99,41.39,44.71,48.67],
  [3.06,6.42,9.78,13.14,17.38,20.95,24.48,27.74,31.38,35.89,38.8,42.23,45.31,49.33,53.1],
  [1.66,4.88,9.22,12.13],
]
const sand=[.623,.553,.474],chalk=[.767,.728,.651],trim=[.843,.825,.767]
const sill=[.516,.452,.402],metal=[.093,.116,.138]
function opening(b,s,f,x,y,w,h,idx){
  const k=.5*w,z=x-k,r=x+k,a=y-.5*h,c=y+.5*h
  s.area('daylight',f,z,r,a,c,.036,idx===0?[.142,.17,.233]:[.246,.257,.313])
  b.prism('work',f,x-.052,x+.052,a,c,.037,.097,chalk)
  const transom=a+h*(idx===2?.618:.513)
  b.prism('work',f,z,r,transom-.045,transom+.045,.036,.091,trim)
  for(const side of [-1,1]){
    const t=x+side*(k+.067)
    b.prism('work',f,t-.082,t+.082,a-.067,c+.117,.014,.129,trim)
  }
  b.prism('work',f,z-.194,r+.194,a-.103,a+.019,.005,.218,sill)
  b.prism('work',f,z-.153,r+.153,c-.012,c+.132,.011,.15,chalk)
  if(idx===2){
    const top=c+.349
    b.prism('work',f,z-.284,r+.284,c+.136,top,.028,.206,chalk)
    b.prism('work',f,z-.312,r+.312,top,top+.073,.039,.274,sill)
  }
}

export function south(b){
  const s=sheet(b)
  // Only one window axis on the splay, unlike the three on S5 beyond it.
  const corner=frames.ST
  s.area('southSplay',corner,0,corner.w,64.074,90.081,0,1.037)
  s.tile('southBase',corner,0,corner.w,58.55,64.075,0,5.841,3.141,.632)
  for(const [lo,h,d]of [[89.523,.53,.238],[86.195,.24,.217],[72.568,.23,.189],[64.752,.127,.113]]){
    b.prism('work',corner,-.016,corner.w+.016,lo,lo+h,-.06,d,sill)
  }
  passage(b,s)
  for(const [k,row]of rows.entries()){
    const f=frames['S'+k]
    if(k===3)b.prism('work',f,0,f.w,58.54,61.961,-.035,.101,[.452,.405,.352])
    b.panel('wall',f,0,f.w,58.55,90.083,0,[.905,.874,.789],[2.8,3.6],Math.ceil(f.w/2),16)
    for(const [y,h,d,tint]of [[61.94,.351,.115,sill],[72.48,.24,.141,sill],[72.69,.14,.21,trim],
      [85.974,.236,.225,chalk],[86.174,.112,.322,sill],[86.303,.097,.288,trim],[89.67,.222,.278,chalk],
      [89.893,.183,.412,sill],[90.02,.11,.373,metal]]){
      b.prism('work',f,-.037,f.w+.035,y,y+h,-.087,d,tint)
    }
    for(const [i,x]of row.entries()){
      const span=Math.min(1.52,.5*(x-(row[i-1]??-x)),.5*((row[i+1]??2*f.w-x)-x))
      s.area('face',f,x-span+.149,x+span-.149,76.94,82.027,.016,[.814,.787,.776])
      for(const [j,[y,w,h]]of [[88.078,1.228,1.749],[83.644,1.176,1.936],[78.972,1.296,3.045],[75.032,1.24,1.71]].entries()){
        opening(b,s,f,x,y,w,h,j)
      }
      const active=k===1||k===2&&i<=3
      if(active){
        s.area('small',f,x-.626,x+.626,70.252,71.53,.056,.66)
        s.area('small',f,x-.34,x+.34,67.425,68.418,.061,.437)
      }else if(k===4&&i>=2){
        s.area('southBar',f,x-.651,x+.651,65.926,69.814,.064,.842)
        for(const a of [-1,1])b.prism('work',f,x+a*.654-.048,x+a*.654+.048,65.872,69.91,.018,.147,trim)
        b.prism('work',f,x-.739,x+.739,65.788,65.936,.019,.196,sill)
      }else if(k>=2){
        b.prism('work',f,x-.664,x+.664,65.65,69.651,.021,.078,[.731,.689,.607])
      }
      const next=row[i+1]
      if(next===undefined)continue
      const center=(x+next)/2,w=Math.min(.782,(next-x)*.209)
      for(const [lo,hi]of [[72.80,85.98],[86.39,89.761]]){
        b.prism('work',f,center-w/2,center+w/2,lo,hi,.01,.14,chalk)
        b.prism('work',f,center-w*.61,center+w*.61,hi-.218,hi-.023,.009,.213,trim)
        b.prism('work',f,center-w*.585,center+w*.585,lo,lo+.246,.021,.177,sand)
      }
    }
    if(k===2)for(const u of [10.553,30.258])drain(b,f,u,.223,90.058,61.67)
    if(k===3||k===4)drain(b,f,.18,.238,90.057,62.168)
  }
}
