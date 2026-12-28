import {P,A,M} from './kit.js'
import {atGrille} from './grille.js'

export const pews=[ [8.333,6,.836],[13.847,7,.826],[20.109,7,.815],[26.622,6,.82] ]
export const centre=1.163,end=4.271
export const pierHalf=i=>i===0?.953:i===4||i===5?1.103:i>5?1.015:.702
export const pewBacks=pews.flatMap(([x,n,d])=>Array.from({length:n},(_,i)=>x+i*d))
export const piers=A.flatMap(x=>[[x,-P.pier],[x,P.pier]])
export function ground(x,z){
  const a=Math.abs(z)
  if(x<33.267)return 0
  if(a<4.64&&x>33.371+.229*a){
    const d=x-33.371-.229*a
    return Math.min(3,1+Math.floor(d/.311))*.137
  }
  if(x>46.317&&a>6.413)return .164
  return 0
}
export function canWalk(x,z){
  const a=Math.abs(z)
  if(x<1.346||x>55.31||a>P.outer-.396)return false
  if(a>8.881)return false
  if(x<6.574&&a>4.157)return false
  if(atGrille(x,a))return false
  // The three shallow carpeted steps can be climbed to the landing.
  // Leave clear space around the table, lectern and choir seating.
  if(x>33.177&&a<4.865&&(a>1.317||x>35.731))return false
  if(a>4.228&&a<7.056){
    for(let i=0;i<A.length;i++)if(Math.abs(x-A[i])<pierHalf(i)+.219)return false
    if(Math.abs(x-A[5]+.684)<1.852)return false
  }
  if(z<-2.85&&z> -6.996&&x>30.975&&x<37.881)return false
  if(x>37.311&&x<41.106&&a>7.862)return false
  if(x>43.049&&x<46.241&&a<7.943)return false
  if(x>54.142&&a>6.171)return false
  return !pews.some(([u,n,d])=>x>u-.38&&x<u+(n-1)*d+.657&&a>centre-.224&&a<end+.257)
}
