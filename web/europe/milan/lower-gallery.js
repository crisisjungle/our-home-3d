import {offset as northShift,scale as northScale} from './north-frame.js'
// Coronelli et al., fig. 6c: a level course above the door, a shorter
// first crest, a broad return and a taller second arch. The profiles are
// projected estimates, checked against Zairon 2 and 10 and Moser c/d.
import {TAU,curve,arch,marble,trim,lintel,shade,dark,CARVE,WEATHER,METAL} from './stone.js'
import {flower} from './foliage.js'
import {figure} from './statues.js'
import {innerArch,innerLace,innerCrest,pivot,plateLevel,seat,join} from './passage.js'
import {hangingLeaf} from './pendant.js'
import {northVault,northBud,budPoint} from './north-soffit.js'
import measure from './north-bay.json' with {type:'json'}
import {rakingCrown} from './raking-crown.js'

const stone=0xc7bbaa,iron=0x4f5054,oct=TAU/8
// Moser c shows four level lights on either side of the north
// seventh bay. The rest of each oblique run is outside the frame.
// Its pitch is inferred from eight successive centres on the right.
// South has two fully counted runs of 21. See calibrate-north-rake.py.
const sides=[-1,1],ground=.475,outerStop=11.574,height=1.287
function galleryPlan(face,north=false){
  // No exposure sees the outer jamb completely. Keep the same clear
  // visitor aperture on the corrected, smaller north section.
  const top=north?2.961:2.779
  const foot=face?measure.foot:3.71119,mid=face?measure.mid:7.69536
  const inner=north&&!face
  const cap=face?measure.cap:7.05856
  const rise=inner?(plateLevel(join)-cap)/(join-foot):face?measure.rise:.77033
  const axis=face>0?2.945:face<0?2.68:2.64
  const sole=face>0?4.429:face<0?4.321:4.294
  const depth=face>0?.494:face<0?.572:.585
  const parapet=x=>inner&&x>=join?plateLevel(x):cap+(x-foot)*rise
  const grade=face?measure.grade:.65725,sill=x=>(face?measure.bed:3.06508)+(x-foot)*grade
  const tip=(x,u)=>sill(x)+(parapet(x)-.308-sill(x))*u
  const visibleRun=face?measure.count:21
  const angle=Math.atan(rise),cs=Math.cos(angle),sn=Math.sin(angle)
  const joint=Math.tan(angle*.5)
  const pitch=inner?(join-foot+.047*joint)/(10*cs-.461*joint):((outerStop+.137-foot)/cs-.047*joint)/(visibleRun+.461*joint)
  // Finish the run at the upper wall without stretching any of the holes
  // seen in FMc. Four further courses fit in the unsighted portion.
  const extra=inner?-11:north?4:0,count=visibleRun+extra,stop=inner?seat:outerStop+extra*pitch*cs
  const spans=[[foot+(face?measure.opening:0),mid-.532,.534,.494],[mid+.532,stop,.484,.508]]
  const level=face?pitch+measure.adjust:pitch
  const radius=.461*pitch,centre=radius+.047
  const flats=foot-centre*joint-4*level
  const end=inner?join+.054:stop+.137
  const axisAt=(u,h)=>u<0?[foot+u-centre*joint,cap+h]:
    [foot+(u+centre*joint)*cs-h*sn,cap+(u+centre*joint)*sn+h*cs]
  const crown=2*radius+.148
  const station=(i,h)=>i===0?[foot-h*joint,cap+h]:axisAt(i*(i<0?level:pitch),h)
  const post=i=>station(i,crown)
  const between=(i,h)=>axisAt(i*(i<0?level:pitch),crown+h)
  const ridge=h=>[[flats,cap+h],[foot-h*joint,cap+h],[end-sn*h,parapet(end)+cs*h]]
  return {face,foot,top,stop,north,inner,extra,mid,cap,rise,axis,sole,depth,spans,parapet,sill,tip,
    count,pitch,level,radius,centre,crown,station,post,between,ridge,axisAt,offset:face*measure.offset}
}
const common=galleryPlan(0),other=galleryPlan(0,true),west=galleryPlan(-1,true),east=galleryPlan(1,true)
const plan=(face,north)=>face>0?east:face<0?west:north?other:common
const spray=(b,p,r,c=marble,n=6)=>b.sweep(p,r,c,CARVE,n,1)

function corbel(b,crest){
  // The two figures either side of the north fifth span do not stand
  // on identical bases. One has an octagonal drum, the other a hanging
  // ring of pointed niches. A third support is visible on Moser's right.
  const star=crest==='arcade'
  const relief=crest==='leaves'
  const hollow=star&&b.level===2
  b.shaft(0,0,-.034,[[-.698,.078],[-.642,.119],[-.482,.134],
    [-.392,hollow?.092:.167],[-.361,hollow?.095:.191],[-.315,hollow?.112:.231],[-.113,hollow?.125:.239],
    [-.104,.242],[-.101,.258],[-.072,.254],[-.049,.197],[-.038,.201],
    [0,.226],[0,0]],8,lintel,oct/2,CARVE)
  b.shaft(0,0,-.012,[[1.222,.091],[1.372,.17],[1.468,.226],
    [1.49,.262],[1.541,.253],[1.588,.173],[1.69,.144],
    [1.744,.155],[1.766,.155],[1.793,.101],
    [2.487,.063],[2.574,.079],[2.667,.034],[2.682,0]],8,marble,oct/2,CARVE)
  if(b.level!==2)return
  for(let j=-2;j<=2;j++)b.at(0,0,-.034,j*oct,v=>{
    // Five visible facets face away from the wall. The overhang and the
    // small undersides remain visible while looking up from the passage.
    if(star){
      const lip=arch(0,-.307,.189,.153,6)
      v.polygon([...lip,[.103,-.107],[-.103,-.107]],.215,.051,lintel,CARVE)
      v.band(lip,.247,.016,.042,trim,CARVE)
      v.band(arch(0,-.276,.169,.139,5),.251,.006,.027,marble,CARVE)
      v.pin(.092,-.322,.239,.218,.018,.016,trim,6,CARVE)
      v.pin(.092,-.359,.239,.074,.009,.026,lintel,5,CARVE)
      flower(v,0,-.435,.139,.052,j)
    }else if(relief){
      v.shaft(0,-.417,.123,[[0,.017],[.081,.077],[.174,.08],[.264,.055]],6,trim,oct,CARVE)
      for(const s of sides)spray(v,[[s*.007,-.366,.111],[s*.044,-.244,.219],[s*.113,-.182,.259],
        [s*.104,-.131,.301],[s*.083,-.153,.326]],[.025,.048,.038,.042,.018],marble)
    }else{
      v.box(0,-.223,.205,.172,.187,.043,stone,CARVE)
      flower(v,0,-.188,.221,.037,j)
      v.pin(0,-.277,.228,.078,.007,.011,trim,5,CARVE)
      for(const s of sides)v.band(arch(s*.035,-.292,.056,.046,3),.232,.006,.023,marble,CARVE)
      for(const s of sides)v.pin(s*.089,-.322,.217,.212,.016,.012,trim,5,CARVE)
    }
    if(relief){
      // Moser c: a hanging foliate pendant instead of the little portal.
      const tip=[[0,1.052],[-.111,1.331],[.111,1.331],[0,1.052]]
      v.polygon(tip.slice(0,3),.176,.081,lintel,CARVE)
      v.band(tip,.224,.014,.045,marble,CARVE)
      for(const s of sides){
        const pt=(x,y,z)=>[x*s,y,z]
        spray(v,[pt(.012,1.091,.224),pt(.032,1.184,.248),pt(.093,1.243,.237),
          pt(.075,1.293,.251),pt(.047,1.251,.279)],[.008,.027,.035,.019,.011],marble)
        spray(v,[pt(.042,1.197,.238),pt(.076,1.187,.281),pt(.092,1.163,.235)],
          [.008,.023,.011],lintel)
      }
      flower(v,0,1.139,.24,.047,j)
      v.box(0,1.369,.187,.198,.095,.087,stone,CARVE)
    }else{
      // The pointed canopy is pierced under the central foil. The top
      // of this opening, any solid stone behind it and the outline of
      // the pendant must remain separate in the oblique sightlines.
      const foot=star?1.115:1.091
      const half=[[.104,foot],[.069,foot+.006],[.045,foot+.024],
        [.043,foot+.039],[.056,foot+.056],[.047,foot+.082],
        [.032,foot+.093],[0,foot+.154]]
      const arch=half.concat(half.slice(0,-1).reverse().map(([x,y])=>[-x,y]))
      v.polygon([...arch,[-.105,1.394],[.105,1.394]],.217,.067,lintel,CARVE)
      v.band(arch,.256,.008,.023,trim,CARVE)
      const cap=[[.098,foot+.019],[0,foot+.219],[-.098,foot+.019]]
      v.band(cap,.253,.013,.034,trim,CARVE)
      for(const s of sides){
        const point=(x,y,z)=>[x*s,y,z]
        v.pin(.103*s,foot-.009,.243,1.415-foot,.018,.014,marble,6,CARVE)
        v.pin(.103*s,foot-.024,.243,.033,.011,.023,trim,6,CARVE)
        for(const t of [.054,.101,.148]){
          const x=.105-.46*t
          spray(v,[point(x,foot+t,.247),point(x+.021,foot+t+.019,.264),
            point(x+.007,foot+t+.033,.268)],[.004,.012,.004],marble,5)
        }
      }
      v.pin(0,foot+.214,.261,.072,.013,.005,trim,6,CARVE)
      v.box(0,1.437,.219,.208,.087,.068,stone,CARVE)
      for(const t of [1.392,1.479])v.box(0,t,.241,.212,.016,.038,trim,CARVE)
      if(star){
        for(let i=-3;i<=3;i++)v.pin(.028*i,1.402,.254,.071,.005,.006,lintel,4,CARVE)
      }else{
        const key=[[-.091,1.424],[-.091,1.45],[-.051,1.45],[-.051,1.426],
          [.049,1.426],[.049,1.45],[.089,1.45],[.089,1.424]]
        v.band(key,.257,.005,.015,marble,CARVE)
      }
      // Raised frame on the inward taper of the crown.
      for(const s of sides){
        const p=(x,y,z)=>[s*x,y,z]
        spray(v,[p(.091,1.512,.238),p(.044,1.605,.174),p(0,1.676,.152)],
          [.009,.006,.003],marble,5)
      }
    }
    v.pin(.056,1.512,.172,.156,.017,.021,lintel,5,CARVE)
    v.band([[-.066,1.65],[0,1.538],[.066,1.65]],.181,.011,.033,trim,CARVE)
    v.pin(0,1.782,.114,.72,.018,.013,trim,5,CARVE)
    for(let i=0;i<6;i++){
      const y=1.838+i*.116,z=.122-.006*i
      spray(v,[[0,y,z],[-.021,y+.031,z+.047],[-.011,y+.064,z+.045],[0,y+.054,z+.024]],
        [.011,.028,.022,.005],(i+j)%2?trim:marble,5)
    }
  })
  flower(b,0,2.619,0,.095,oct)
}

// Short temporary work barriers in the photography are omitted. Aiming
// and bracket size of the small square wall projectors are approximate.
function fixture(b){
  b.box(0,0,0,.166,.047,.112,iron,METAL)
  b.pin(0,.012,0,.149,.027,.028,iron,6,METAL)
  const p=(x,y,z)=>[x,.192+.714*y+.7*z,.714*z-.7*y]
  const a=.117,d=.041
  for(const side of sides){
    b.face(p(-a,-a,d*side),p(a,-a,d*side),p(a,a,d*side),p(-a,a,d*side),iron,METAL)
    b.face(p(-a,-a*side,-d),p(a,-a*side,-d),p(a,-a*side,d),p(-a,-a*side,d),iron,METAL)
    b.face(p(-a*side,-a,-d),p(-a*side,-a,d),p(-a*side,a,d),p(-a*side,a,-d),iron,METAL)
  }
  b.face(p(-.104,-.104,.042),p(.104,-.104,.042),p(.104,.104,.042),p(-.104,.104,.042),dark,METAL)
  if(b.level===2)for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
    const x=.061*j,y=.061*i
    b.rod(p(x,y,.042),p(x,y,.052),.027,shade,8,.022,CARVE)
    b.rod(p(x,y,.052),p(x,y,.055),.021,lintel,8,0,CARVE)
  }
}

function doorway(b,{axis,foot,top,cap,face,sole,north}){
  const hi=b.level===2
  // Keep both jambs outside the shared horizontal path at z=±28.54.
  b.box(1.467,(ground+top)/2,0,1.097,top-ground,.791,lintel)
  b.box((3.268+foot)/2,(ground+top)/2,0,foot-3.268,top-ground,.798,marble)
  b.box((.835+foot)/2,top+.174,0,foot-.835,.348,.819,lintel)
  if(face){
    // Recess the backing, not the drapery. The return is an inferred
    // shallow splay. Neither photograph shows behind the shoulders.
    const width=.303,lo=sole-.056,hi=sole+1.454
    const block=(a,c,h,k,d)=>b.box((a+c)*.5,(h+k)*.5,0,c-a,k-h,d,marble)
    block(1.731,foot,3.102,lo,.744)
    block(1.731,foot,hi,cap-.264,.744)
    block(1.731,axis-width,lo,hi,.744)
    block(axis+width,foot,lo,hi,.744)
    block(axis-width,axis+width,lo,hi,.574)
    for(const s of sides){
      for(const dir of sides){
        const q=(u,y,d)=>[axis+dir*u,y,d*s]
        b.face(q(width,lo,.374),q(width,hi,.374),q(.251,hi,.286),q(.251,lo,.286),lintel,CARVE)
      }
      b.box(axis,lo+.012,s*.317,width*2,.026,.096,lintel,CARVE)
    }
  }else b.box((.701+foot)/2,(3.102+cap-.264)/2,0,foot-.701,cap-.264-3.102,.744,marble)
  b.box(2.36,3.55,0,1.746,.82,.798,marble)
  // The standing figure rests against a closed return above the architrave.
  b.box(2.33,6.37,0,1.895,.078,.793,lintel)
  b.box(2.33,6.448,0,1.963,.081,.856,trim)
  if(!face){
    b.box(1.473,5.482,0,.43,2.542,.784,marble)
    b.box(1.443,6.705,0,.474,.121,.847,trim)
  }
  for(const s of sides){
    const z=s*.435
    b.box(2.302,top-.018,z,2.517,.124,.201,lintel,CARVE)
    b.box(2.302,top+.057,z,2.522,.049,.243,marble,CARVE)
    b.box(axis,3.899,s*.395,.282,.71,.239,marble,CARVE)
    b.box(axis,4.256,s*.393,.337,.13,.302,marble,CARVE)
    if(!face)b.box(axis,5.164,s*.376,.148,2.017,.139,lintel,CARVE)
    b.box(axis,face?sole+1.655:5.949,s*.373,.252,.318,.249,marble,CARVE)
    if(!hi)continue
    // The joints in the architrave continue down both sides beyond the
    // door. Keep the sculpted plaque in the recess below the console.
    b.at(axis,top+.174,s*.419,s<0?Math.PI:0,t=>{
      for(const dir of sides){
        t.band([[0,.041],[dir*.271,.019],[dir*.319,.159],[dir*.287,.347],
          [dir*.154,.363],[dir*.087,.491],[0,.468]],.047,.021,.071,marble,CARVE)
        spray(t,[[dir*.043,.126,.06],[dir*.112,.057,.086],[dir*.228,.127,.091],
          [dir*.206,.244,.103],[dir*.134,.197,.134]],[.019,.026,.032,.045,.009])
        flower(t,dir*.217,.349,.091,.043,oct)
      }
      flower(t,0,.263,.088,.077,0)
    })
    for(const u of north?[1.928,3.35]:[2.01,3.282]){
      b.pin(u,.486,s*.354,top-.511,.054,.051,marble,5,CARVE)
      b.box(u,ground+.133,s*.35,.191,.258,.143,stone,CARVE)
    }
  }
  // On the two measured towers stop the return inside the octagon.
  // The generic square pier would otherwise emerge through its back.
  const start=face?1.746:.714
  b.box((start+foot)/2,cap-.442,0,foot-start,.103,.801,marble)
  b.box((start+.005+foot)/2,cap-.387,0,foot-start-.005,.062,.818,trim)
  if(!face)b.pin(1.237,ground,0,cap-ground,.356,.244,lintel,8)
}

// The three sets of observations do not identify the other individuals.
// Carry the recorded postures to unobserved bays without assigning names.
export function lowerFigures(b,bay,north,quatrefoil){
  const g=plan(north?(bay===5?-1:bay===6?1:0):0,north)
  const {axis,sole,depth,spans,tip,post,between,face,offset}=g
  const twin=!north&&(bay===2||bay===3)
  if(twin){
    const sign=bay===2?-1:1
    b.repeat('下层飞扶壁外栏 '+bay,0,0,0,0,v=>returnRail(v,quatrefoil,sign))
  }else if(b.level){
    if(g.inner)innerCrest(b,bay===4)
    const row=face>0?'north69':face<0?'north59':'common'
    const key='下层飞扶壁花柱'+(face?' 北'+bay:north?' 北坡':'')
    for(const shift of north?[-northShift,northShift]:[0])
      b.repeat(key,0,0,shift+offset,0,v=>rakingCrown(v,row,post,between,g.extra))
  }
  if(!b.level)return
  for(const s of sides){
    const tunic=north&&(bay===4&&s===1||bay===5&&s===-1)
    const shoulder=s===1&&(north?bay===6:bay===2)
    const style=tunic?'arcade':shoulder?'leaves':'drum'
    const type=tunic?'soldier':'robe'
    const pose=tunic?'lowCloak':shoulder?'lowShawl':'lowRobe'
    const rotation=s===1?0:Math.PI
    const faceZ=s*(depth+(north?northShift:0))
    figure(b,axis,sole,faceZ,height,rotation,type,pose)
    b.repeat('下层穿廊龛盖 '+style,axis,sole,faceZ,rotation,v=>corbel(v,style),height,height,height)
  }
  for(const [a,c,q,h] of spans){
    if(face>0&&a<g.mid){
      const x=a+(c-a)*budPoint[0]
      // The single pendant seen from this passage follows the western
      // arris of the soffit when the two faces are joined.
      b.repeat('北坡第七跨垂叶',x,tip(x,budPoint[1]),northShift,0,northBud)
      continue
    }
    const x=a+(c-a)*q
    const size=north?1/northScale:1
    const near=north&&bay===4&&a>g.mid
    const cove=g.inner&&a>g.mid
    const title='下层飞扶壁卷叶'+(near?' 北五内':cove?' 北廊内':'')
    const [u,y]=g.inner&&a>g.mid?pivot(near):[x,tip(x,h)]
    b.repeat(title,u,y,0,0,v=>hangingLeaf(v,near,cove),size,size,size)
  }
}

// In Strebewek 10 the calibrated faces at x=30.4 and x=40 are the ones
// seen from the centre of the bay. Keep both faces and the soffits in
// place. The second crest runs on the outer return of a common stone
// bed. Do not extend that bed through the two little canopies.
function returnRail(b,quatrefoil,sign){
  const {cap,axis,foot,ridge,post,between,axisAt,pitch,centre}=common
  const offset=sign*.99
  const fill=(lo,hi)=>b.box((lo+hi)/2,cap-.198,offset/2,hi-lo,.386,.983,lintel,CARVE)
  fill(1.501,axis-.372)
  fill(axis+.372,foot+.073)
  b.band(ridge(-.196).slice(1),offset/2,.188,.99,lintel,CARVE)
  if(b.level){
    rakingCrown(b,sign<0?'near30':'near40',post,between)
    // Thin cross-tie visible below the flat crest in both bays. It ends
    // in the outer stile, away from the four openings and the pinnacle.
    const [x,y]=axisAt(-4*pitch,centre)
    b.rod([x,y,0],[x,y,offset],.0075,0x766c61,6,.0075,METAL)
    for(const z of [0,offset])b.pin(x,y-.055,z,.11,.026,.026,lintel,6,CARVE)
  }
  b.at(0,0,offset,0,v=>{
    coping(v,quatrefoil)
    if(v.level)rakingCrown(v,sign<0?'far30':'far40',post,between)
  })
}

// The primary crest is visible edge-on above both openings. Preserve
// its drip lines, returns and reveals in the medium model. The secondary
// row on the opposite edge of the bed keeps the lighter section.
function coping(b,quatrefoil,primary=false,g=common){
  const {face,offset,ridge,centre,radius,pitch,level,axisAt,count,station,crown}=g
  const close=b.level===2
  const course=(h,r,w,c,material=CARVE)=>b.band(ridge(h),h>0?offset:0,r,w,c,material)
  if(!b.level){
    course(-.169,.212,.54,lintel)
    course(centre,radius+.082,0,shade)
    return
  }
  // Drip edge, concave shadow band and a stepped shoulder over the web.
  // The inner end dies into the square return of the upper gallery.
  const prof=close?
    [[-.438,.277],[-.408,.318],[-.378,.324],[-.355,.296],[-.321,.296],
     [-.307,.349],[-.276,.363],[-.258,.363],[-.229,.281],[-.19,.226],
     [-.132,.163],[-.089,.155],[-.08,.188],[-.049,.188],[-.037,.159],
     [.008,.15],[.051,.123]]:
    [[-.438,.277],[-.301,.351],[-.119,.151],[.047,.116]]
  for(const d of sides){
    const shape=prof.map(([h,z])=>ridge(h).map(p=>[...p,z*d+offset*Math.max(0,(h+.229)/.28)]))
    b.skin(shape,marble,CARVE,false)
  }
  course(-.199,.244,.214,lintel)
  if(close||primary){
    course(-.341,.016,.603,0x9b8b7f)
    course(-.262,.016,.749,trim)
    course(-.075,.018,.39,lintel)
  }
  course(2*radius+.093,.066,.163,marble)
  if(close||primary){
    course(2*radius+.071,.031,.193,0xa89784)
    course(2*radius+.133,.021,.212,trim)
  }
  if(face)course(-.032,.052,.652,marble)
  for(let i=-4;i<count;i++){
    const u=(i+.5)*(i<0?level:pitch)
    const [x,y]=axisAt(u,centre)
    if(face)b.at(x,y,offset,0,v=>quatrefoil(v,0,0,radius,.153,false,primary))
    else quatrefoil(b,x,y,radius,.153,false,primary)
  }
  if(close||primary)for(let i=-4;i<=count;i++){
    b.band([station(i,.038),station(i,crown-.05)],offset,.021,.093,lintel,CARVE)
  }
}

// Two small foils rise to meet a longer pendent leaf in the centre.
// Fractions follow the deraked outlines of Sudret and Moser d. Keep the
// blade and both cusp spines on the same vertex as the swept archivolt.
function intrados(q,h,n){
  const point=[q,h]
  return curve([.008,0],[.008,.432],[.014,.605],[.201,.529],n)
    .concat(curve([.201,.529],[.094,.747],[.297,.806],point,n).slice(1),
      curve(point,[q-.206,.76],[.473,.946],[.658,.775],n).slice(1),
      curve([.658,.775],[.701,.936],[.818,.866],[.994,.828],n).slice(1),[[.994,0]])
}

// The outer moulding is nearly tangent to the raking cornice before
// turning inwards over the last foil. The return into the cove lies at
// ±0.22 m from the wall axis. See terrace-arch-check.mjs for the traced
// profiles from Strebewek 10 and the separate north view, Moser c.
function extrados(){
  const crown=[.492,.962]
  return curve([0,0],[0,.618],[.027,.962],crown,19)
    .concat(curve(crown,[.705,.962],[.837,.951],[.993,.883],7).slice(1))
}

// Keep the dark transverse wall below the flat shoulder of the passage.
// The two courses over it are broken at slab edges, not stretched over
// the freestanding openings and the bases of their piers.
function shoulder(b,{foot,sill,stop}){
  const bevel=y=>[[foot,sill(foot)+y],[stop,sill(stop)+y]]
  b.polygon([[foot,.204],[foot,sill(foot)],[stop,sill(stop)],[stop,1.29]],0,.674,marble,WEATHER)
  b.band(bevel(-.071),0,.096,.812,trim)
  if(!b.level)return
  b.band(bevel(-.162),0,.027,.755,0x8a7764,CARVE)
  const n=10
  for(let i=0;i<n;i++){
    const a=foot+(stop-foot)*i/n+.0025,c=foot+(stop-foot)*(i+1)/n-.0025
    const q=(x,y,z)=>[x,sill(x)+y,z]
    const colour=[0xc6b49e,0xc8baab,0xb9a68f,0xd3bda7,0xd3c5b7][i%5]
    for(const s of sides){
      b.face(q(a,.103,0),q(c,.103,0),q(c,.044,.421*s),q(a,.044,.421*s),colour,CARVE)
      b.face(q(a,.044,.421*s),q(c,.044,.421*s),q(c,-.036,.421*s),q(a,-.036,.421*s),lintel,CARVE)
      if(b.level===2)b.face(q(a,.103,0),q(a,.044,.421*s),q(a,-.036,.421*s),q(a,-.036,0),shade,CARVE)
    }
  }
}

// Moser d shows the bed sloping below a horizontal series of ashlar
// courses. In Strebewek 10 the central arris breaks forward and the two
// moulded bands turn around it. Clip both ends to the inclined members,
// otherwise a vertical cylinder emerges through the upper cornice.
function pier(b,x,w,centre,{sill,parapet,face}){
  const hi=b.level===2
  const side=[[-1,.231],[-.855,.316],[-.747,.316],[-.69,.353],
    [-.309,.353],[-.253,.407],[-.179,.437],[.179,.437],[.253,.407],
    [.309,.353],[.69,.353],[.747,.316],[.855,.316],[1,.231]]
  const outline=side.concat(side.map(([u,z])=>[-u,-z]))
  let lower
  function row(scale,h,col,cap=false){
    const upper=outline.map(([u,z])=>{
      const at=x+u*scale*w
      return [at,h(at),z*scale]
    })
    for(let i=0;i<outline.length;i++){
      const j=(i+1)%outline.length
      if(lower)b.face(lower[i],lower[j],upper[j],upper[i],col,CARVE)
      else b.face([x,h(x),0],upper[j],upper[i],null,col,CARVE)
      if(cap)b.face([x,h(x),0],upper[i],upper[j],null,col,CARVE)
    }
    lower=upper
  }
  const bed=hi?[
    [-.032,1.049],[.091,1.058],[.105,1.119],[.142,1.119],
    [.156,1.047],[.193,1.047],[.212,1.084],[.242,1.105],
    [.266,1.087],[.288,1.028],[.318,1]
  ]:[[-.032,1.049],[.105,1.119],[.156,1.047],[.242,1.105],[.318,1]]
  for(const [h,k] of bed)row(k,u=>sill(u)+h,h===.156||h===.288?stone:lintel,!centre&&h===.318)
  if(!centre)return
  if(hi)for(const [j,y] of [6.632,7.252,7.974,8.539,9.119].entries()){
    // Shallow joint, with continuous corners rather than a second
    // rectangular coursing texture across the splayed faces.
    if(face&&y>parapet(x-w)-.57)continue
    row(1,()=>y-.006,j%2?marble:lintel)
    row(.986,()=>y,stone)
    row(1,()=>y+.006,stone)
  }
  row(1,u=>parapet(u)-.536,marble)
  row(.983,u=>parapet(u)-.492,lintel)
  row(.689,u=>parapet(u)-.428,marble)
  row(.64,u=>parapet(u)-.395,marble,true)
}

// Border of each glass face in Moser c. Yaw, elevation and roll
// in the local frame of the flyer. The centres refer to the front,
// not to the middle of the housing or to the overhanging support.
const fronts=[
  [4.72145,4.39155,.41991,.50316,.90756,.19772],
  [4.73634,4.37656,-.46678,2.85784,.96245,-.37107],
  [4.3641,4.05945,.52974,.11478,.48114,.38742],
  [4.37812,4.03758,-.49574,2.1913,.97794,-.05684]
]
function northLamp(b,face,s){
  const [x,y,z,a,e,t]=fronts[(face>0?0:2)+(s>0?0:1)]
  const c=Math.cos,r=Math.sin
  const p=(u,v,w)=>{
    const q=u*c(t)-v*r(t),m=u*r(t)+v*c(t)
    const h=w*c(e)-m*r(e)
    return [x+c(a)*q+r(a)*h,y+m*c(e)+w*r(e),z-r(a)*q+c(a)*h]
  }
  const shell=0xc5bfb2,edge=0xa69d8f
  const w=.10636,h=.08139
  const square=(a,c,d,k=0)=>[p(-a,-c+k,d),p(a,-c+k,d),p(a,c+k,d),p(-a,c+k,d)]
  const join=(a,d,col,surface=METAL)=>{
    for(let i=0;i<4;i++)b.face(a[i],a[(i+1)%4],d[(i+1)%4],d[i],col,surface)
  }
  const glass=square(w,h,0),lip=square(w+.007,h+.007,.006),rim=square(w+.019,h+.017,-.006)
  const body=square(w+.013,h+.033,-.077,-.013)
  const back=square(w+.003,h+.016,-.11,-.017)
  join(glass,lip,iron)
  join(lip,rim,shell)
  join(rim,body,edge)
  join(body,back,shell)
  b.face(...back,edge,METAL)
  // The gasket bounds one large recessed reflector. In the overview
  // keep the square and a single specular, omitting the cooling ribs.
  if(b.level<2)b.face(...glass,0x9faaa7,METAL+.21)
  else{
    const n=24
    const bowl=[[-.063,.004],[-.063,.026],[-.053,.046],[-.031,.061],
      [-.012,.068],[-.002,.071],[.001,.078]]
    const rows=bowl.map(([d,R])=>Array.from({length:n},(_,j)=>{
      const a=TAU*j/n
      return p(R*c(a),R*r(a),d)
    }))
    b.skin(rows,shell,METAL+.29)
    b.face(...square(w,h,-.066),edge,METAL+.14)
    for(let j=0;j<n;j++){
      const a=TAU*j/n,k=(j+1)%n
      const at=a=>{
        const u=c(a),v=r(a),m=Math.max(Math.abs(u/w),Math.abs(v/h))
        return p(u/m,v/m,0)
      }
      b.face(rows.at(-1)[j],rows.at(-1)[k],at(TAU*k/n),at(a),shell,METAL+.14)
    }
    b.rod(p(0,0,-.061),p(0,0,-.034),.017,shell,12,.009,METAL+.4)
    for(const side of sides)for(const dir of sides)
      b.rod(p(side*.097,dir*.072,0),p(side*.097,dir*.072,.003),.004,iron,6,.004,METAL)
    for(let i=-8;i<=8;i++){
      const u=i*.013
      const a=p(u,-.097,-.017),d=p(u,-.131,-.073)
      b.rod(a,d,.0046,shell,5,.0046,METAL)
      b.rod(d,p(u,-.111,-.108),.0046,shell,5,.0046,METAL)
    }
  }
  const anchor=[x,y-.159,z-.033*s]
  for(const side of sides){
    const a=p(side*(w+.016),-.017,-.059)
    const d=p(side*(w+.03),-.017,-.059)
    b.rod(a,d,.017,edge,7,.018,METAL)
    b.rod(d,[anchor[0]+.07*side,anchor[1],anchor[2]],.012,iron,6,.012,METAL)
  }
  b.box(...anchor,.169,.029,.09,edge,METAL)
  b.pin(anchor[0],y-.232,anchor[2],.063,.023,.027,iron,6,METAL)
  return [x,y-.202,z]
}

function spotlight(b,g,s){
  const {face,sill,foot}=g
  if(!face){
    b.at(foot+.214,sill(foot+.214)+.115,.39*s,s===1?0:Math.PI,fixture)
    if(b.level===2){
      const at=(x,h,z)=>[x,sill(x)+h,s*z]
      b.box(foot+.316,sill(foot+.316)+.078,s*.135,.098,.12,.106,0x928777,METAL)
      b.sweep([at(foot+.214,.109,.39),at(foot+.261,.086,.362),at(foot+.297,.082,.238),
        at(foot+.331,.066,.169)],[.009,.009,.009,.009],iron,METAL,5,2)
    }
    return
  }
  // The lamps face in opposite directions above the weathering.
  // Short outriggers carry their weight back to the shared base.
  const [x,y,z]=northLamp(b,face,s)
  const metal=0x817c70
  b.box(x,y-.038,z*.776,.101,.041,Math.abs(z)*.666,metal,METAL)
  b.pin(x,sill(x),z*.546,.124,.074,.062,metal,8,METAL)
  b.rod([x,sill(x)+.068,z*.546],[x,y-.053,z*.55],.041,metal,7,.032,METAL)
  b.rod([x,sill(x)+.061,z*.55],[x,y-.043,z*.976],.017,iron,6,.018,METAL)
  if(b.level!==2)return
  const box=[x-.046,y-.073,.067*s]
  b.rod([x,y-.037,z*.61],[x,y-.037,.041*s],.016,iron,5,.016,METAL)
  b.box(...box,.103,.122,.113,0x927f6b,METAL)
  b.box(box[0]+.056,box[1],box[2],.012,.125,.116,0xb2a695,METAL)
  b.sweep([[x,y+.099,z],[x+.083,y+.032,z],[x+.065,y-.078,z*.876],
    [x+.045,y-.126,z*.68],[x+.036,y-.088,z*.359],box],[.009,.008,.009,.009,.008,.009],iron,METAL,5,2)
  b.sweep([box,[x-.123,y-.136,.074*s],[x-.191,sill(x-.191)+.153,.059*s],
    [x-.265,sill(x-.265)+.11,.062*s],[foot+.138,sill(foot+.138)+.066,.146*s]],
    [.008,.008,.009,.009,.011],iron,METAL,5,1)
}

function northExtrados(){
  const crown=measure.crown,h=crown[1]
  return curve([0,0],[0,.618],[.027,h],crown,19)
    .concat(curve(crown,[.705,h],[.837,h-.011],[.993,.883],7).slice(1))
}

function wall(b,web,g,near){
  const {mid,cap,foot,spans,parapet,sill,face,top,tip}=g
  shoulder(b,g)
  if(!b.level){
    b.box((1.124+foot)*.5,(top+cap)*.5,0,foot-1.124,cap-top,.524,marble)
    b.box(1.428,cap/2,0,.877,cap,.512,marble)
    return
  }
  doorway(b,g)
  pier(b,mid,.538,true,g)
  for(const s of sides){
    b.pin(foot+.046,sill(foot+.046)-.09,.117*s,.489,.201,.189,trim,7,CARVE)
    // Moser c shows two housings on one mount, under the first
    // opening. Only the support moves with the arris. Z points into
    // the bay in both camera fits, hence the reversal on the west.
    const shape=b.section
    b.section=null
    const mounting=g.north?(face||s)*northShift:0
    b.at(0,0,mounting,0,v=>spotlight(v,g,s),1,1,face<0?-1:1)
    b.section=shape
  }
  pier(b,foot-.072,.196,false,g)
  for(const [a,c,q,h] of spans){
    if(g.inner&&a>mid){
      const shape=b.section
      b.section=null
      innerArch(b,g,web,near)
      b.section=shape
      continue
    }
    const height=u=>parapet(a+u*(c-a))-.308-sill(a+u*(c-a))
    const arch=v=>web(v,c-a,sill(a),sill(c),height,.35,n=>intrados(q,h,n),true,
      face&&a<mid?northExtrados:extrados,face>0&&a<mid?northVault:null)
    if(face>0&&a<mid&&g.north){
      const shape=b.section
      b.section=null
      // In FMc both edges of the near soffit can be followed, with a
      // dark return between the hood and the pier behind the lamps.
      // Retain that narrow relief under the shared stone cap. The
      // hidden side is modelled with a plain rebate.
      b.at(a,0,northShift,0,arch)
      const back=curve([.037,0],[.17,.634],[.523,.974],[.993,.818],b.level===2?26:11)
        .map(([u,h])=>[a+(c-a)*u,tip(a+(c-a)*u,h)])
      const edge=[[a,sill(a)],[a,parapet(a)-.25],[c,parapet(c)-.25],[c,sill(c)]]
      b.polygon([...edge,...back.reverse()],-northShift,.35,lintel,WEATHER)
      b.band(back,-northShift,.062,.453,marble,CARVE)
      b.section=shape
    }else b.at(a,0,0,0,arch)
  }
}

// Carry the faces of the two adjacent roof bays on one web. The new
// spacing comes from the north-wall photographs. Widen only the interior
// of the stone, keeping the cusps, the two faces and their relief intact.
// Isolate the brass, the glass and both pierced rails from this operation.
export function lowerGallery(b,web,quatrefoil,face=0,north=false,near=false){
  const g=plan(face,north)
  if(!north){
    wall(b,web,g)
    coping(b,quatrefoil,true,g)
    return
  }
  const m=b.matrix.elements,k=b.matrix.clone().invert().elements
  // Moser d shows the two faces meeting at the narrow carved neck.
  // Let the extra thickness die away there. Retain the photographed
  // exposed arris and the separate single bud on the seventh bay.
  const roots=g.spans.filter(([a])=>face!==1||a>g.mid).map(([a,c,q,h])=>{
    const x=a+(c-a)*q
    return [x,g.tip(x,h)]
  })
  b.section=p=>{
    const x=k[0]*p[0]+k[4]*p[1]+k[8]*p[2]+k[12]
    const y=k[1]*p[0]+k[5]*p[1]+k[9]*p[2]+k[13]
    let f=g.inner?Math.max(0,Math.min(1,(join+.581-x)/.661)):1
    for(const [u,v] of roots)f=Math.min(f,Math.max(0,(Math.hypot(x-u,y-v)-.225)/1.29))
    const w=k[2]*p[0]+k[6]*p[1]+k[10]*p[2]+k[14]
    const dz=northShift*f*f*(3-2*f)*Math.max(-1,Math.min(1,w/.085))
    p[0]+=dz*m[8];p[1]+=dz*m[9];p[2]+=dz*m[10]
  }
  try{wall(b,web,g,near)}finally{b.section=null}
  // A continuous cap under the two open crests. Their stems and curls
  // remain independent on either side, even in the lower detail model.
  if(g.inner)innerLace(b,quatrefoil,near)
  const cap=h=>g.ridge(h)
  b.band(cap(-.231),0,.209,2*northShift+.285,lintel,CARVE)
  b.band(cap(-.071),0,.073,2*northShift+.209,trim,CARVE)
  for(const s of sides)b.at(0,0,s*northShift,0,t=>coping(t,quatrefoil,true,g))
}
