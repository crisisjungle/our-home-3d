// First two bays of the north aisle. The glass face is inside the splayed
// reveal. Its width includes two stone mullions and the covered edges of
// the three glass panels. Coordinates for each row run down a 1024 guide.
import mixedLight from './assemblage.webp'
import davidColours from './carpi-fields.webp'
import measures from './lights.json' with {type:'json'}
import {peak,arch,loop} from '../aisles/register.js'

export const fonteGlass={mixedLight,davidColours}
export function observedOpening(b){
  const f=measures[b.n]
  if(!f)return
  // About four centimetres per edge are hidden by the lead and jamb.
  return {...b,...f,width:2*f.step+f.clear+.08}
}
export function fonteWindow(k,b,p,iron){
  const {n,width:w,height:h,step:a,clear,bars,apex,rise,bottom}=b
  const rose38=n===38,top=apex-rise,r=w/2
  const key=rose38?'mixedLight':'davidColours'
  const y=v=>apex-v*h/1024
  const guide=u=>u*a/58
  const edge=(pts,d,rad,shade)=>k.rib('stone',
    pts.map(([u,v])=>p(u,v,d-.49)),rad,[0x806f60,0xabadaf,0xd0d1d0][shade],rad<.04?7:10)
  const ring=(d,t)=>[[-r-d,bottom],...arch(0,top,2*r+2*d,rise+t,20),[r+d,bottom]]
  k.grid(key,68,11,(u,v)=>{
    const x=(u-.5)*w,Y=bottom+(top+peak(2*u-1,w,rise)-bottom)*v
    return [...p(x,Y,-.511),.5+x/a*58/176,(Y-bottom)/h,rose38?.977:1.187]
  })
  edge(ring(.061,.056),.079,.102,1)
  edge(ring(.091,.086),.169,.056,2)
  edge(ring(.132,.118),.217,.031,1)

  const shaft=(a-clear)*.438
  const neck=y(127)
  for(const q of [-1,1]){
    const x=q*.5*a
    const pole=[[x,bottom],[x,neck]]
    edge(pole,.092,shaft,1)
    edge(pole,.198,.066,2)
    edge(pole,.237,.030,1)
    for(const d of [-1,1]){
      const z=x+d*shaft*.667
      edge([[z,bottom],[z,neck-.108]],.154,.037,1)
    }
    // The two outer heads spring on either side of the low centre head.
    const cap=[ [x,neck],[x+.009*q,y(119)],[x+.044*q,y(108)],[x+.14*q,y(99)],[x+.268*q,y(90)] ]
    edge(cap,.11,.092,1)
    edge(cap,.175,.035,2)
  }

  const tracery=(x,v,centre,upper)=>{
    // Both the upper and lower openings have the same small inset
    // diamond. At the top there is more glazing below the outer diamonds.
    const base=y(v),outer=upper&&!centre
    const tip=outer?29.5:upper?3.9:11
    const jewel=upper?(centre?132:103):(v-31.5)
    const high=outer?68:upper?45:46
    const spring=outer?y(v-19):base-.012
    const cap=arch(x,spring,clear+.06,y(v-tip)-spring,12)
    edge(cap,.063,upper?.033:.047,1)
    edge(cap,.119,upper?.016:.022,2)
    const feet=arch(x,outer?y(v-21):base-.054,clear+.148,
      y(v-high)-(outer?y(v-21):base-.054),12)
    edge(feet,.12,.068,1)
    edge(feet,.19,.027,2)
    const half=(upper?9.7:5.2)*a/58
    const mid=y(jewel)
    const eye=[[x-half,mid],[x,mid+half*1.19],[x+half,mid],[x,mid-half*1.19],[x-half,mid]]
    if(!upper){
      edge(eye,.103,.023,1)
      edge(loop(x,mid,half,16),.139,.019,2)
    }
    for(const q of [-1,1]){
      const start=outer?y(v-18.5):base+.012
      edge([[x+.326*q,start],[x+q*.277,(mid+start)/2],[x+q*half,mid]],
        .062,.041,1)
    }
    if(upper)return
    // A dark projecting stone finial reaches into the glass above.
    // The middle one is one course higher than the outer pair.
    const highPoint=y(v-86),root=y(v-42)
    const stick=[[x,root],[x,highPoint]]
    edge(stick,.143,.092,1)
    edge(stick,.232,.031,2)
    for(const d of [54,64,72]){
      const z=y(v-d)
      edge([[x-.126,z],[x+.126,z]],.164,.039,1)
      edge([[x-.107,z+.04],[x+.107,z+.04]],.165,.018,2)
    }
    for(const q of [-1,1]){
      const flower=[[x,highPoint-.134],[x+q*.121,highPoint-.051],[x+q*.113,highPoint+.06],[x,highPoint+.035]]
      edge(flower,.153,.043,1)
    }
    edge([[x,highPoint-.079],[x,highPoint+.129]],.177,.045,2)
  }

  for(const j of [-1,0,1]){
    const x=j*a,mid=!j,lower=bars[mid?6:5]
    for(const q of [-1,1]){
      const side=x+q*(clear/2+.009)
      iron([[side,bottom],[side,y(bars[11])]],.012,.015)
    }
    for(const [i,v] of bars.entries()){
      if(i===6&&j!==0){
        for(const q of [-1,1])iron([[x+q*.106,y(v)],[x+q*(clear/2+.01),y(v)]],.026,.024)
      }else if(i===7&&j===0){
        for(const q of [-1,1])iron([[x+q*.119,y(v)],[x+q*(clear/2+.01),y(v)]],.026,.023)
      }else iron([[x-clear/2-.013,y(v)],[x+clear/2+.013,y(v)]],.029,i===0?.028:.023)
    }
    tracery(x,lower,mid,false)
    tracery(x,bars[11],mid,true)
  }

  const cy=y(59),radius=guide(45)
  edge(loop(0,cy,radius+.043,48),.108,.071,1)
  edge(loop(0,cy,radius+.079,48),.175,.037,2)
  if(rose38){
    // Three round openings with their own flower in photo 02.
    for(const [u,v] of [[0,35],[-20.5,71],[20.5,71]]){
      const x=guide(u),centre=y(v-1.5),rad=guide(21.1)
      edge(loop(x,centre,rad,36),.088,.054,1)
      edge(loop(x,centre,rad+.032,36),.146,.024,2)
    }
  }else{
    // V39 has four curved sides around one central diamond.
    for(let j=0;j<4;j++){
      const path=Array.from({length:21},(_,i)=>{
        const t=i/20,phi=(j+t)*Math.PI/2
        const r=radius*(.514+.454*(2*t-1)**2)
        return [r*Math.sin(phi),cy+r*Math.cos(phi)]
      })
      edge(path,.111,.053,1)
      edge(path,.174,.023,2)
    }
  }
}
