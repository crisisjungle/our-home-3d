import {tablets,ivory,earth,pale,bronze,brass,iron} from './tablets.js'
import atlas from './rosario.json'

const mix=(l,r,t)=>l+(r-l)*t
const span=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n))
const PI=Math.PI
const walnut=0x3f3026, dark=0x29211a
function cloth(t){
  // Outer rails in the registered Arendt view. The eleven pendant ends are
  // below five cartouches, with the narrative medallions on the other sides.
  const {box,bar,paint,carve}=t
  const c=-.09378,w=1.41946,y=.47973,h=3.80406,d=.20468
  const x=w-.108,H=h-.226,b=y+.113
  box(c,y,.084,2*w,h,.188,walnut,'oak')
  box(c,b,.176,x*2,H,.012,0x715033,'oak')
  for(const s of [-1,1]){
    const low=s<0?y:y+h-.11
    box(c+s*(w-.049),y,.178,.0975,h,.053,dark,'oak')
    box(c,low,.177,2*w-.037,.11,.055,dark,'oak')
    box(c+s*(w-.019),y,.203,.032,h,.013,0x3c342d,'iron')
    box(c,low+.047+s*.046,.204,2*w,.019,.013,0x3c342d,'iron')
    box(c+s*(x+.002),b-.023,.201,.019,H+.044,.018,0xa38c6f,'iron')
    box(c,y+(s<0?.106:h-.11),.201,2*x,.008,.018,0xa38c6f,'iron')
    for(const j of [.174,.498,.805]){
      box(c+s*(w-.027),y+j*h,.215,.04,.061,.016,iron,'iron')
      bar('iron',[[c+s*(w-.018),y+j*h,.22],[c+s*(w-.018),y+j*h+.059,.22]],.007,pale)
    }
    for(const u of [-.576,.576]){
      box(c+u,y-.037,.102,.042,.054,.047,iron,'iron')
      box(c+u,b+H-.134,.172,.024,.127,.029,iron,'iron')
    }
  }
  const ribbon=carve('silk',(X,Y,D,f,U,V)=>[c+(X/528-.5)*2*x,b+H*(1-Y/736),D,U/528,1-V/736,f])
  const {mesh,trace,pierced}=ribbon
  const fold=(X,Y)=>.0032*Math.sin(X*.082+Y*.0049)*(.23+Y/740)+.00157*Math.sin(Y*.06+X*.026)
  const cloth=(X,Y,D=.191,f=1)=>[X,Y,fold(X,Y)+D,f]
  trace([[20,25,.188],[510,24,.189]],.007,brass,'gold')
  for(const X of [20,510])trace([[X,23,.185],[X,30,.187]],.013,bronze,'iron')
  // Lower scallops are cut to the hanging's contour. The oak backing is
  // directly visible between them; it carries no baked tassel silhouettes.
  const tassels=[39,84,130,177,224,271,318,365,413,460,505]
  const toe=[661,678,665,681,664,681,665,683,664,679,661]
  const sides=[680,705,698,715,699,716,698,715,699,708,685]
  function edge(X){
    const i=Math.max(0,Math.min(tassels.length-2,tassels.findLastIndex(n=>n<=X)))
    const t=Math.max(0,Math.min(1,(X-tassels[i])/(tassels[i+1]-tassels[i])))
    return mix(toe[i],toe[i+1],t)-21*Math.sin(PI*t)**4
  }
  mesh(101,83,(u,v)=>{
    const X=34.5+474.5*u-(1.-v)*3.3
    return cloth(X,mix(edge(X),28,v),.19,.984)
  })
  // Four borders of raised embroidery and the dark border of the image.
  for(const [l,r,q,s,count,vert] of [[43,502,31,118,5,0],[40,128,118,552,5,1],[416,504,118,553,5,1],[36,505,559,648,5,0]]){
    for(let i=0;i<count;i++){
      const xy=(u,v)=>[mix(l,r,vert?u:(i+u)/count),mix(s,q,vert?(i+v)/count:v)]
      mesh(12,12,(u,v)=>{
        const a=Math.sin(PI*u)*Math.sin(PI*v)
        return cloth(...xy(u,v),.191+.0027*a,.985+.084*a)
      })
    }
  }
  mesh(50,52,(u,v)=>cloth(131+282*u-1.5*(1-v),mix(557+2*u,119+2*u,v),.1925))
  for(const x of [130,414])mesh(1,29,(u,v)=>cloth(x-1.6+3*u,mix(558,119,v),.1942,.66))
  for(const Y of [119,558])mesh(28,1,(u,v)=>cloth(129+286*u,Y-1+2*u-v*2,.1946,.69))
  for(let i=0;i<tassels.length;i++){
    const X=tassels[i],end=sides[i],shoulder=toe[i]-1,W=(i%2?9:7)
    const w=fold(X,end)
    trace([cloth(X,shoulder-2),[X,shoulder+3,.191+w],[X,end-10,.191+w]],.0038,bronze,'iron',5)
    pierced([[shoulder+2,X-1,X+1],[shoulder+7,X-3.25,X+3.25],[end-5,X-W,X+W],[end-1,X-W*.93,X+W*.93],[end,X-W*.42,X+W*.42]],
      .19+w,.183,.006,10,1.058)
  }
  paint(null,c,b,d-.00198,2*x,H,0xffffff,'silkVeil')
}

// Late-fourteenth-century Pietà, a shallow marble relief. Sections in
// the rectified 3411 image. The heads, basin and instruments are proud of
// the field. Undercuts are constrained by the adjacent picture case.
function pieta(t){
  const {box,carve}=t
  const c=-2.2437,W=1.277,H=1.806,b=1.445
  const {mesh,trace,surface,pierced}=carve('pieta',(X,Y,D,f,U,V)=>
    [c+(X/437-.5)*W,b+(1-Y/596)*H,D,U/437,1-V/596,f])
  box(c,b+.037,.023,W-.065,H-.086,.061,earth)
  // A chamfered reveal and a stepping cornice with a deep drip.
  surface(18,422,47,561,.056,.965)
  pierced([[0,-14,451,.05],[11,-11,448,.046],[16,-5,442,.052],[20,2,435,.02],
    [28,6,431,.014],[41,13,423,-.005],[48,13,423,.018],[56,19,416,.009]],.092,-.002,0,24,1.012)
  for(const side of [0,1]){
    const mirror=points=>points.map(q=>[side?437-q[0]:q[0],...q.slice(1)])
    const shape=rows=>rows.map(([y,l,r,...q])=>[y,side?437-r:l,side?437-l:r,...q])
    pierced(shape([[57,16,58],[91,15,54],[189,16,53],[194,13,56],[199,15,54],[554,15,53]]),
      .073,0,.019,12,1.053)
    trace(mirror([[18,550,.078],[18,199,.078],[17,194,.087],[18,190,.078],[18,58,.078]]),.007,ivory,'stone')
    trace(mirror([[52,546,.061],[53,192,.067],[152,108,.078],[216,108,.077]]),.0084,pale,'stone')
  }
  pierced([[545,16,420],[550,10,426,.011],[558,15,421,.017],[574,10,425,.009],
    [579,8,427,.023],[587,7,430,.026],[593,6,431,.022],[596,5,432,0]],.084,-.003,.002,32,.986)
  // Brocade held by the angels, wings and tunics.
  pierced([[251,173,178],[267,164,258],[310,120,312],[351,101,335],[367,99,336],
    [393,110,329],[434,88,350],[472,92,349],[492,98,335],[522,112,317],[534,148,281]],
    .064,.055,.013,31,1)
  const wings=[
    [[177,103,106],[202,101,122],[221,95,129],[247,96,140],[272,111,146],[297,131,146]],
    [[165,324,330],[192,311,330],[215,297,351],[223,292,349],[242,282,355],[273,279,342],[301,290,309]]]
  const heads=[
    [[243,128,144],[250,119,150],[257,113,161],[270,117,158],[285,127,150],[289,132,144]],
    [[246,283,302],[253,278,313],[264,268,317],[274,273,313],[287,281,307],[291,289,300]]]
  const gowns=[
    [[267,113,122],[289,88,141],[310,84,151],[346,75,152],[400,68,130],[421,67,109],
     [438,83,126],[458,91,120],[478,68,114],[507,71,136],[533,78,163]],
    [[268,300,315],[280,276,341],[316,276,361],[370,300,368],[408,302,371],[433,306,337],
     [464,318,374],[494,303,336],[522,285,368],[538,282,350]]]
  for(let i=0;i<2;i++){
    pierced(wings[i],.066,.056,.021,18,1.07)
    pierced(gowns[i],.074,.059,.024,18,1.06)
    pierced(heads[i],.081,.066,.049,23,1.128)
  }
  pierced([[301,105,118],[318,92,104],[327,93,110],[338,121,162],[349,117,154],[376,143,150]],
    .096,.074,.02,14,.997)
  pierced([[274,303,316],[301,328,343],[319,329,355],[332,299,342],[348,285,309]],
    .092,.075,.02,14,.999)
  for(const [x,y,X,Y,w] of [[137,172,134,248,12],[177,161,177,248,6],[217,142,220,255,9],
    [251,164,251,249,8],[283,181,284,250,7]]){
    pierced([[y,x-w*.67,x+w*.67],[y+7,x-w,x+w],[y+18,x-w*.5,x+w*.5],[Y,X-w*.48,X+w*.48]],
      .065,.056,.013,10,1.109)
  }
  pierced([[106,208,228],[120,206,231],[130,196,243],[147,188,251],[154,199,236]],.071,.062,.016,12,1.07)
  // Halo and face. Short profile changes at the wrist and at the lips.
  pierced(span(15,t=>[317-35*Math.cos(PI*t),207-36*Math.sin(PI*t),207+36*Math.sin(PI*t)]),
    .082,.059,.006,18,1.16)
  pierced([[340,209,235],[347,198,251],[357,181,257],[376,184,253],[392,194,250],[414,201,246],
    [427,198,251],[439,188,260],[452,184,260]],.095,.072,.031,20,1.04)
  pierced([[296,196,207],[302,191,218],[313,185,225],[326,188,229],[338,195,230],[347,204,224],[356,212,219]],
    .108,.081,.045,22,1.115)
  pierced([[351,187,210],[362,173,199],[386,165,187],[417,164,176],[441,164,175],[445,160,178]],
    .101,.085,.023,14,1.048)
  pierced([[350,233,249],[356,240,254],[379,252,263],[386,229,267],[391,213,267],[398,203,264],[400,199,247]],
    .117,.098,.025,17,1.066)
  pierced([[441,140,302],[446,125,311,.016],[455,120,314,.025],[463,127,310,.02],[469,131,305,.011],
    [478,131,305,.008],[487,122,313,.019],[498,121,315,.022],[500,128,307,.012]],.118,.064,.007,22,.985)
  pierced([[499,141,300],[508,145,295],[524,158,286],[536,178,266],[543,210,228]],.083,.062,.057,26,1.017)
}

// Copy of the Crismon Sancti Ambrosii. The lower epigraph is set in the
// wall; the two projecting feet and the volutes are not part of its slab.
function crismon(t){
  const {box,carve,paint}=t
  const c=2.2755,Y=2.344,W=1.589,H=2.493
  const {mesh,pierced,surface,trace}=carve('crismon',(X,y,D,f,U,V)=>
    [c+(X-193)*W/386,Y+(369-y)*H/598,D,U/386,1-V/598,f])
  box(c,1.147,.007,.978,.29,.025,pale)
  paint('crismonText',c,1.153,.021,.967,.273)
  pierced([[144,71,315],[161,39,347],[169,39,347],[174,5,381],[194,10,376],
    [267,22,364],[512,12,374],[543,68,318],[558,66,319]],.043,-.002,.002,23)
  surface(47,339,195,504,.058,1.115)
  surface(67,318,177,196,.059,1.098)
  // Separate carved roundel. Trace the cut into the stone in the original
  // perspective-corrected image, preserving both alpha and omega.
  mesh(99,10,(u,v)=>{
    const a=2*PI*u,r=137.73-3.32*v
    return [193+r*1.021*Math.cos(a),369+r*.98*Math.sin(a),.0591+Math.abs(v-.5)*.0032,1.079]
  })
  for(let j=0;j<4;j++){
    const a=j*PI/4
    const xy=(r,s)=>[193+r*Math.sin(a)+s*Math.cos(a),369+r*Math.cos(a)-s*Math.sin(a)]
    mesh(2,16,(u,v)=>[...xy(247*v-123,(u-.5)*3.8),.0603+.0017*Math.abs(u-.5),1.15])
  }
  for(let i=0;i<2;i++){
    const sign=i?-1:1
    const mirror=rows=>rows.map(([y,x,u,...z])=>[y,i?386-u:x,i?386-x:u,...z])
    const rev=p=>p.map(([x,...q])=>[i?386-x:x,...q])
    pierced(mirror([[162,40,124],[169,6,117],[212,6,47],[243,1,50],[250,14,47],[262,10,47],[301,17,46],
      [487,16,46],[506,13,51],[515,26,64],[535,48,90],[545,55,88]]),.083,.042,.018,16,1.12)
    trace(rev([[42,192,.094],[39,487,.094],[44,499,.093],[56,501,.093],[68,515,.093]]),.008,iron,'iron',7)
    pierced(mirror([[513,17,29],[519,7,42],[531,0,50],[544,1,35],[548,8,25],[556,13,20]]),
      .082,.017,.033,14,1.126)
    pierced(mirror([[539,52,103],[550,34,100,.015],[563,32,101,.01],[565,28,105,.044],[574,23,109,.04],
      [576,28,107,.02]]),.091,.015,.003,16,.936)
    pierced(mirror([[572,35,112],[582,42,92],[591,78,84]]),.071,.019,.007,15,1.01)
    pierced(mirror([[92,51,69],[108,41,62],[122,38,61],[135,6,45],[150,4,32],[167,12,24]]),
      .052,.01,.021,12,1.11)
    // The two table returns stand clear of the small inscription.
    pierced(mirror([[56,16,117],[65,17,110,.012],[72,21,117],[84,25,116,-.018],
      [91,35,117,-.047],[105,48,116,-.06]]),.139,.016,.004,18,.9)
  }
  pierced([[511,61,325],[519,60,326,.011],[527,60,326,.022],[540,67,319,.014],[549,65,321]],
    .086,.035,0,25,1.089)
  pierced([[539,111,276],[552,123,263],[577,158,228],[586,178,208],[595,188,198]],
    .061,.018,.029,16,1.101)
  pierced([[103,65,321],[116,63,323],[137,50,336],[146,38,348],[149,38,348,.019],[154,38,348,.033],
    [159,40,346,.015],[170,37,349,.017],[175,38,348,.01]],.078,.007,.004,24,1.101)
  pierced([[1,183,203],[6,163,224],[16,144,241],[31,128,257],[49,115,271],[65,106,280],
    [89,108,278],[107,112,274]],.115,.003,.013,25,1.103)
  pierced([[25,173,213],[32,157,229],[48,145,241],[74,152,234],[89,165,221],[102,192,205]],
    .128,.099,.037,20,1.147)
}
export function southBay(k,a,point,A,B,y){
  const t=tablets(k,a,point,atlas,'rosario')
  t.drape('gospelWall',24,9,(u,v)=>[mix(A,B,u),y*v,0,u,v])
  cloth(t)
  pieta(t)
  crismon(t)
  // Opposite sides of the eastern respond. Dall'Orto 3408 and 3410.
  const far=tablets(k,Math.PI/2,(x,y,d)=>[150.964-d,y,x],atlas,'rosario')
  for(const [side,key,u,b,w,h] of [[t,'massimo',-6.159,2.621,1.336,.695],[far,'elisa',5.131,2.65,1.684,.684]]){
    side.box(u,b-.008,.001,w+.018,h+.016,.024,earth)
    side.paint(key,u,b,.016,w,h,0xf1ebe2)
  }
  for(const b of [4.193,4.497]){
    t.lamp(-6.525,b,.338,1.16)
    t.bar('iron',[[-6.755,b,.213],[-6.525,b,.213]],.032,iron)
  }
  return t
}
