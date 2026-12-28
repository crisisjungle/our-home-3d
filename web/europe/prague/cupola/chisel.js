// Sloup Nejsvětější Trojice — sculpture details.
// Q30, V133, V149 constrain row offsets, widths and the large poses.
// The iDNES photographs of 16 August 2023 show the flag, hand and
// skirt of Václav, the putto and the decorative metal gate at close range.
// No pixels of those photographs are used. Depth, small anatomy, folds,
// faces and hidden parts are modeled estimates, not a sculpture scan.
import {shade} from '../roofline/slopes.js'
import {lerp,mix} from '../vitus/mesh.js'
import {parts,size,figures} from './trinity.json'

const {PI,sin,cos,max,min,abs,sqrt,pow}=Math
const tau=2*PI
const tint=(c,k)=>c.map(a=>a*k)
const samples=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i))
const base={
  virgin:0xc0ac8a,mitre:0x433e38,staff:0x403d36,north:0x393832,
  northWest:0x413f36,northEast:0x413d38,christ:0x554b40,father:0x504639,
  cherub:0x968a78,child:0x968975
}
const gold=shade(0xe6bc52),edge=shade(0xf5d984),patina=shade(0x473e2a)

// Coordinates are transverse metres, fractions of the height from the
// foot, and metres toward the viewer. All parts stay in the oblique bay.
function gallery(B,f,name,d,lo,top){
  const c=shade(base[name]),h=top-lo
  const at=(x,y,z=0)=>f(x,lo+h*y,d+z)
  function oval(x,y,z,w,r,b,t=1,sides=10,steps=6,tilt=0,flutes=0){
    B.grid('stone',sides,steps,(u,v)=>{
      const a=tau*u,l=(v-.5)*PI
      const k=cos(l)*(1+flutes*sin(5*a+3*v))
      const s=-w*cos(a)*k,t=r*sin(l)
      return at(x+s*cos(tilt)-t*sin(tilt),y+(s*sin(tilt)+t*cos(tilt))/h,z+b*sin(a)*k)
    },null,(u,v)=>tint(c,t*(.78+.23*v+.052*cos(7*u*PI+v))))
  }
  function tube(pts,r=0.031,tone=1,n=7,kind='stone'){
    const paths=pts.map(([x,y,z])=>at(x,y,z))
    B.rail(kind,paths,typeof r==='number'?r:v=>r[Math.round(v*(r.length-1))],n,
      Array.isArray(tone)?tone:tint(c,tone))
  }
  const metal=(q,r,t=gold,n=7)=>tube(q,r,t,n,'gilt')
  function palm(p,v,k=1){
    const [x,y,z]=p,[u,t,b]=v
    const tip=[x+u,y+t/h,z+b]
    tube([p,lerp(p,tip,.34),lerp(p,tip,.764),tip],
      [.052*k,.068*k,.068*k,.039*k],1.059,8)
    const s=u>0?-1:1
    for(let i=0;i<4;i++){
      const dx=(i-1.5)*k*.028
      const w=1.23-.058*abs(i-1)
      const end=[x+u*w+dx*.44,y+(t*w-.015*k)/h,z+b*w+s*dx]
      const knuckle=[x+u*.647+dx*.45,y+t*.663/h,z+b*.635+s*dx]
      tube([knuckle,lerp(knuckle,end,.617),end],[.018*k,.016*k,.009*k],1.032,5)
    }
    tube([lerp(p,tip,.29),[x+.562*u,y+(t*.418+.033*k)/h,z+b*.69+.036*k],
      [x+.814*u,y+(t*.312+.028*k)/h,z+b+.027*k]],[.03*k,.022*k,.01*k],1.16,5)
  }
  function sleeve(arm,k=1,t=1){
    const [a,b,e]=arm
    const q=arm.length>3?arm[3]:e
    const path=[a,lerp(a,b,.42),b,lerp(b,e,.32),lerp(b,e,.83),e]
    const r=[.131,.142,.143,.146,.104,.073].map(x=>x*k)
    tube(path,r,t*.931,11)
    tube([lerp(b,e,.49),lerp(b,e,.594),lerp(b,e,.704)],[.133*k,.139*k,.124*k],t,10)
    if(q!==e)tube([e,q],[.074*k,.055*k],1.073*t,8)
    for(const s of [-1,1]){
      tube(path.slice(1,5).map(([x,y,z],i)=>[x+.043*s*k,y-.028*k/h,z+r[i+1]*.92]),
       [.019*k,.025*k,.023*k,.012*k],t*.882,5)
    }
  }
  function head(x,y,z,r,turn,pitch,type='plain'){
    const face=(a,b,j)=>{
      const u=b*cos(pitch)-j*sin(pitch),v=b*sin(pitch)+j*cos(pitch)
      return [x+r*(a*cos(turn)+v*sin(turn)),y+u*r/h,z+r*(v*cos(turn)-a*sin(turn))]
    }
    const mark=(pts,w,m,seg=6)=>tube(pts.map(q=>face(...q)),w*r,m,seg)
    const hair=type!=='helmet'&&type!=='mitre'
    const infant=type==='putto'
    // A shaped, tilted profile: jaw, cheek planes, orbit, and forehead.
    const profile=[[-1.043,.074,.066,.354],[-.962,.458,.478,.307],
      [-.711,.663,.688,.232],[-.49,.778,.827,.107],[-.19,.916,.936,.037],
      [.071,.923,.884,-.018],[.21,.937,1.009,-.032],[.52,.942,1.04,-.061],
      [.827,.77,.826,-.097],[1.036,.499,.558,-.105],[1.129,.019,.027,-.118]]
    B.grid('stone',20,profile.length-1,(u,v,i,j)=>{
      const [b,w,d,e]=profile[j],a=u*tau
      return at(...face(-cos(a)*w,b,d*sin(a)+e))
    },null,(u,v,p,i,j)=>tint(c,(.84+.302*v)*(j===5?.663:1.)))
    for(const s of [-1,1]){
      const point=(a,b,d)=>face(a*s,b,d)
      oval(...point(.879,-.12,-.06),r*.146,r*.224,r*.154,.925,6,4)
      mark([[.099*s,.096,.931],[.374*s,.176,.926],[.651*s,.116,.711]],.092,1.073)
      mark([[.128*s,-.037,.948],[.373*s,.006,.88],[.608*s,-.05,.724]],.036,.573,5)
      mark([[.151*s,-.106,.944],[.377*s,-.105,.872],[.589*s,-.11,.741]],.032,.989,5)
    }
    tube([[0,.155,.917],[0,-.19,1.068],[0,-.28,1.152],[0,-.318,1.045]].map(q=>face(...q)),
      [.098*r,.117*r,.137*r,.074*r],1.057,7)
    mark([[-.292,-.521,.897],[-.083,-.501,.981],[.05,-.511,.989],[.277,-.529,.892]],.039,.594)
    mark([[-.232,-.562,.876],[0,-.587,.987],[.226,-.566,.877]],.047,1.076)
    // Hair returns behind the ears and over the nape.
    const n=infant?11:9
    for(let i=0;i<n;i++){
      const a=PI*(.31+1.38*i/(n-1))
      const strand=s=>face(.925*sin(a+s*.232),.615-(infant?.895:1.246)*s,.963*cos(a+s*.209)-.114)
      tube([strand(.04),strand(.391),strand(.762),strand(.96)],
       [.232,.269,.217,.081].map(q=>r*q),.748+i%2*.124,6)
    }
    if(hair){
      oval(...face(0,.714,-.202),r,r*.575,r*.994,.912,12,5,.017,.073)
      for(let i=0;i<(infant?9:6);i++){
        const a=PI*(-.476+.935*i/(infant?8:5))
        const v=[-1,0,1].map(s=>face(sin(a+s*.172),.718+.099*cos(a*5)+s*.174,.881*cos(a+s*.168)))
        tube(v,[.111*r,.199*r,.101*r],.933+(i%2)*.091,6)
      }
    }
    if(['long','helmet','beard','mitre'].includes(type)){
      const length=type==='long'?1.391:type==='helmet'?.431:.776
      for(let i=-3;i<=3;i++){
        const a=i*.247,m=1-.117*abs(i)
        const q=[[a,-.471+.21*abs(a),.895-a*a*.45],[a*.958,-.813,.861-a*a*.506],
          [a*.732,-.924-length*m*.365,.842-a*a*.532],[a*.443-.104,-.972-length*m*.735,.883-a*a*.437]]
        tube(q.map(p=>face(...p)),[.132,.19,.151,.029].map(k=>r*k),.779+.136*(i%2===0),6)
      }
    }
    if(!hair){
      const high=type==='mitre'
      const cap=high?[[.254,1.08,1],[.37,1.103,1.052],[.47,1.05,1.026],
        [1.24,1.172,.676],[1.791,.677,.494],[2.258,.064,.132]]:
        [[.246,1.026,1.061],[.348,1.092,1.092],[.439,1.032,1.086],
         [.902,1.04,1.042],[1.167,.812,.809],[1.279,.067,.077]]
      B.grid('stone',16,cap.length-1,(u,v,i,j)=>{
        const [b,w,d]=cap[j]
        return at(...face(-w*cos(tau*u),b,d*sin(tau*u)-.085))
      },null,(u,v,p,i,j)=>tint(c,j===1?1.241:.894))
      if(high)for(const s of [-1,1]){
        mark([[s*.071,.39,1.001],[s*.067,1.24,.621],[s*.053,2.147,.089]],.054,1.184)
      }
    }
  }
  return {at,oval,tube,metal,head,palm,sleeve,h,c}
}

// Longitudinal folds wind about a displaced body axis. Retain an
// individual width and colour field for each of the ten captured spans.
function cloak(B,G,name,rows,w,thick,drift,level=.26,rear=false){
  const {at,c}=G
  const {edges,bump}=figures[name]
  const [x,y,m,n]=parts[name]
  const seg=40,length=(rows.length-1)*4
  const tones=new Float32Array((seg+1)*(length+1))
  const pixels=Array.from({length:length+1},()=>{
    return new Array(seg+1)
  })
  B.grid('photo',seg,length,(u,v,i,j)=>{
    const l=min(rows.length-2,Math.floor(j/4))
    const [h,s,k,p,b,q,g=1]=lerp(rows[l],rows[l+1],j/4-l)
    const r=(1-min(.999,max(.00001,h)))*(edges.length-1)
    const a=Math.floor(r),e=lerp(edges[a],edges[a+1],r-a)
    const t=tau*u,front=sin(t),across=-cos(t)
    const f=.5+.5*across,delta=bump[a][Math.round(12*f)]
    // Bias the cloth towards the measured side silhouette. The measured
    // shoulder includes a sleeve and the hand, so the core is slimmer.
    const amp=level*max(0,1-abs(h-.376)*1.54)
    const ax=mix(s,(e[0]+e[1])*.5*w,amp)
    const rw=mix(k,(e[1]-e[0])*w*.473,amp)
    const main=8*t+drift*sqrt(max(0,h))+.87*sin(t*2+h*6)
    const long=.57*cos(main)+.24*sin(12*t+2*h)+.19*cos(6*t-8*h)
    let lines=0
    // Draped sashes emerge from the body surface instead of standing
    // clear of it. Transverse folds turn with the lifted thigh.
    if(['father','christ'].includes(name)){
      const lift=sin(t*2+h*5)
      lines=.78*cos(43*h+1.62*lift-2.91*across)*sin(min(1,max(0,(h-.421)*2.475))*PI)
    }else if(!rear){
      const curl=cos(t-.4+sqrt(max(h,0))*2.21)
      const f=sin(min(1,max(0,(h-.174)*2.106))*PI)
      lines=(.86*cos(45*h+2.8*curl-3.61*across)+.32*cos(67*h+1.65*sin(3*t)))*f
    }
    const relief=(long+.782*lines)*q
    const shift=front*delta*.23
    const z=rear?min(.123,front*(b+relief)):front*(b+relief)
    pixels[j][i]=[(x+m*f)/size[0],(y+n*(1-max(0,min(1,h))))/size[1]]
    tones[j*(seg+1)+i]=g*(.891+.066*front+.217*relief/max(.012,q))
    return at(ax+across*(rw+relief),h,p+z+shift)
  },(u,v,p,i,j)=>pixels[j][i],(u,v,p,i,j)=>tones[j*(seg+1)+i])
}

// Pose and headgear are kept separate: the mitre and short tunic have
// very different profiles from the kneeling group and the Immaculata.
function patron(B,G,name,w,thick){
  const {at,c,h,oval,tube,metal,head,palm,sleeve}=G
  const flag=name==='staff',bishop=name==='mitre',mary=name==='virgin'
  const back=name==='northWest',east=name==='northEast'
  const sign=flag||back?-1:1
  const lean=flag?-.09:bishop?.104:mary?.059:back?.046:east?-.061:.077
  const row=(v,x,k,z,b,q,g=1)=>[v,x*sign,k,z,b,q,g]
  const baseRows=flag?[
    row(-.003,0,.357,-.072,.225,.007,.742),row(.041,.004,.383,-.064,.255,.016,.871),
    row(.117,.011,.33,-.084,.232,.032),row(.249,-.05,.337,-.083,.214,.043),
    row(.404,-.066,.352,-.074,.184,.037),row(.59,-.074,.319,-.086,.165,.056),
    row(.763,-.012,.277,-.07,.17,.041),row(.83,.032,.193,-.07,.133,.017),
    row(.867,-.022,.004,-.082,.003,.003)
  ]:[
    row(-.006,.02,.248,-.022,.189,.01,.663),row(.025,.051,.367,-.023,.243,.031,.842),
    row(.081,.022,.351,.008,.248,.048),row(.174,-.012,.318,-.021,.226,.057),
    row(.297,-.037,.357,.035,.262,.051),row(.362,-.056,.351,.017,.242,.057),
    row(.463,-.013,.282,.003,.225,.044),row(.531,.017,.275,.03,.219,.028),
    row(.637,.032,.298,.018,.241,.043),row(.702,.037,.302,.007,.225,.049),
    row(.771,.039,.293,-.029,.186,.032),row(.816,.039,.221,-.016,.175,.024),
    row(.853,.028,.134,-.019,.117,.014),row(.874,.032,.002,.005,.002,.001)
  ]
  const scale=mary?.879:1
  cloak(B,G,name,baseRows.map(([v,x,k,d,b,q,t])=>[v,x*scale,k*scale,d,b*scale,q*scale,t]),w,thick,sign*4.498,flag?.073:.336,flag)
  if(flag){
    // Short pleated tunic and the separated lower legs beneath its hem.
    for(const a of [-1,1]){
      const x=a*.153
      tube([[x,.051,.097],[x,.133,.124],[x,.202,.146],[x*.871,.303,.141],
        [x*.886,.391,.117]],[.068,.079,.104,.108,.121],1.065,10)
      tube([[x,.268,.149],[x,.292,.148],[x,.316,.141]],[.111,.113,.109],1.189,10)
      oval(x,.048,.167,.094,.092,.17,.969)
    }
    cloak(B,G,name,[[.272,0,.241,.021,.183,.014,.614],[.285,0,.359,.039,.31,.04,.778],
      [.313,0,.386,.045,.322,.047,1.126],[.404,.034,.346,.037,.286,.042,1.038],
      [.539,.042,.282,.03,.237,.025,1.089],[.59,.028,.252,.032,.213,.019,1.04],
      [.628,0,.263,.025,.209,.021,.956],[.732,-.015,.282,.02,.224,.021,1.124],
      [.79,-.04,.304,.003,.207,.017,1.158],[.836,-.027,.219,0,.156,.013,.983],
      [.884,-.031,.038,.02,.042,.012,.885]],w,thick,-3.79,.114)
    tube(samples(17,u=>[-.267*cos(PI*u),.566+.051*(u-.5),.035+.209*sin(PI*u)]),.026,1.142)
  }else{
    // Back of the cope, crossed stole, drapery gathered above the knee.
    for(const k of [-1,1]){
      const path=[[k*.135,.809,.08],[k*.195,.772,.128],[.163*k+.036,.696,.196],
        [.106*k-.022,.615,.241],[-.033+.081*k,.533,.23],[-.081+.178*k,.492,.197]]
      tube(path,[.047,.044,.039,.044,.054,.027],1.153)
      tube(path.map(([x,y,z])=>[x+.038*k,y,z+.018]),.012,.811,5)
    }
    const foot=mary?-.034:.047
    for(const s of [-1,1])oval(s*.133+foot,.043,.204,.074,.056,.153,1.093,8,5,s*.14)
  }
  const r=flag?.144:mary?.109:bishop?.139:.137
  const y=bishop?.857:flag?.917:mary?.931:.918
  const z=bishop?.044:mary?.074:.037
  const angle=flag?.33:bishop?-.237:mary?-.194:back?-.284:east?.231:-.32
  tube([[lean*.6,.759,.014],[lean*.824,.836,.018],[lean,y,z]],
    [r*1.283,r*.876,r*.72],.813,10)
  head(lean,y,z,r,angle,bishop?.313:mary?.344:flag?.173:.134,
    flag?'helmet':bishop?'mitre':back?'beard':east?'helmet':'plain')
  if(flag){
    sleeve([[-.196,.766,.043],[-.357,.591,.161],[-.476,.682,.338],[-.483,.713,.365]],.884)
    palm([-.483,.713,.365],[-.023,.033,.154],.91)
    sleeve([[.242,.76,.053],[.369,.657,.084],[.348,.599,.205],[.335,.571,.258]],1.076)
    palm([.335,.571,.258],[-.027,-.133,.046])
    // The two curled tails are split at the swallowtail, not a cross.
    const pole=t=>[.421-.185*t,t,.293+.038*t]
    tube([pole(-.015),pole(.054)],[.034,.021],patina,7)
    metal([pole(.001),pole(1.295)],.02)
    for(const v of [1.088,1.223])metal([pole(v),pole(v+.022)],.028,patina)
    const silk=(t,s,b)=>{
      const [x,y,z]=pole(1.083+.143*t)
      const n=s*(.349+.151*abs(2*t-1))
      return at(x-n*.564+.024*sin(2*PI*s),y+.029*sin(PI*s)-.044*s**3-.028*b,z+n*.831-.023*sin(PI*s))
    }
    for(const b of [0,1])B.grid('gilt',15,6,(u,v)=>silk((v+b)*.5,u,b*(u**3)),null,
     (u,v)=>tint(gold,.84+.19*sin(2*PI*u+.23*v)))
    metal([pole(1.232),pole(1.254),pole(1.269),pole(1.303)],[.043,.058,.037,.002],edge,6)
  }else if(bishop){
    sleeve([[-.143,.743,.071],[-.327,.629,.232],[-.346,.817,.321],[-.351,.855,.337]],1.062)
    palm([-.351,.855,.337],[.012,.167,.016])
    tube([[-.349,.899,.338],[-.356,.953,.347],[-.351,.979,.324]],[.022,.019,.012],1.15)
    sleeve([[.211,.738,.034],[.358,.572,.111],[.439,.412,.237],[.474,.395,.258]])
    palm([.474,.395,.258],[.093,-.011,.044])
    const hook=t=>[.378+.322*t,t,.278+.056*t]
    metal([hook(-.041),hook(.637)],.018)
    metal([hook(.607),hook(.647),hook(.657)],[.021,.037,.026],edge)
    metal(samples(22,t=>{
      const a=2.2*PI*t-.165,r=.134-.113*t
      return [.471+.883*r*cos(a),.663+r*sin(a)/h,.251+.467*r*cos(a)]
    }),.018,gold)
  }else if(mary){
    sleeve([[-.168,.759,.016],[-.319,.621,.103],[.096,.766,.304],[.124,.795,.338]],.766)
    sleeve([[.213,.757,.008],[.263,.609,.084],[-.013,.722,.336],[.008,.783,.36]],.803)
    palm([.124,.795,.338],[-.042,.122,.024],.783)
    palm([.008,.783,.36],[.043,.143,.025],.743)
    for(let i=0;i<3;i++)tube([[-.073,.796,0.096],[-.214,.818,.04],[-.371,.827,-.028-i*.041],
      [-.392,.744,-.036-i*.044],[-.361,.612,-.107],[-.282,.549,-.147]],
      [.048,.074,.096,.077,.072,.048],.941+i*.086)
  }else{
    const s=sign
    sleeve([[-s*.197,.756,.038],[-s*.337,.568,.139],[-s*.11,.636,.287],[-s*.056,.648,.313]])
    palm([-s*.056,.648,.313],[s*.102,.091,.03],.91)
    sleeve([[s*.211,.769,0],[s*.354,.622,.117],[s*.322,.499,.224],[s*.263,.49,.264]])
    palm([s*.263,.49,.264],[-s*.027,-.113,.038])
    if(back||east){
      const pole=t=>[s*(.419-.267*t),t,.317+.086*t]
      metal([pole(-.018),pole(.961)],.017)
      const [x,y,z]=pole(.861)
      metal([[x-.096,y-.005,z],[x+.096,y+.005,z]],.015)
    }
  }
}

function summit(B,G,name,w,thick){
  const {h,c,at,head,tube,metal,oval,sleeve,palm}=G
  const left=name==='christ',s=left?-1:1
  // Stone clouds below the knees and the outward-looking masks.
  const field=[
    [-.419,.095,.117,.239,.169,.231],[.025,.114,.181,.36,.218,.271],
    [.368,.131,.177,.223,.214,.193],[.031,.215,-.053,.482,.316,.302],
    [-.238,.224,.146,.326,.224,.218],[-.398,.301,.144,.164,.152,.143],
    [.424,.216,.108,.177,.19,.193]]
  for(const [x,y,z,a,b,d]of field)oval(x*s,y,z,a,b,d,.894,11,6,.342,.078)
  for(const [x,y,z]of [[-.317,.173,.384],[-.527,.111,.301]]){
    oval(x*s,y+.048,z-.034,.134,.139,.136,.827,8,6,.372,.138)
    head(x*s,y+.009,z,.082,-s*.241,-.146,'putto')
  }
  cloak(B,G,name,[
    [.127,.117*s,.31,.073,.237,.017,.763],[.209,.065*s,.448,.045,.309,.052,.836],
    [.306,.078*s,.479,.035,.326,.062,1.036],[.419,.029*s,.457,.036,.324,.054,1.17],
    [.517,.017*s,.346,.077,.253,.045,.936],[.58,-.028*s,.307,.054,.236,.026,1.048],
    [.673,-.042*s,.332,.036,.255,.047,1.049],[.749,-.046*s,.358,.031,.207,.034,1.017],
    [.812,-.093*s,.186,.016,.143,.017,1.122],[.831,-.096*s,.052,.035,.043,.006,.889]
  ],w,thick,s*4.56,.222)
  // Offset the two knees in both height and depth.
  for(const k of [-1,1]){
    const a=.264*k*s,top=k===1?.494:.412
    const hip=[.123*k*s,.369,.116],knee=[a,top,.424]
    const shin=[a*.852,.287,.503],foot=[a*.639,.131,.511]
    tube([hip,lerp(hip,knee,.52),knee,lerp(knee,shin,.729),shin,foot],
      [.201,.219,.188,.145,.139,.107],1.032,12)
    oval(a,top,.426,.182,.186,.191,1.09,14,7,.38,.038)
    for(let i=0;i<3;i++){
      const x=a+(i-1)*.057
      tube([[x*.794,top+.045,.487],[x,top,.587],[x*.871,top-.068,.546],
       [x*.712,.237,.571]], [.019,.019,.027,.024],1.086-.088*i)
    }
    oval(a*.639,.119,.574,.084,.072,.168,1.13,9,6,-k*.24)
  }
  tube([[0,.73,.068],[-.064*s,.804,.074],[-.086*s,.861,.09]],[.158,.122,.109])
  head(-.086*s,.876,.089,.149,-.191*s,.251,left?'beard':'long')
  for(const a of [-.26,1.47,2.931])for(const i of [-1,0,1]){
    const point=(theta,r)=>[-.086*s+r*cos(theta),.872+r*sin(theta)/h,-.004]
    metal([point(a,.092),point(a+.14*i,.222),point(a+.195*i,i?.278:.326)],
      [.017,.018,.004],edge,5)
  }
  if(left){
    sleeve([[-.241,.721,.036],[-.439,.558,.182],[-.485,.681,.293],[-.488,.724,.444]])
    palm([-.488,.724,.444],[.086,-.057,-.098],1.134)
    sleeve([[.294,.681,.017],[.368,.461,.139],[.391,.394,.241]])
    palm([.391,.394,.241],[.108,-.034,.058])
    const cross=t=>[-.262-.254*t,t,.41+.016*t]
    function timber(a,b,k){
      const w=k/2
      const link=([x,y,z],u,v)=>at(x+w*u,y+w*u*.254/(h*h),z+w*v)
      const face=(p,q,s,t)=>B.face('gilt',link(a,p,q),link(a,s,t),link(b,s,t),link(b,p,q),p===1?gold:edge)
      face(-1,1,1,1);face(1,1,1,-1);face(1,-1,-1,-1);face(-1,-1,-1,1)
      for(const v of [a,b])B.face('gilt',link(v,-1,1),link(v,1,1),link(v,1,-1),link(v,-1,-1),gold)
    }
    timber(cross(.151),cross(1.432),.107)
    const [x,y,z]=cross(1.173)
    const lateral=u=>at(x+.428*u,y+.436*u*.254/(h*h),z)
    const q=(u,v,d)=>lateral(u).map((x,i)=>x+[-v*.009,v*.053,d*.053][i])
    for(const s of [-1,1]){
      B.face('gilt',q(-1,1,s),q(1,1,s),q(1,-1,s),q(-1,-1,s),edge)
      B.face('gilt',q(-1,s,-1),q(1,s,-1),q(1,s,1),q(-1,s,1),gold)
      B.face('gilt',q(s,-1,1),q(s,1,1),q(s,1,-1),q(s,-1,-1),gold)
    }
  }else{
    sleeve([[-.314,.731,.023],[-.478,.589,.134],[-.524,.849,.218],[-.525,.902,.241]])
    palm([-.525,.902,.241],[.018,.196,.019],1.164)
    sleeve([[.229,.698,.037],[.407,.518,.183],[.482,.437,.318]])
    palm([.482,.437,.318],[.036,-.083,.043],1.061)
    const rod=t=>[.732-.509*t,t,.377]
    metal([rod(.239),rod(.968)],.014,patina)
    metal([rod(.971),rod(1.001),rod(1.033)],[.016,.035,.003],gold)
  }
}

function putto(B,G,name,w,thick){
  const {at,c,head,tube,oval,palm}=G
  const left=name==='child',s=left?-1:1
  // One hand on the scroll to the outside of the gate, the other
  // reaching across its rim. The opposite child holds its hands together.
  oval(.009,.029,0,.248,.081,.201,.814,12,5,.081,.096)
  for(const k of [-1,1]){
    const x=.097*k*s
    tube([[x,.071,.033],[x*.958,.196,.014],[x*.905,.303,k<0?.114:.027],
      [x*.844,.435,.057],[x*.726,.527,0]],[.04,.063,.065,.087,.087],1.03,9)
    oval(x,.077,.085,.04,.039,.095,1.174,8,5)
  }
  cloak(B,G,name,[
    [.231,.032,.112,0,.073,.014,.74],[.321,.029,.126,-.03,.081,.013,.768],
    [.418,.006,.162,.043,.124,.019,.881],[.487,.014,.134,0,.118,.013,.921],
    [.524,.025,.125,-.016,.108,.016,.933],[.615,.019,.129,0,.117,.019,.942],
    [.681,.015,.171,0,.122,.017,.912],[.724,.014,.114,0,.104,.014,.899],
    [.789,0,.034,0,.026,.012,.951]],w,thick,3.126,.194)
  tube([[.016,.672,.007],[.014,.747,.018],[-.01,.829,.016]],[.099,.081,.087],.966)
  head(-.017,.853,.027,.118,-.549*s,-.283,'putto')
  // Two wings modelled as a return and overlapping feather ridges.
  for(const side of [-1,1]){
    oval(.139*side,.69,-.112,.092,.14,.069,.837,10,6,-.813*side,.09)
    for(let j=0;j<5;j++){
      const d=side*(.229+.029*sin(j)),v=.799-.041*j
      tube([[.117*side,.649,-.096],[d*.864,v-.017,-.117],[d,v,-.128],[d*1.12,v-.022,-.127]],
       [.035,.039,.028,.009],.864+.067*(j%2),6)
    }
  }
  if(left){
    for(const s of [-1,1]){
      tube([[.101*s,.69,.033],[-.163+.064*s,.593,.163],[-.211,.671,.165+.036*s]],
        [.063,.061,.036],1.032,8)
      oval(-.224,.699,.179+.035*s,.027,.057,.031,1.104,7,5,.49)
    }
  }else{
    tube([[-.123,.673,.02],[-.209,.628,.121],[-.24,.569,.184]],[.072,.058,.037],1.023,8)
    palm([-.24,.569,.184],[-.078,-.021,.027],.517)
    tube([[.141,.674,.021],[.209,.559,.018],[.243,.553,.069]],[.068,.063,.042],.969,8)
    palm([.243,.553,.069],[.071,-.026,.014],.535)
  }
  const cart=(x,y,z)=>at(x*s,y,z)
  B.grid('stone',15,6,(u,v)=>cart(.239-.119*cos(tau*u)*sin(v*PI),.31-.194*cos(v*PI),
    .062+.062*sin(tau*u)*sin(v*PI)),null,tint(c,1.182))
  tube(samples(14,t=>[s*(.239-.118*cos(tau*t)),.31-.187*sin(tau*t),.096]),.017,.872)
  for(const q of [1,-1]){
    tube(samples(18,t=>[s*(.239+(.112-.069*t)*cos(PI*2.69*t)),.329+q*(.171+(.108-.059*t)*sin(PI*2.69*t)),.075]),
       .021,.937,6)
  }
}

export function statue(B,f,name,d,lo,top,w,thick){
  const g=gallery(B,f,name,d,lo,top)
  if(name==='cherub'||name==='child')putto(B,g,name,w,thick)
  else if(name==='christ'||name==='father')summit(B,g,name,w,thick)
  else patron(B,g,name,w,thick)
}
