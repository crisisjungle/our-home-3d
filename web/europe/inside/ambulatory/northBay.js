import {tablets,ivory,earth,pale,bronze,brass,iron} from './tablets.js'
// North diagonal window. The pointed epitaph, cross frame and printed
// chronology are on three different depth planes in the source views.
const mix=(a,b,t)=>a+(b-a)*t
const sq=(u,c,s)=>((u-c)/s)**2
const pulse=(q,c,r)=>Math.exp(-sq(q,c,r))
function crossCase(k,t){
  const {box,bar,paint,g,carve}=t
  const c=.0749,w=1.0678,y=1.3651,h=2.9675
  const crate=(x,...args)=>box(x+c,...args)
  // Light inset behind the thirteenth-century cross, two projecting
  // stepped jambs, and the panel with pendant teeth below the glazing.
  crate(0,.025,.081,2.713,.399,.189,earth)
  crate(0,.379,.073,2.768,.081,.193,pale)
  crate(0,.442,.056,2.699,.896,.129,pale)
  crate(0,.519,.138,2.139,.752,.078,0xd1b9a0)
  for(let i=-7;i<=7;i++){
    const x=c+i*.139
    k.grid('stone',9,3,(u,v)=>{
      const r=.055*(.24+.76*Math.sqrt(v))
      return [...g(x+Math.sin((u-.5)*Math.PI)*r,1.096+.194*v,.175+r*.724*Math.cos((u-.5)*Math.PI)),.2+x/7.15,.37+v/15,.713+.35*v]
    },ivory)
  }
  for(const s of [-1,1]){
    const a=s*1.23
    crate(a,.431,.103,.347,.871,.213,ivory)
    crate(a,.456,.184,.306,.787,.089,pale)
    crate(a,y,.062,.293,3.176,.18,ivory)
    crate(a,y+.074,.147,.258,2.857,.086,0xe0d3c4)
    crate(s*1.368,y+.082,.158,.033,2.851,.085,pale)
    crate(a,y-.013,.119,.331,.089,.271,ivory)
    crate(a,y+.074,.123,.305,.063,.201,pale)
    for(const [Y,W,d,j,C] of [[4.261,.308,.19,.089,pale],[4.341,.349,.218,.048,ivory],[4.388,.383,.234,.052,earth],[4.438,.385,.263,.062,ivory],[4.492,.391,.248,.084,pale],[4.566,.418,.296,.035,ivory]]){
      crate(a,Y,d*.449,W,j,d,C)
    }
    for(const p of [1.066,1.375])
      bar('stone',[[c+s*p,.446,.19],[c+s*p,1.327,.19]],.014,ivory)
  }
  for(const [Y,W,H,D,col] of [[1.246,2.765,.056,.246,pale],[1.294,2.817,.041,.302,earth],
      [1.32,2.907,.044,.324,ivory],[1.364,2.927,.031,.337,0xffeed7],[4.331,2.359,.085,.17,pale],
      [4.415,2.708,.129,.206,earth],[4.544,2.91,.065,.211,ivory],[4.602,2.956,.039,.267,ivory]]){
    crate(0,Y,D*.468,W,H,D,col)
  }
  crate(0,y-.021,.035,2.181,3.082,.093,0xcfbd91)
  for(const s of [-1,1]){
    const Y=s===1?y+h:y
    crate(0,Y-.019,.131,2.191,.042,.123,bronze,'iron')
    crate(s*w,y,.137,.031,h,.123,bronze,'iron')
    crate(0,Y-.01,.183,2.15,.015,.017,brass,'gold')
    crate(s*(w-.007),y,.181,.014,h,.017,brass,'gold')
    for(const f of [.064,.32,.614,.918]){
      crate(s*(w-.027),y+f*h,.183,.052,.084,.019,brass,'gold')
      crate(s*w,y+f*h-.006,.194,.019,.091,.017,brass,'gold')
    }
  }
  const layer=carve('tunica',(X,Y,D,G,U,V)=>[c+(X/916-.5)*2*w,y+(1-Y/1310)*h,D,U/916,1-V/1310,G])
  const {surface,pierced,mesh,trace}=layer
  // Mounting board with punched ends. The cross and dalmatic are flat
  // painted panels, separated from the backing and from the glass.
  surface(0,916,0,1310,.083,1.31)
  const segments=[[416,539,48,1310],[385,583,162,266],[411,550,384,525],[323,645,489,949],
    [24,915,505,625],[79,185,468,666],[781,887,470,662],[391,589,1101,1209]]
  for(let i=0;i<segments.length;i++){
    const [l,r,a,b]=segments[i]
    pierced([[a,l,r],[b,l,r]],.105+i*.00048,.082,0,2,1.82)
  }
  pierced([[1013,458,536],[1038,449,533],[1110,452,526],[1177,462,511],[1206,459,504],[1235,454,508],[1254,465,497],[1258,470,486]],
    .115,.105,.011,13,2.13)
  pierced([[352,444,480],[367,431,502],[391,420,511],[426,414,524],
    [459,422,525],[474,438,530],[497,424,540],[536,414,551]],.118,.105,.015,21,2.33)
  function silk(u,Y){
    const e=Math.sin(Math.PI*u)
    const flute=.0028*Math.sin(6*Math.PI*u+Y*.012)*Math.sin(7*Math.PI*u-Y*.008)
    const ridge=(.008+flute)*e
    return [ridge,.982+.087*e]
  }
  // Outline sampled after rectification, including the two non-level
  // sleeves. Relief is kept shallower than the bronze hinge reveal.
  const sleeve=[[174,512,599],[221,509,603],[326,504,615],[357,503,618],[372,502,624],[383,504,635],
    [428,503,634],[446,511,634],[470,515,634],[500,508,634],[523,493,634],[538,480,634],
    [561,489,635],[581,493,637],[594,494,623],[625,499,614],[726,509,608],[787,516,601]]
  function tunic(u,v){
    const j=Math.min(sleeve.length-2,Math.floor(u*(sleeve.length-1))),q=u*(sleeve.length-1)-j
    const [x,a,b]=sleeve[j].map((n,i)=>mix(n,sleeve[j+1][i],q))
    const Y=mix(b,a,v),[r,G]=silk(u,Y)
    return [x,Y,.135+.002*r+.0027*Math.sin(x*.051)+.009*Math.sin(v*Math.PI),G*1.671]
  }
  mesh(68,23,tunic)
  for(const i of [0,1]){
    trace(Array.from({length:35},(_,j)=>tunic(j/34,i).slice(0,3)),.0045,brass,'gold',5)
    mesh(34,1,(u,v)=>{
      const [x,Y,d,G]=tunic(u,i)
      return [x,Y,mix(i?d:.106,i?.106:d,v),G*.682]
    })
  }
  const skirt=[[627,384,585],[638,384,584],[687,381,584],[739,378,587],[783,375,590],
    [836,373,593],[883,372,597],[925,370,598],[993,367,601],[1035,364,606]]
  pierced(skirt.map(([y,l,r])=>[y,l,r,0,silk]),.133,.107,0,41,1.881)
  for(const j of [1,2])trace(skirt.map(row=>[row[j],row[0],.135]),.0044,brass,'gold',5)
  trace([[365,1033,.14],[428,1036,.141],[515,1036,.14],[604,1032,.14]],.0056,brass,'gold')
  paint(null,c,y,.173,2*w,h,0xffffff,'crossVeil')
}
function bertini(t){
  const {box,carve,paint,lamp}=t
  const X=-2.0915,Y=1.6098,H=2.549,W=1.2076
  // The canopy's shadow and silhouettes are separately modelled. Pixel
  // coordinates refer to the cropped and levelled 3449 plate, y downward.
  const {mesh,surface,trace,pierced}=carve('bert',(x,y,d,f,u,v)=>[X+(x-293)*W/556,Y+(1212-y)*H/1127,d,u/586,1-v/1229,f])
  box(X,Y+.07,.043,1.013,.915,.095,pale)
  pierced([[441,284,305],[501,245,349],[561,177,414],[600,118,467],[663,89,499],[812,91,498]],.078,0,.012,18,1.31)
  pierced([[428,272,314],[484,268,318],[536,221,371],[580,151,428],[630,106,471],
    [728,79,510],[803,80,512]],.103,.078,.014,18,1.44)
  // Open gap between side pinnacles and cruciform finial.
  const lobes=[[87,284,302],[102,271,314],[126,270,314],[129,242,347],[145,229,355],
    [163,235,347],[177,256,324],[179,282,306],[215,282,302],[225,256,326],[231,240,344],
    [246,224,361],[259,219,363],[271,228,350],[279,267,320],[312,278,308],[328,273,316],[340,255,330],
    [355,256,329],[375,272,314],[389,273,315],[411,259,331],[423,261,330],[434,244,344],
    [457,246,346],[478,260,328],[499,249,343],[524,237,354]]
  pierced(lobes,.121,-.003,.092,18,1.83)
  for(const s of [-1,1]){
    const a=x=>s<0?x:584-x
    const rev=rows=>rows.map(([y,l,r])=>[y,a(s<0?l:r),a(s<0?r:l)])
    const peak=[[225,66,75],[231,55,85],[246,54,85],[254,63,77],[293,63,77],
     [295,36,101],[308,31,109],[325,43,98],[333,60,81],[365,60,81],[370,48,92],
     [384,52,90],[397,56,83],[410,42,96],[424,51,86],[462,49,89],[499,37,102],[510,40,102],
     [533,33,109],[557,40,100],[716,44,96],[755,37,101],[791,27,116],[804,39,116],
     [1126,43,121],[1145,42,113],[1168,39,111],[1187,30,127]]
    pierced(rev(peak),.112,-.002,.09,12,1.52)
    for(const [x,y,r] of [[228,487,32],[166,536,29],[123,578,21],[235,411,28],[231,424,19]]){
      pierced(rev([[y,x-.25*r,x+.25*r],[y+r*.45,x-.91*r,x+.915*r],[y+r,x-r,x+1.2*r],
        [y+1.41*r,x-.951*r,x+1.011*r],[y+1.78*r,x-.5*r,x+r]]),.106,.001,.062,10,1.41)
    }
    trace([[a(52),1120,.198],[a(46),801,.194],[a(69),756,.199],[a(69),530,.163]],.008,ivory,'stone')
    trace([[a(115),1124,.135],[a(111),803,.135],[a(116),724,.169],[a(135),657,.17],
      [a(164),619,.168],[a(224),577,.175],[a(264),536,.184],[a(292),474,.179]],.016,pale,'stone')
  }
  // Carved portrait in profile, projecting from a scalloped Gothic arch.
  pierced([[633,297,307],[643,268,331],[660,245,347],[674,244,349],[691,238,354],
     [699,233,346],[707,228,341],[714,240,340],[729,241,334],[743,239,354],
     [754,274,355],[774,282,330],[787,292,312]],.129,.112,.074,21,1.523)
  surface(117,471,803,1133,.104,1.19)
  pierced([[1129,116,470],[1142,42,536,.03],[1185,18,579,.076],[1191,21,577,.076],[1207,52,533]],
    .142,.013,-.007,22,1.29)
  for(const s of [-1,1])box(X+s*.471,Y-.042,.115,.14,.07,.244,pale)
  // The two inscriptions sit almost flush with different courses.
  for(const [key,x,y,w,h] of [['synod',4.0479,1.4937,1.2896,1.8901],['bosio',6.235,2.68,1.33,.71],['leo',-6.2411,2.7179,1.4574,.6446]]){
    box(x,y-.009,.003,w+.021,h+.018,.033,earth)
    paint(key,x,y,.024,w,h)
  }
  lamp(-7.154,4.798,.152,.596)
}
export function northBay(k,a,point){
  const t=tablets(k,a,point)
  crossCase(k,t)
  bertini(t)
}
