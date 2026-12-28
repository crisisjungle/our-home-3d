// The walk pans past three pedimented confessionals and a fourth with
// a straight cornice. Only timber samples are borrowed from Topher's
// photograph. All four outlines come from the ambulatory walk.
import dim from './dedication.json'
import * as T from 'three'
import {tablets} from './tablets.js'
import atlas from './carlo.json'
import {line,tau,workshop} from '../stone.js'
import {pale,ivory} from './tablets.js'

const [x1,x2,x3,x4,d1,d2,d3,d4,w,W,h,H,peak,crown,back,base]=dim.wood
const shapes=[x1,x2,x3,x4].map((x,j)=>({x,d:[d1,d2,d3,d4][j],width:j===1?W:w,
  y:j===1?H:h,tip:j===1?crown:peak,round:j===1}))
const [axis]=dim.tablet
const [arm,,sconce]=dim.tablet.slice(-3)
const ebony=0x2e201a,oak=0x553625,sable=0x502f22,glint=0x8e6648,shadow=0x160f0d
const black=0x36322e,blue=0x514f46
const mix=(l,r,t)=>l+(r-l)*t
const sides=[-1,1]
export function woodBlocks(x,z){
  const d=149.684-x,u=Math.abs(z-axis)
  if(d>2.36||u>6.41)return false
  if(d<sconce+.612&&u<.641)return true
  return shapes.some(a=>Math.abs(z-a.x)<a.width+.53&&d<a.d+.457)
}
export function confessionals(k,t){
  for(const entry of shapes)booth(k,t,entry)
}
function booth(k,t,entry){
  const {x,d,width:r,y,tip,round}=entry
  const box=(u,b,v,l,h,z,c)=>t.box(x+u,b,v,l,h,z,c,'oak')
  const rod=(curve,w,c=sable,div=7)=>t.bar('oak',curve.map(([u,y,z])=>[u+x,y,z]),w,c,div)
  const wood=(id,u,b,v,l,h,c)=>t.paint(id,x+u,b,v,l,h,c)
  const fat=r-.153,mid=d-.117,dx=d-back
  // Separate low platforms and the kneeling boards at both sides.
  box(0,0,(d+back)*.5,r*2+.479,base,dx+.163,ebony)
  box(0,base-.007,(d+back)*.5,r*2-.046,.083,dx+.218,ebony)
  box(0,base+.076,(d+back)*.5,r*2-.12,.133,dx+.077,sable)
  box(0,base+.113,d,.874,.073,.212,oak)
  for(const s of sides){
    box(s*(r+.023),base,(back+mid)*.5,.451,.051,dx-.134,oak)
    box(s*(r+.086),base+.042,(back+mid)*.5,.237,.014,dx-.176,glint)
  }
  box(0,base+.126,back,r*2-.234,y-base-.212,.091,ebony)
  box(0,base+.145,mid-.117,r*2-.214,y-base-.193,.118,ebony)
  box(0,y-.088,(mid+back)*.5,r*2-.116,.105,dx+.091,sable)
  // The private opening is arched, shadowed and open in side elevation.
  // Two stiles, an arched return and the inner screen remain separate.
  for(const s of sides){
    const side=r-.161
    const ctr=(mid+back)*.5,half=(mid-back)*.333
    const knee=.267,span=y-.841, rise=.356
    box(s*.389,.262,ctr,.049,y-.522,dx-.257,shadow)
    box(s*.464,.208,ctr,.066,.619,dx-.114,ebony)
    box(s*(side-.09),.253,ctr,.152,.103,dx-.31,sable)
    box(s*(side-.123),1.014,ctr,.171,.052,.593,oak)
    for(const z of [back+.064,mid-.048]){
      box(s*side,knee,z,.167,y-.352,.182,oak)
    }
    for(const end of [0,1]){
      k.grid('oak',21,2,(u,v)=>{
        const a=u*Math.PI
        const z=ctr+half*Math.cos(a),b=span+rise*Math.sin(a)
        return t.g(x+s*(side+.062-.13*end),mix(b,y-.062,v),z)
      },sable)
    }
    k.grid('oak',21,1,(u,v)=>t.g(x+s*(side+.062-.13*v),span+rise*Math.sin(u*Math.PI),ctr+half*Math.cos(u*Math.PI)),shadow)
    rod(line(21,u=>[s*(side+.064),span+rise*Math.sin(u*Math.PI),ctr+half*Math.cos(u*Math.PI)]),.031,oak)
    for(const s2 of sides)rod([[s*(side+.064),knee,ctr+half*s2],[s*(side+.064),span,ctr+half*s2]],.027,oak)
    // Moulded pilasters, head and foot rings.
    const u=s*fat
    box(u,.206,mid,.255,y-.29,.222,sable)
    wood('stile',u,.229,mid+.112,.193,y-.364,round?0xaa9389:0x958882)
    box(u,.19,mid+.051,.232,.396,.16,sable)
    box(u,.549,mid+.057,.254,.048,.178,ebony)
    rod([[u,.517,mid+.125],[u,y-.248,mid+.125]],.051,oak,10)
    const [a,,c]=t.g(x+u,0,mid+.127)
    for(const b of [.387,.615,1.106,1.337,y-.363]){
      k.lathe('oak',a,c,[[b,.051],[b+.018,.077],[b+.036,.083],[b+.061,.069],
        [b+.079,.064],[b+.103,.084],[b+.112,.051]],10,sable)
    }
    box(u,y-.285,mid+.033,.255,.153,.205,oak)
    box(u,y-.137,mid+.073,.289,.037,.18,ebony)
  }
  const half=round?.393:.391,bottom=.931,high=y-.965
  const fn=q=>high+.363*Math.sqrt(Math.max(0,1-q*q))-(round?0:.057*(1-Math.abs(q)*2))
  box(0,.216,mid,.975,y-.36,.132,sable)
  wood('walnut',0,.281,mid+.069,.727,.475,round?0x958781:0xb09c89)
  for(const u of sides){
    box(u*.379,.228,mid+.087,.038,.553,.051,oak)
    rod([[u*half,bottom,mid+.106],[u*half,fn(u),mid+.106]],.026,ebony)
  }
  for(const [b,h] of [[.218,.049],[.773,.054],[.866,.094]])box(0,b,mid+.087,.921,h,.067,sable)
  t.drape('walnut',24,12,(u,v)=>{
    const q=u*2-1,Y=mix(bottom,fn(q),v)
    return [x+half*q,Y,mid+.077,u,(Y-bottom)/(high+.44-bottom),round?.982:.223]
  })
  for(const [r,z,c] of [[.041,.101,ebony],[.024,.143,oak],[.011,.163,sable]]){
    rod(line(32,u=>[half*(u*2-1),fn(u*2-1),mid+z]),r,c)
  }
  for(const s of sides){
    t.box(x+s*.378,1.54,mid+.138,.066,.045,.046,black,'iron')
    t.bar('iron',[[x+s*.378,1.512,mid+.161],[x+s*.378,1.58,mid+.161]],.015,black)
  }
  // Cornice and the three triangular gables.
  for(const [b,h,l,D,c] of [[y-.225,.094,r*2-.036,.074,sable],[y-.131,.04,r*2-.012,.144,ebony],
    [y-.091,.036,r*2+.011,.161,oak],[y-.055,.054,r*2+.055,.201,ebony]]){
    box(0,b,(mid+back)*.5,l,h,mid-back+D,c)
  }
  if(!round){
    const crest=y+.29
    k.grid('oak',20,1,(u,v)=>t.g(x+(u-.5)*1.85*r,y+v*.292*(1-Math.abs(2*u-1)),d-.05),sable)
    for(const s of sides){
      k.grid('oak',1,1,(u,v)=>t.g(x+s*r*u,mix(crest,y,u),mix(back-.01,d,v)),ebony)
      for(const [l,dy,z,c] of [[.058,.018,-.031,ebony],[.024,.053,.017,oak],[.019,-.068,.007,ebony]]){
        rod([[0,crest+dy,d+z],[s*r,y+dy,d+z]],l,c)
      }
    }
  }
  const post=d-.112
  const low=round?y:y+.297
  box(0,low,post,.068,tip-low,.07,ebony)
  box(0,tip-.137,post,.211,.049,.064,ebony)
  for(const s of sides)rod([[s*.081,tip-.129,post],[s*.108,tip-.103,post]],.029,sable)
  box(0,low-.013,post,.18,.072,.119,sable)
}

// Low free-standing dark candelabrum on the centreline of the pavement.
// It is present in the moving images but absent in the Dall'Orto survey.
export function votive(k,t){
  const {g,box,bar}=t,u=axis,d=sconce
  for(const [b,l,h,c] of [[.002,.629,.093,pale],[.095,.592,.039,ivory],[.134,.5,.102,pale],
    [.236,.522,.031,ivory],[.267,.47,.07,ivory]])box(u,b,d,l,h,l*.811,c)
  const lathe=(a,b,c,pairs,n=14)=>{
    const [X,,Z]=g(u+a,0,d+b)
    k.lathe('iron',X,Z,pairs,n,c)
  }
  lathe(0,0,black,[[.333,.216],[.361,.216],[.369,.164],[.381,.133],[.423,.094],[.478,.057],
    [.491,.064],[.514,.066],[.532,.047],[1.095,.037],[1.134,.052],[1.194,.049],[1.2,.057],
    [1.263,.044],[1.346,.075],[1.387,.091],[1.428,.058],[1.469,.041],[arm-.181,.029],[arm-.162,.074],
    [arm-.084,.067],[arm-.055,.029],[arm-.036,.041],[arm,.008]],17)
  const curve=(p,r,c=black)=>bar('iron',p.map(([a,b,v])=>[u+a,b,d+v]),r,c)
  for(const dir of sides){
    const l=dir*.493
    curve([[0,1.267,0],[l*.372,1.321,.021],[l*.811,1.332,.03],[l,1.396,.01],[l,1.47,0]],.019)
    for(const j of [1,2,3]){
      const a=l*j*.356,b=1.581+.044*(j%2),q=.039*(2*(j%2)-1)
      curve(line(24,w=>[a-dir*(.121-.055*w)*Math.sin(w*1.775*Math.PI),
        1.393-(.077-.054*w)*Math.cos(w*1.775*Math.PI),q]),.014)
      curve([[a*.817,1.392,q],[a,1.527,q],[a,b,q]],.012)
      lathe(a,q,blue,[[b-.074,.012],[b-.042,.047],[b-.018,.069],[b-.01,.052],[b,.048],
        [b+.012,.052],[b+.013,.017],[b+.041,.011]],9)
      curve(line(12,w=>[a+.052*Math.sin(w*tau),b+.018,q+.052*Math.cos(w*tau)]),.007)
    }
    curve([[0,arm-.14,0],[.092*dir,arm-.122,0],[.097*dir,arm-.08,0]],.021)
  }
}

export function portable(group,mats){
  const k=workshop(mats,'中央花窗 · 走拍陈设')
  const assembly=new T.Group()
  const t=tablets(k,Math.PI*.5,(u,y,d)=>[150.964-d,y,u],atlas,'carlo')
  confessionals(k,t)
  votive(k,t)
  k.finish(assembly)
  assembly.name='四座告解亭与烛台'
  group.add(assembly)
  return assembly
}
