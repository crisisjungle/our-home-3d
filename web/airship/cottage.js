import {woodwork} from './woodwork.js'
import {lookout} from './lookout.js'
import {bridge,compass,keel,veranda} from './trimwork.js'
import {random} from '../outside-art.js'

const cream=0xfff5da,ivory=0xffdfad,plum=0x743855,berry=0xcb5559,gold=0xf6b744,
  emerald=0x196c6f,glass=0x39657b,ink=0x263956,wood=0x88402f,shingle=0x434d76,
  mint=0x58c7b0,honey=0xffcf57,apricot=0xf88462,lilac=0xbda1ce,brass=0xf0b658
const tau=Math.PI*2
export const anchor=[0,8.88,0]
export function cottage(){
  const kit=woodwork(),{face,wall,rod,bead,extrude,mesh}=kit
  const rnd=random(8487)
  const w=wall(0,0,0,-1),{box}=w
  const front=wall(0,-5.77,0,-1),back=wall(0,5.72,0,1)
  const east=wall(3.47,0,1,0),west=wall(-3.47,0,-1,0)
  const sills=[0xffcf39,0xf85443,0xfff5c3,0xe5647c,0xf79546]
  function siding(F,x,y,d,width,height,color){
    const n=Math.ceil(height/.161),h=height/n
    F.box(x,y+height/2,d-.048,width,height,.088,color,1,.62)
    for(let i=0;i<n;i++){
      const b=y+i*h,dx=width/2
      const a=F.at(x-dx,b,d+.026),c=F.at(x+dx,b,d+.026)
      face([a,c,F.at(x+dx,b+h,d),F.at(x-dx,b+h,d)],color,1,.94+rnd()*.09)
      face([a,c,F.at(x+dx,b,d-.006),F.at(x-dx,b,d-.006)],color,1,.52)
    }
  }
  function flowerBox(F,x,y,d,width){
    F.box(x,y-.1,d+.15,width,.22,.3,emerald,6)
    F.box(x,y-.184,d+.15,width+.035,.06,.35,ivory)
    F.box(x,y,d+.15,width+.06,.058,.36,cream)
    // A separate seed keeps the roof courses unchanged when a window gains ivy.
    const flower=random(2243+Math.round(113*(x+y+width))),n=Math.round(width/.128)
    const leaves=[0x276845,0x458846,0x99b33c,0x699332]
    function leaf(u,v,D,a,r,k){
      const p=F.at(u,v,D),c=Math.cos(a)*r,s=Math.sin(a)*r
      const tip=F.at(u+c,v+s,D+.04),mid=F.at(u+c*.48,v+s*.48,D+.069)
      for(const j of [-1,1]){
        const rim=F.at(u+c*.51-j*.351*s,v+s*.51+j*.351*c,D+.021)
        face([p,rim,mid],leaves[k],0,j===1?1:.81)
        face([mid,rim,tip],leaves[k])
      }
    }
    for(let j=0;j<n;j++){
      const u=x+width*((j+.5)/n-.5),v=y+.058+flower()*.066,p=F.at(u,v,d+.21)
      bead(p,.097+flower()*.043,leaves[j%4],0,5)
      leaf(u,v,d+.24,flower()*tau,.091+.088*flower(),(j+1)%4)
      leaf(u,v,d+.159,flower()*Math.PI,.141+.134*flower(),(j+3)%4)
      if(j%3){
        const bloom=v+.111+.074*flower(),D=d+.271+flower()*.091,r=.064+flower()*.045
        const dye=sills[Math.floor(sills.length*flower())]
        const base=F.at(u,bloom,D-.023)
        for(let k=0;k<5;k++){
          const a=k*tau/5+.79*j,c=r*Math.cos(a),s=r*Math.sin(a)
          const tip=F.at(u+c,bloom+s,D+.025)
          for(const sign of [-1,1]){
            const side=F.at(u+.59*c-.426*sign*s,bloom+.59*s+.426*sign*c,D)
            face([base,side,tip],dye,0,1+sign*.054)
          }
        }
        bead(F.at(u,bloom,D+.018),r*.321,0xffcc41,5,5)
      }
      if(j===2||j===n-1){
        let prev=F.at(u,v,d+.293)
        for(let k=0;k<(j===2?5:3);k++){
          const U=u+.039*Math.sin(k*1.4),V=y+.057-.092*k
          const next=F.at(U,V,d+.349)
          rod(prev,next,.012,.008,leaves[0],4)
          leaf(U,V,d+.344,k%2?3.83:-.85,.145-.012*k,(j+k)%4)
          prev=next
        }
      }
    }
  }
  function windowFrame(F,x,y,d,width,height,opts={}){
    const {shutters=false,flowers=false,panes=2}=opts
    const fr=F.box
    fr(x,y,d+.05,width+.24,height+.23,.113,plum)
    fr(x,y,d+.106,width+.155,height+.151,.13,cream)
    fr(x,y,d+.177,width+.03,height+.03,.055,emerald)
    fr(x,y,d+.202,width-.077,height-.071,.032,ink,7)
    F.pane(x,y,d+.232,width-.126,height-.128)
    if(height>1.22&&width>1.2){
      // Folded linen catches the light at the two jambs, below the transom.
      for(const s of [-1,1]){
        const X=x+s*(width*.5-.065),Y=y+height*.069
        const tie=y-height*.18,bottom=y-height*.45
        for(let j=0;j<4;j++){
          const a=j*.044,b=(j+1)*.044,c=.37
          const color=[0xffeabe,0xd59878,0xfce0ae,0xeab08d][j]
          F.plate([[X-s*a,Y],[X-s*b,Y],[X-s*b*c,tie],[X-s*a*c,tie]],d+.235,color)
          F.plate([[X-s*a*c,tie],[X-s*b*c,tie],[X-s*b*.83,bottom],[X-s*a*.83,bottom]],d+.235,color)
        }
        F.box(X-s*.035,tie,d+.24,.095,.034,.02,brass,5)
      }
    }
    const v=y+height*.095
    for(let i=1;i<panes;i++)fr(x+width*(i/panes-.5),y,d+.255,.047,height,.042,cream)
    fr(x,v,d+.253,width,.064,.05,cream)
    if(height>1.1){
      fr(x,y+height*.29,d+.248,width,.026,.04,ivory)
      for(let j=0;j<panes;j++)fr(x+width*((j+.5)/panes-.5),y+.29*height,d+.245,.025,.374*height,.033,ivory)
    }
    for(const s of [-1,1]){
      fr(x+s*(width/2+.034),y,d+.197,.081,height+.054,.113,cream)
      if(shutters){
        const u=x+s*(width*.5+.26)
        fr(u,y,d+.12,.308,height+.09,.072,emerald)
        for(let j=0;j<9;j++)fr(u,y+height*(j/9-.45),d+.163,.235,.058,.042,0x439791)
        fr(u,y-height*.31,d+.172,.307,.054,.028,ink)
        fr(u,y+height*.31,d+.172,.307,.054,.028,ink)
      }
    }
    fr(x,y-height/2-.057,d+.147,width+.31,.12,.36,cream)
    fr(x,y-height/2-.134,d+.125,width+.18,.061,.24,plum)
    fr(x,y+height/2+.069,d+.127,width+.271,.122,.304,cream)
    fr(x,y+height/2+.138,d+.124,width+.334,.049,.321,berry)
    if(flowers)flowerBox(F,x,y-height/2-.065,d+.08,width+.32)
  }
  function roundWindow(F,x,y,d,r){
    const pt=(u,v,D)=>F.at(x+u,y+v,d+D)
    rod(pt(0,0,0),pt(0,0,.13),r*1.28,r*1.24,plum,28)
    rod(pt(0,0,.13),pt(0,0,.22),r*1.18,r*1.15,cream,28)
    rod(pt(0,0,.22),pt(0,0,.24),r,r,glass,28,3)
    for(let i=0;i<4;i++){
      const a=i*tau/4
      rod(pt(0,0,.25),pt(r*Math.sin(a),r*Math.cos(a),.25),.024,.024,ivory,6)
    }
    bead(pt(0,0,.263),.053,gold,5)
  }
  // Each gable spans a closed attic, with a scalloped skirt and pierced bargeboard.
  function gable(F,x,y,d,b,h,body,round=true){
    const top=y+h
    F.plate([[x-b,y-.02],[x+b,y-.02],[x,top]],d,body)
    const step=.174
    for(let v=y+.025,i=0;v<top-.2;v+=step,i++){
      const half=(top-v-step)*b/h-.07
      for(let u=x-half+.09+(i%2)*.094;u<x+half;u+=.197){
        F.plate([[u-.099,v+step+.01],[u-.099,v+.038],[u-.064,v-.007],[u,v-.03],[u+.064,v-.007],[u+.099,v+.038],[u+.099,v+step+.01]],d+.02+i*.001,body,0,.85+rnd()*.28)
      }
    }
    F.box(x,y+.03,d+.08,2*b-.214,.154,.22,cream)
    F.box(x,y-.075,d+.06,2*b-.142,.062,.16,plum)
    for(const s of [-1,1]){
      // Keep the bargeboard under the lowest edge of each tile course.
      F.line([x+s*(b+.08),y-.274,d+.098],[x,top-.098,d+.098],.182,.16,cream)
      F.line([x+s*b,y-.292,d+.08],[x,top-.264,d+.08],.062,.07,berry)
      F.line([x+s*b*.72,y+.1,d+.132],[x+s*b*.48,y+h*.39,d+.132],.069,.07,cream)
    }
    if(round)compass(kit,F,x,y+h*.344,d+.008,Math.min(b*.241,h*.236))
    if(h>1.7){
      F.box(x,top-h*.152,d+.181,.078,.29*h,.077,cream)
      bead(F.at(x,top-h*.292,d+.181),.073,brass,5)
    }
  }
  // Roof boards, fascia and individual courses run down each real pitched plane.
  function roof(F,x,d1,d2,y,b,h,color=shingle,ridge=true){
    const p=(s,k,d,j=0)=>F.at(x+s*b*k,y+h*(1-k)+j,d)
    for(const s of [-1,1]){
      const slope=[p(s,0,d1),p(s,1,d1),p(s,1,d2),p(s,0,d2)]
      extrude(slope,[0,-.114,0],color,2)
      const n=Math.ceil(Math.hypot(b,h)/.263)
      for(let j=0;j<n;j++){
        const start=j/n,end=(j+1)/n
        face([p(s,start,d1,.024),p(s,end,d1,.064),p(s,end,d2,.064),p(s,start,d2,.024)],color,2,.87+rnd()*.22)
        face([p(s,end,d1,.064),p(s,end,d2,.064),p(s,end,d2),p(s,end,d1)],ink,2)
      }
      for(const a of [d1-.113,d2+.002]){
        F.line([x+s*b,y-.059,a],[x,y+h-.059,a],.169,.11,cream)
        F.line([x+s*b,y+.086,a-.014],[x,y+h+.086,a-.014],.102,.138,plum)
      }
      F.box(x+s*b,y-.088,(d1+d2)*.5,.11,.195,d2-d1+.174,cream)
      F.box(x+s*b,y+.02,(d1+d2)*.5,.15,.052,d2-d1+.189,plum)
    }
    if(ridge)rod(p(1,0,d1-.09,.056),p(1,0,d2+.09,.056),.091,.091,color,10,2)
  }
  function column(F,u,d,y,h){
    const {box,post}=F
    box(u,y+.333,d,.202,.666,.2,cream)
    box(u,y+.104,d,.279,.181,.26,berry)
    box(u,y+.64,d,.23,.115,.23,ivory)
    post(u,d,y+.675,y+h-.391,.09,.072,cream)
    for(const v of [.745,.854,h-.559,h-.377])post(u,d,y+v-.043,y+v+.043,.126,.115,ivory)
    box(u,y+h-.26,d,.2,.352,.2,cream)
    box(u,y+h-.133,d,.335,.169,.335,cream)
    for(const s of [-1,1]){
      F.line([u,y+h-.665,d-.038],[u+s*.47,y+h-.096,d-.038],.074,.076,cream)
      bead(F.at(u+s*.168,y+h-.239,d),.067,berry)
    }
  }
  function fence(F,a,b,y,d){
    const n=Math.round((b-a)/.198)
    for(let i=0;i<=n;i++){
      const u=a+(b-a)*i/n
      F.post(u,d,y+.127,y+.837,.036,.033,cream,6)
      F.post(u,d,y+.224,y+.479,.06,.041,ivory,6)
    }
    F.box((a+b)/2,y+.15,d,b-a+.09,.1,.09,cream)
    F.box((a+b)/2,y+.806,d,b-a+.123,.127,.138,cream)
    F.box((a+b)/2,y+.9,d,b-a+.154,.064,.18,berry)
  }
  // Floor beams, wooden underside and a raised porch offset to the actual front door.
  box(0,-.274,0,7.11,.44,11.64,wood,6)
  for(let i=-8;i<=8;i++)box(i*.407,-.525,0,.391,.113,11.49,wood,6,.72+rnd()*.6)
  for(let j=-5;j<=5;j++)box(0,-.669,j,7.044,.199,.179,0x553549,6)
  keel(kit)
  for(const s of [-1,1]){
    box(2.71*s,-.77,0,.321,.27,11.61,0x573444,6)
    box(3.44*s,-.399,0,.26,.64,11.85,plum)
    box(3.44*s,-.083,0,.37,.18,11.91,cream)
    for(let j=-5;j<=5;j++)bead([s*3.579,-.392,j],.061,brass,5)
  }
  for(const [F,hue] of [[front,honey],[back,mint],[west,0x62bea6],[east,0x77c9ab]]){
    const width=F===front||F===back?7.01:11.58
    siding(F,0,0,0,width,3.19,hue)
    siding(F,0,3.17,0,width,1.03,apricot)
    F.box(0,.055,.01,width+.21,.165,.21,cream)
    F.box(0,3.028,.026,width+.26,.138,.20,ivory)
    F.box(0,3.159,.088,width+.31,.111,.261,cream)
    F.box(0,4.001,.06,width+.23,.118,.243,plum)
    for(const s of [-1,1])F.box(s*(width/2-.066),2.055,.053,.179,4.08,.167,cream)
    for(let j=-width/2+.22;j<width/2;j+=.418)F.box(j,3.9,.135,.084,.19,.21,cream)
  }
  gable(front,0,4.13,.04,3.52,3.01,apricot,false)
  gable(back,0,4.13,.042,3.52,3.01,apricot,false)
  roof(w,0,-6.051,6.025,3.891,3.93,3.398)
  // An eight-sided projecting bay and brightly coloured front attic.
  function bay(F,cx,width,y,depth,body,flowers){
    const half=width*.5,flat=half*.584,k=half-flat
    const l=Math.hypot(k,depth)
    const center=F.at(cx,0,depth)
    const zero=F.at(0,0,0),N=F.at(0,0,1)
    const nx=N[0]-zero[0],nz=N[2]-zero[2]
    const faces=[[wall(center[0],center[2],nx,nz),flat*2,3]]
    for(const s of [-1,1]){
      const o=F.at(cx+s*(flat+k*.5),0,depth*.5)
      faces.push([wall(o[0],o[2],(nx*k-s*nz*depth)/l,(nz*k+s*nx*depth)/l),l,1])
    }
    for(const [E,b,n] of faces){
      siding(E,0,y-.01,0,b+.035,3.01,body)
      E.box(0,y+.156,.095,b+.144,.219,.23,cream)
      E.box(0,y+.572,.075,b+.142,.097,.18,ivory)
      E.box(0,y+2.875,.1,b+.2,.144,.305,cream)
      E.box(0,y+2.711,.093,b+.174,.143,.201,plum)
      for(const s of [-1,1])E.box(s*(b/2-.021),y+1.45,.043,.108,2.75,.166,cream)
      windowFrame(E,0,y+1.629,.005,b-.281,1.614,{panes:n,flowers:flowers&&n>1})
    }
    const ring=[[-half,0],[-flat,depth],[flat,depth],[half,0]]
    for(const yy of [y-.036,y+2.98])face(ring.map(([u,d])=>F.at(cx+u,yy,d)),ivory)
  }
  bay(front,1.394,3.31,0,1.05,0xf9b342,true)
  const fx=1.394
  siding(front,fx,2.933,1.063,3.35,2.23,0x7ad4c0)
  for(const s of [-1,1]){
    const x=fx+s*1.674
    front.box(x,4.013,.544,.105,2.2,1.105,mint,1)
    front.box(x,5.017,-.74,.106,.514,3.614,mint,1)
    front.box(x,4.037,1.144,.137,2.18,.162,cream)
    windowFrame(front,fx+s*.53,4.155,1.104,.784,1.339,{panes:1})
    const u=fx+1.257*s
    front.box(u,4.154,1.156,.348,1.363,.114,emerald)
    for(let j=0;j<6;j++)front.box(u,3.638+j*.202,1.223,.235,.142,.065,0x267e78)
    for(const v of [3.818,4.524])front.box(u,v,1.244,.34,.043,.058,brass,5)
  }
  front.box(fx,2.975,.71,3.75,.122,1.33,plum)
  front.plate([[fx-1.725,5.25],[fx+1.725,5.25],[fx,7.596]],-2.544,0x317e77,1)
  front.box(fx,5.042,-2.528,3.38,.523,.098,0x317e77,1)
  front.box(fx,3.109,1.127,3.704,.159,.391,cream)
  gable(front,fx,5.038,1.123,1.878,2.483,0xffb542)
  roof(front,fx,-2.73,1.502,4.824,2.083,2.815,0x465780)
  front.box(fx,7.576,1.52,.087,.532,.091,cream)
  bead(front.at(fx,7.865,1.515),.098,brass,5)
  // Wide picture windows on the living-room and balcony facades.
  bay(east,-1.408,3.544,0,.647,0xf3b543,true)
  for(const s of [-1,1]){
    const U=-1.408+s*1.71
    east.box(U,3.665,.35,.133,1.345,.781,berry)
  }
  siding(east,-1.408,2.96,.70,3.426,1.412,0xf19485)
  gable(east,-1.408,4.281,.753,1.857,2.548,0xf19485,false)
  roof(east,-1.408,-3.57,1.01,4.002,2.094,2.9)
  windowFrame(east,-1.408,4.321,.774,1.156,1.498)
  east.box(-1.408,2.985,.52,3.744,.138,1.136,cream)
  windowFrame(east,-4.3,1.717,0,1.04,1.329,{panes:1,shutters:true})
  windowFrame(east,2.547,1.621,0,1.814,1.602,{shutters:true,flowers:true})
  windowFrame(east,4.782,1.617,0,.91,1.433,{panes:1})
  for(const u of [-4.169,-1.194,1.151])windowFrame(west,u,1.67,0,1.29,1.593,{shutters:true,flowers:u>0})
  for(const u of [-1.046,1.9])windowFrame(back,u,1.357,0,u<0?2.854:1.625,2.019,{panes:3,flowers:u>0})
  windowFrame(back,0,4.71,.09,1.565,1.568,{shutters:true})
  back.box(0,-.181,.34,7.122,.241,.923,plum)
  fence(back,-3.3,3.3,0,.723)
  bridge(kit,back)
  lookout(kit,siding)
  for(const [F,u] of [[west,-2.67],[east,2.906]]){
    siding(F,u,4.298,-.406,1.769,1.281,lilac)
    for(const s of [-1,1])F.box(u+s*.834,4.968,-1.393,.078,1.337,1.994,lilac)
    gable(F,u,5.579,-.383,.91,.935,honey,false)
    roof(F,u,-2.643,-.129,5.422,1.091,1.203,0x594373)
    windowFrame(F,u,5.134,-.364,1.052,.891)
  }
  // Door, transom, lantern, rim of the porch and turned balusters.
  const door=-1.484
  front.box(door,1.248,.157,1.477,2.478,.306,cream)
  front.box(door,1.171,.317,1.196,2.321,.1,plum)
  // Every part of the glazed storm door, including the knocker, shares
  // one range in the hull buffer. The fanlight and mat stay put.
  const first=kit.count
  front.box(door,1.16,.377,1.077,2.15,.077,0x9f473b,6)
  for(const s of [-1,1]){
    front.box(door+s*.235,.568,.424,.406,.784,.065,0x612c33,6)
    front.box(door+s*.235,.568,.452,.327,.708,.063,0xce5d43,6)
    front.pane(door+s*.227,1.612,.459,.406,.868)
    front.box(door+s*.227,1.735,.477,.423,.042,.056,ivory)
  }
  front.box(door+.382,1.04,.503,.147,.269,.08,brass,5)
  bead(front.at(door+.382,1.056,.618),.093,brass,5)
  // Small porthole knocker, post slot and a striped woven mat.
  front.box(door,.874,.502,.472,.119,.047,brass,5)
  front.box(door,.876,.526,.392,.054,.022,ink)
  const handle=(a,z=.543)=>front.at(door+.084*Math.cos(a),1.136+.081*Math.sin(a),z)
  for(let j=0;j<10;j++)rod(handle(j*tau/10),handle((j+1)*tau/10),.015,.015,0xf4b35c,5,5)
  bead(handle(tau/4,.5),.049,0xf4b35c,5)
  const last=kit.count
  front.box(-2.618,1.7,.204,.083,.367,.379,plum)
  front.post(-2.618,.352,1.416,1.733,.107,.154,0xffbf42,8,4)
  front.post(-2.618,.352,1.733,1.856,.212,.031,ink)
  front.post(-2.618,.352,1.346,1.416,.069,.151,ink)
  front.box(-1.72,-.17,.847,3.974,.277,1.832,plum)
  for(let j=0;j<9;j++)front.box(-1.667,-.014,.11+j*.193,3.967,.092,.179,wood,6,1+rnd()*.27)
  front.box(door,.048,.894,1.282,.037,.64,emerald)
  for(const d of [.619,.686,1.106,1.177])front.box(door,.071,d,1.254,.014,.021,0xe5c38b)
  for(let j=0;j<4;j++){
    front.box(door,-j*.172-.135,1.83+j*.257,1.696,.178,.293,wood,6)
    front.box(door,-j*.172-.074,1.886+j*.257,1.81,.069,.293,ivory)
  }
  for(const s of [-1,1]){
    const u=door+s*.871
    front.post(u,2.63,-.648,.387,.077,.071,cream,8)
    rod(front.at(u,.952,1.467),front.at(u,.387,2.63),.065,.065,berry,8)
    rod(front.at(u-s*.16,-.211,1.54),front.at(u-s*.16,-.848,2.653),.094,.094,wood,6,6)
    for(let j=1;j<4;j++)front.post(u,1.467+.291*j,.072-.172*j,.948-.141*j,.031,.027,ivory,6)
    bead(front.at(u,.44,2.66),.087,brass,5)
  }
  for(const x of [-3.414,-2.461,-.474,.06])column(front,x,1.429,0,2.602)
  fence(front,-3.38,-2.487,0,1.406);fence(front,-.459,.046,0,1.406)
  const canopy=[front.at(-3.817,3.302,-.081),front.at(.362,3.302,-.081),front.at(.362,2.624,1.86),front.at(-3.817,2.624,1.86)]
  extrude(canopy,[0,-.14,0],0x347b7d,9)
  front.box(-1.727,2.536,1.852,4.256,.178,.115,cream)
  for(let j=0;j<17;j++){
    const u=-3.694+j*.241
    front.box(u,2.395,1.801,.075,.219,.086,ivory)
    bead(front.at(u,2.292,1.801),.05,cream,0,6)
  }
  roundWindow(front,-1.355,3.751,.047,.347)
  veranda(kit,front)
  // Anchor is integrated in a bricked flue above the tallest roof ridge.
  box(0,7.149,0,1.059,2.752,1.027,wood)
  for(let j=0;j<9;j++){
    const y=6.508+.214*j
    for(const F of [wall(0,-.505,0,-1),wall(0,.505,0,1),wall(.512,0,1,0),wall(-.512,0,-1,0)]){
      for(let k=0;k<3;k++)F.box((k-1)*.351,y,.023,.336,.194,.07,0xb9574a,6,.64+rnd()*.65)
    }
  }
  box(0,8.369,0,1.32,.276,1.28,plum)
  box(0,8.53,0,1.382,.123,1.359,ivory)
  rod([0,8.57,0],[0,8.784,0],.598,.492,ink,24)
  rod([0,8.758,0],[0,8.849,0],.556,.552,brass,24,5)
  rod([0,8.848,0],[0,8.86,0],.427,.427,ink,24)
  rod([0,8.858,0],anchor,.272,.245,0x794227,16,6)
  // Bolt the winch bridle to a brass swivelling head. The collar stays
  // outside the slack in the fan and all raised roof ornaments.
  for(let i=0;i<15;i++){
    const a=i*tau/15
    bead([.502*Math.cos(a),8.803,.502*Math.sin(a)],.067,0xe69955,5,6)
  }
  for(const side of [-1,1]){
    // Steel strops transfer the collar load onto the ridge and paired
    // roof shoes. The suspension fan starts just above the central reel.
    for(const sign of [-1,1]){
      const a=[side*.521,8.202,.441*sign],b=[side*1.231,6.327,sign*1.284]
      rod(a,b,.041,.041,0x343346,8,5)
      bead(a,.093,brass,5,8)
      bead(b,.136,0xae6040,5,8)
      const t=.736
      const point=k=>a.map((x,j)=>x+(b[j]-x)*k)
      rod(point(t-.059),point(t+.059),.075,.075,brass,8,5)
    }
    for(const h of [7.447,8.164]){
      box(.577*side,h,0,.055,.122,1.172,0x634152,5)
      box(0,h,.559*side,1.216,.122,.054,0x634152,5)
    }
    const pipe=0xb26238
    const x=side*3.551,z=5.592,drain=side*2.099
    rod([x,-.38,z],[x,3.74,z],.084,.084,pipe,10,5)
    for(const y of [-.17,1.05,2.62,3.45])rod([x,y,z],[x,y+.088,z],.114,.114,brass,10,5)
    rod([x,3.738,z],[side*3.864,3.966,z],.095,.108,pipe,10,5)
    rod([x,-.38,z],[drain,-.837,z],.088,.088,pipe,10,5)
    rod([drain,-.837,z],[drain,-.837,1.48],.092,.092,pipe,10,5)
    rod([drain,-.837,1.48],[drain,-1.24,1.36],.098,.089,pipe,10,5)
    rod([drain,-1.241,1.36],[drain,-1.128,1.382],.123,.114,brass,10,5)
    rod([drain,-1.249,1.36],[drain,-1.24,1.36],.087,.087,ink,10)
    for(let j=0;j<4;j++)rod([drain,-.837,2+j],[drain,-.837,2.12+j],.132,.132,plum,8)
    for(const F of [front,back]){
      const x=3.24*side
      rod(F.at(x,-.52,-.012),F.at(x,-.18,.66),.08,.091,wood,6,6)
    }
  }
  const house=mesh()
  house.userData.stormDoor={first,last,x:door-.5385,z:-5.77-.409}
  return house
}

// The inner walnut door opens into the hall. The glazed outer door
// swings towards the porch on the opposite jamb, clear of the stair.
export function stormDoor(geometry){
  const {first,last,x,z}=geometry.userData.stormDoor
  const {position,kind}=geometry.attributes
  const rest=position.array.slice(first*3,last*3)
  for(let i=first;i<last;i++)kind.array[i]+=32
  let progress=0
  return function swing(value){
    if(value===progress)return false
    progress=value
    const angle=1.56*value,c=Math.cos(angle),s=Math.sin(angle)
    if(!value)position.array.set(rest,first*3)
    else for(let i=first,j=0;i<last;i++,j+=3){
      const u=rest[j]-x,v=rest[j+2]-z
      position.setXYZ(i,x+c*u+s*v,rest[j+1],z+c*v-s*u)
    }
    position.clearUpdateRanges()
    position.addUpdateRange(first*3,rest.length)
    position.needsUpdate=true
    return true
  }
}
