import {aiuto,rose,calvary} from './paintings.js'
import {pontiffs} from './pontiffs.js'
import {portal} from './vestry.js'
import {northTurn} from './corner.js'
import {respond} from '../bases.js'
export function ambulatory(k,s){
  portal(k,s)
  pontiffs(k,s)
  const material=s<0?'northAshlar':'southAshlar'
  // Locate the wall surface at |z|=19.2. The body is recessed by 20 mm.
  k.grid(material,1,1,(u,v)=>{
    const x=126.6+(1-2*u)*10.2*s,y=v*31.2
    return [x,y,s*19.2,(x-126.4)/10.4,y/7.15]
  })
  if(s<0){
    respond(k,126.4,s,19.1724,.7053)
    northTurn(k)
    rose(k)
    calvary(k)
  }else{
    respond(k,126.4,s,18.8459,.6589)
    aiuto(k)
  }
}
