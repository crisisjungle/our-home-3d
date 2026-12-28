// One continuous carved surface per moulding, joined at each cusp.
// The Zairon glass negative is an independent layer behind the stone.
import {tracery,centre} from '../../milan/tracery.js'
import {crown,line} from '../stone.js'
import opening from './opening.json'

export function eastRose(k,point,glass){
  const y=opening.sill
  const p=(x,h,d)=>point(-x,y+h,glass+d)
  const colours=[0x423833,0x4b4137,0x55463c]
  tracery(2,(rows,type)=>{
    const sun=type==='star',n=rows.length-1,m=rows[0].length-1
    k.grid('stone',m,n,(u,v)=>{
      let [x,h,d]=rows[Math.round(v*n)][Math.round(u*m)]
      if(sun){
        // Ten golden triangles on the Bertini glass determine the
        // angular offset of the inward bevel. Keep the undercuts open.
        const [a,b]=rows[Math.round(v*n)][m/2]
        const X=.782227*x+.217773*a,Y=.782227*h+.217773*b-centre
        x=.00937+1.071874*X-.009622*Y
        h=18.32373+.009622*X+1.071874*Y
        d*=.437117
      }else{
        h+=.074*Math.max(0,Math.min(1,(h-12)/3.45))
        d*=.572
      }
      const low=h<9.6?1:.702
      const dim=sun?.621:1
      return [...p(x,h,d),x*.69,h*.612,low*dim*(.479+Math.min(.69,5*d))]
    },sun?0x554f48:colours[type])
  },true)
  const r=opening.width/2
  // Separate the soffit from the glass. Its visible edge is lower than
  // the outer 23.70 m point. The raking mouldings meet on the axis.
  const tip=(t,v,d=0)=>{
    const s=Math.sin(Math.PI*(t-.5))
    const Y=16.58+crown(s,r,7.12)
    const h=16.327+crown(s,r,6.668)
    return p(s*r,h+v*(Y-h),.039+.052*(1-v)+d)
  }
  k.grid('stone',112,3,(u,v)=>[...tip(u,v),u*3.726,v*.32,.541+.08*v],0x57493f)
  for(const [v,d,R,c] of [[.038,.016,.049,0x615247],[.201,.032,.089,0x493e36],
    [.329,.053,.043,0x7f7063],[.697,.047,.126,0x645746],[.829,.071,.04,0x706051]]){
    k.rib('stone',line(84,t=>tip(t,v,d)),R,c,7)
  }
  for(let j=1;j<=10;j++){
    const span=j<5||j>=8?r:r/3
    k.rib('iron',[p(-span,1.2*j,.018),p(span,1.2*j,.018)],j===5?.029:.014,0x302b28,5)
  }
}
