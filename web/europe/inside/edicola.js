// V35, Edicola Tarchetta. The fifth bay of the north aisle, looking
// towards the window of the Glories of the Virgin. Dall'Orto 3346–48
// for the small architectural members, Kamaras for the wider bay.
import faceStone from './bay35.json'
import atlas from './tarchetta.json'
import heights from './tarchetta.bin'
import {uv,mantle} from './reliefs.js'
import {line} from './stone.js'
const X=44.8,Z=-28.8
const black=0x383234,carbon=0x282426,soft=0x524749,trim=0x827972,gilt=0x9c6844
const material='tarchetta'
const saints=[
  [[.006,.543,.611],[.026,.481,.649],[.073,.467,.656],[.129,.484,.606],[.182,.467,.608],[.206,.372,.743],[.252,.305,.845],[.313,.273,.921],[.359,.238,.936],[.394,.224,.929],[.435,.146,.887],[.5,.065,.862],[.552,.024,.845],[.577,.254,.85],[.653,.24,.825],[.72,.253,.849],[.778,.248,.803],[.844,.268,.796],[.920,.232,.757],[.968,.192,.84],[.995,.154,.848]],
  [[.009,.417,.53],[.029,.365,.56],[.066,.352,.593],[.111,.355,.553],[.154,.386,.542],[.183,.265,.674],[.204,.19,.72],[.233,.036,.758],[.269,.046,.764],[.313,.096,.799],[.389,.063,.858],[.411,.164,.895],[.452,.182,.927],[.541,.203,.97],[.582,.208,.79],[.646,.257,.771],[.732,.282,.787],[.792,.282,.775],[.878,.297,.75],[.946,.41,.74],[.982,.255,.818],[.994,.253,.78]]
]
export function tarchetta(k){
  const block=(x,y,d,width,height,depth,color=black)=>k.box('stone',X+x,y,Z+d-depth*.5,width,height,depth,color)
  const surface=(tag,n,m,p,tint=0xffffff)=>k.grid(material,n,m,(u,v)=>{
    const [x,y,d,s=u,t=v,g=1]=p(u,v)
    return [X+x,y,Z+d,...uv(atlas,tag,s,t),g]
  },tint)
  const plate=(tag,x,y,d,w,h,tint)=>surface(tag,1,1,(u,v)=>[x+w*(u-.5),y+h*v,d],tint)
  const turned=(x,d,n,profile,tint)=>k.lathe('stone',X+x,Z+d,profile,n,tint)
  for(const [y,d,w,h,c] of [[0,.795,3.17,.083,carbon],[.083,.752,3.11,.477,black],[.56,.769,3.167,.089,soft],
    [.649,.605,2.89,.85,black],[1.499,.657,2.965,.055,carbon],[1.554,.737,3.017,.054,soft],
    [1.608,.767,3.11,.046,trim]])block(0,y,d,w,h,d,c)
  plate('base',0,.089,.755,3.11,.471)
  plate('band',0,.56,.773,3.164,.087)
  // A separate unlettered dark slab between the projecting pilaster bases.
  // The frontal flash obscures this surface in ed1L. Use a side return.
  block(0,.652,.634,1.56,.85,.048,black)
  plate('side',0,.672,.637,1.54,.802,0xc9beb3)
  block(0,1.654,.295,2.725,1.805,.295,carbon)
  block(0,1.654,.467,1.294,1.802,.195,black)
  block(0,1.654,.616,1.21,.183,.352,soft)
  block(0,1.801,.633,1.007,.05,.253,trim)
  // The recess narrows towards the back of the carved relief.
  surface('virgin',78,126,(u,v)=>{
    const edge=Math.min(1,u*21,(1-u)*21,v*33,(1-v)*33)
    const relief=heights[Math.round(v*126)*79+Math.round(u*78)]
    return [(u-.5)*.879,1.85+v*1.495,.547-.067*edge+relief*.000588,u,v,.9+.17*edge]
  })
  for(const q of [-1,1]){
    const rt=q===1,s=rt?'R':'L'
    k.grid('bay35',1,1,(u,v)=>[X+2.527*q+(u-.5)*2.086,4.413*v,Z+.014,...uv(faceStone,rt?'east':'west',u,v)])
    block(.478*q,1.831,.576,.081,1.53,.246,soft)
    block(q*.974,.641,.686,.377,.878,.224,carbon)
    plate('side',q*.974,.66,.689,.364,.847)
    block(q*1.324,.644,.638,.271,.858,.141,soft)
    plate('plinth',q*1.324,.679,.642,.225,.773)
    const x=.677*q,d=.591
    turned(x,d,24,[[1.653,.175],[1.694,.175],[1.724,.119],[1.752,.145],[1.79,.145],[1.818,.106],[1.87,.13],[1.917,.116],[1.975,.108]],black)
    turned(x,d,24,[[1.79,.145],[1.817,.141],[1.851,.142],[1.86,.13]],gilt)
    turned(x,d,24,[[1.86,.137],[1.903,.139],[1.953,.117],[1.961,.104]],trim)
    // Round dark marble, front half projected from the photograph.
    turned(x,d,22,[[1.948,.1008],[3.292,.0959]],carbon)
    surface('col'+s,20,12,(u,v)=>{
      const a=(u-.5)*Math.PI,r=.106-.006*v
      return [x+r*Math.sin(a),1.945+1.348*v,d+r*Math.cos(a),.5+.497*Math.sin(a),v,.77+.26*Math.cos(a)]
    })
    turned(x,d,24,[[3.272,.103],[3.301,.104],[3.323,.093],[3.42,.155],[3.496,.173],[3.502,.165]],trim)
    surface(rt?'cpr':'cpl',16,4,(u,v)=>{
      const a=(u-.5)*Math.PI,r=.104+.068*v
      return [x+r*Math.sin(a),3.293+.21*v,d+r*Math.cos(a),.5+.496*Math.sin(a),v]
    })
    const wing=1.005*q
    block(wing,1.652,.515,.412,.387,.244)
    block(wing,2.008,.568,.468,.072,.296,soft)
    block(wing,2.079,.508,.235,.19,.251,trim)
    plate('base'+s,wing,2.079,.512,.22,.191)
    for(const e of [-1,1])block(wing+.194*e,2.071,.445,.046,1.057,.161,soft)
    surface('dome'+s,20,8,(u,v)=>{
      const a=Math.PI*(u-.5),b=v*Math.PI/2
      return [wing+.172*Math.sin(a)*Math.cos(b),3.007+.163*Math.sin(b),.413-.108*Math.cos(a)*Math.cos(b),.5+.5*Math.sin(a)*Math.cos(b),Math.sin(b)]
    })
    for(const [y,rad] of [[3.004,.174],[2.982,.177]])k.rib('stone',line(18,t=>[X+wing+rad*Math.sin((t-.5)*Math.PI),y,Z+.433-.116*Math.sin(t*Math.PI)]),.013,trim)
    const ht=rt?.748:.788
    mantle(k,material,atlas,rt?'right':'left',saints[rt?1:0],(a,h,z)=>[X+wing+a*ht,2.271+h*ht,Z+.443+z*ht],{tint:0xfffdf9,depth:.365})
    block(1.319*q,1.656,.514,.245,1.847,.254)
    for(const [y,h,w,d0,t] of [[1.66,.078,.29,.557,carbon],[1.738,.067,.236,.562,soft],[1.805,.043,.26,.547,gilt],
      [1.848,.049,.249,.549,black],[1.897,.047,.283,.56,soft],[3.269,.087,.265,.549,soft],[3.356,.111,.304,.566,trim]]){
      block(q*1.319,y,d0,w,h,.14,t)
    }
    plate('pil'+s,q*1.319,1.956,.518,.217,1.299)
    plate(rt?'cpr':'cpl',q*1.319,3.357,.57,.304,.12)
    block(q*.998,3.174,.413,.443,.305,.222,black)
    for(const y of [3.197,3.393,3.448])block(q*.986,y,.474,.442,.027,.171,soft)
  }
  block(0,3.347,.596,1.105,.14,.234)
  for(const [y,w,d,h,c] of [[3.465,2.88,.613,.08,black],[3.545,2.934,.677,.049,soft],[3.594,2.893,.629,.224,black],
    [3.818,2.994,.64,.056,carbon],[3.874,3.015,.713,.061,black],[3.935,3.087,.755,.053,trim],[3.988,2.797,.587,.047,black]]){
    block(0,y,d,w,h,d,c)
  }
  plate('acanthus',0,3.593,.635,2.89,.224)
  plate('dentils',0,3.818,.646,2.97,.056)
  block(0,3.501,.776,1.649,.063,.234,black)
  block(0,3.564,.809,1.736,.049,.256,soft)
  block(0,3.613,.783,1.649,.307,.236,black)
  surface('acanthus',26,3,(u,v)=>[(u-.5)*1.644,3.613+.217*v,.792,.21+u*.58,v])
  plate('dentils',0,3.832,.791,1.639,.069)
  block(0,3.901,.865,1.819,.147,.418,soft)
  plate('step',0,3.901,.869,1.816,.146)
  block(0,4.419,.161,6.396,.074,.161,0x8e7961)
  block(0,4.484,.242,6.399,.074,.242,0xd1c4ad)
  block(0,4.558,.187,6.397,.084,.187,0xcfbfa3)
  const crest=[1,.87,.76,.58,.57,.46,.38,.21,.18,.142,.132,.083,.12,.06,0]
  surface('frieze',34,14,(u,v)=>{
    const j=Math.round(v*14),t=crest[j]
    return [(u-.5)*1.452*t,4.043+.318*v,.533+.039*Math.cos((u-.5)*Math.PI),.5+t*(u-.5),v]
  })
}
